import { Money, TenantChecker, TenantNotFoundException } from "@/shared";

import {
    CashSessionAggregate,
    CashSessionAlreadyClosedException,
    CashSessionExpectedAmountChangedException,
    CashSessionHasUnpaidOrdersException,
    CashSessionNotes,
    CashSessionNotFoundException,
    CashSessionRepository,
    CashSessionSummary
} from "../../../domain";

import { CloseCashSessionApplicationParams, CloseCashSessionResponse } from "../../interfaces/cash-session.params";
import { CashSessionTotalsReader } from "../../ports/cash-session-totals-reader.ports";


export class CloseCashSessionUseCase {
    private readonly repository: CashSessionRepository;
    private readonly tenantChecker: TenantChecker;
    private readonly totalsReader: CashSessionTotalsReader;


    constructor(
        repository: CashSessionRepository,
        tenantChecker: TenantChecker,
        totalsReader: CashSessionTotalsReader,
    ) {
        this.repository = repository;
        this.tenantChecker = tenantChecker;
        this.totalsReader = totalsReader;
    }


    /**
     * Cierra la caja y responde el registro del cierre.
     * Primero revisa que la caja exista (1501), que sea del usuario (1508) y que siga abierta (1502).
     * Después, que su sucursal no tenga órdenes por cobrar (1530) y que el esperado que vio la cajera siga
     * siendo el actual (1504). El orden es fijo para que cada caso responda siempre el mismo motivo.
     */
    public async execute(params: CloseCashSessionApplicationParams): Promise<CloseCashSessionResponse> {
        const { tenantId, userId, cashSessionId, countedAmount, notes } = params;

        await this.validateTenant(tenantId);

        const session = await this.findCashSession(tenantId, cashSessionId);

        // Las dos reglas van antes de leer los pagos: no se consulta nada de una caja ajena o ya cerrada.
        session.assertOwnedBy(userId);
        session.assertOpen();

        // Una sola lectura trae todo lo del turno, y el agregado arma el cuadre con su base inicial.
        const summary = session.summarize(
            await this.totalsReader.read(cashSessionId, tenantId)
        );

        this.ensureNoUnpaidOrders(cashSessionId, summary);
        this.ensureExpectedAmountIsCurrent(cashSessionId, params.expectedAmount, summary);

        session.close({
            closedBy: userId,
            countedAmount: Money.of(countedAmount),
            summary,
            notes: CashSessionNotes.fromText(notes)
        });

        // El repositorio solo cierra si la caja sigue abierta. Si otro cierre llegó primero, responde false.
        if (!(await this.repository.close(session))) {
            throw new CashSessionAlreadyClosedException(cashSessionId);
        }

        return this.buildResponse(cashSessionId, tenantId, summary);
    }


    private async validateTenant(tenantId: string): Promise<void> {
        if (!(await this.tenantChecker.exists(tenantId))) {
            throw new TenantNotFoundException(tenantId);
        }
    }


    /** Ya no consulta la base: el conteo de órdenes por cobrar viene en el resumen. */
    private ensureNoUnpaidOrders(cashSessionId: string, summary: CashSessionSummary): void {
        if (summary.pendingOrdersCount > 0) {
            throw new CashSessionHasUnpaidOrdersException(cashSessionId, summary.pendingOrdersCount);
        }
    }


    /**
     * Si entró un cobro en efectivo mientras la cajera contaba, el esperado que ella vio
     * ya no es el actual y el cierre se rechaza para que no quede registrado contra una cifra vieja.
     */
    private ensureExpectedAmountIsCurrent(cashSessionId: string, expectedAmount: string, summary: CashSessionSummary): void {
        // Se compara como Money y no como texto, así "121000" y "121000.00" cuentan como iguales.
        const seen = Money.of(expectedAmount);

        if (!seen.equals(summary.expectedAmount)) {
            throw new CashSessionExpectedAmountChangedException(
                cashSessionId,
                seen.getAmount(),
                summary.expectedAmount.getAmount()
            );
        }
    }


    private async findCashSession(tenantId: string, cashSessionId: string): Promise<CashSessionAggregate> {
        const session = await this.repository.findById(cashSessionId, tenantId);

        if (!session) {
            throw new CashSessionNotFoundException(cashSessionId);
        }

        return session;
    }


    /**
     * Lee la caja recién cerrada con los nombres de quien abrió y quien cerró, y le suma las ventas
     * del turno. Las ventas salen del mismo resumen con el que se cerró, así cuadran con lo guardado.
     */
    private async buildResponse(cashSessionId: string, tenantId: string, summary: CashSessionSummary): Promise<CloseCashSessionResponse> {
        const detail = await this.repository.findDetailById(cashSessionId, tenantId);

        // No debería pasar, porque la caja se acaba de cerrar, pero si no aparece se responde como no encontrada.
        if (!detail) {
            throw new CashSessionNotFoundException(cashSessionId);
        }

        return { ...detail, sales: summary.toPrimitives().sales };
    }
}