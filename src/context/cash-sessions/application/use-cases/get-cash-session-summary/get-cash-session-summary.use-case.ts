import { TenantChecker, TenantNotFoundException } from "@/shared";
import { CashSessionAggregate, CashSessionNotFoundException, CashSessionRepository, CashSessionSummary } from "../../../domain";

import { CashSessionTotalsReader } from "../../ports/cash-session-totals-reader.ports";
import { CashSessionSummaryResponse, GetCashSessionSummaryApplicationParams } from "../../interfaces/cash-session.params";


/**
 * El cuadre de un turno para el panel: ventas por medio de pago, efectivo esperado y
 * órdenes por cobrar. Usa la misma fórmula que el cierre, así que las dos cifras coinciden.
 */
export class GetCashSessionSummaryUseCase {
    private readonly repository: CashSessionRepository;
    private readonly tenantChecker: TenantChecker;
    private readonly totalsReader: CashSessionTotalsReader;


    constructor(repository: CashSessionRepository, tenantChecker: TenantChecker, totalsReader: CashSessionTotalsReader) {
        this.repository = repository;
        this.tenantChecker = tenantChecker;
        this.totalsReader = totalsReader;
    }


    public async execute({ tenantId, userId, cashSessionId }: GetCashSessionSummaryApplicationParams): Promise<CashSessionSummaryResponse> {
        await this.validateTenant(tenantId);

        const session = await this.findCashSession(tenantId, cashSessionId);

        // Se revisa antes de leer los pagos, para no consultar nada de una caja ajena.
        session.assertOwnedBy(userId);

        const summary = session.summarize(
            await this.totalsReader.read(cashSessionId, tenantId)
        );

        return this.buildResponse(session, summary);
    }


    private async validateTenant(tenantId: string): Promise<void> {
        if (!(await this.tenantChecker.exists(tenantId))) {
            throw new TenantNotFoundException(tenantId);
        }
    }


    /** Busca la caja dentro del negocio. Si no existe o es de otro negocio responde lo mismo, 1501. */
    private async findCashSession(tenantId: string, cashSessionId: string): Promise<CashSessionAggregate> {
        const session = await this.repository.findById(cashSessionId, tenantId);

        if (!session) {
            throw new CashSessionNotFoundException(cashSessionId);
        }

        return session;
    }


    private buildResponse(session: CashSessionAggregate, summary: CashSessionSummary): CashSessionSummaryResponse {
        const { status } = session.toPrimitives();

        return {
            // El id sale de la caja guardada y no del parámetro, así siempre va en minúsculas.
            cashSessionId: session.id.value,
            status,
            ...summary.toPrimitives(),
            calculatedAt: new Date(),
        }
    }
}