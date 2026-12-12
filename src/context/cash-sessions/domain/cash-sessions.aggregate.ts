import { AggregateRoot, Money } from "@/shared";

import { CashSessionStatus } from "./interfaces/cash-session.enum";
import { CashSessionCloseParams, CashSessionConstructorParams, CashSessionOpenParams, CashSessionPrimitives, CashSessionTotals } from "./interfaces/cash-session.domain";
import { CashSessionId } from "./value-objects/cash-session-id.value-object";
import { CashDifference } from "./value-objects/cash-difference.value-object";
import { CashSessionNotes } from "./value-objects/cash-session-notes.value-object";
import { CashSessionAlreadyClosedException, CashSessionNotOwnedException } from "./exceptions/cash-session.exceptions";
import { CashSessionSummary } from "./value-objects/cash-session-summary.value-object";


export class CashSessionAggregate extends AggregateRoot<CashSessionId> {
    private readonly tenantId: string;
    private readonly branchId: string;
    private readonly openingAmount: Money;
    private readonly openedBy: string;
    private readonly openedAt: Date;
    private closedBy: string | undefined;
    private closedAt: Date | undefined;
    private expectedAmount: Money | undefined;
    private countedAmount: Money | undefined;
    private difference: CashDifference | undefined;
    private notes: CashSessionNotes | undefined;
    private status: CashSessionStatus;
    private readonly createdAt: Date;
    private updatedAt: Date;


    private constructor(params: CashSessionConstructorParams) {
        super(params.cashSessionId);

        this.tenantId = params.tenantId;
        this.branchId = params.branchId;
        this.openingAmount = params.openingAmount;
        this.openedBy = params.openedBy;
        this.openedAt = params.openedAt;
        this.closedBy = params.closedBy;
        this.closedAt = params.closedAt;
        this.expectedAmount = params.expectedAmount;
        this.countedAmount = params.countedAmount;
        this.difference = params.difference;
        this.notes = params.notes;
        this.status = params.status;
        this.createdAt = params.createdAt;
        this.updatedAt = params.updatedAt;
    }


    public static open(params: CashSessionOpenParams): CashSessionAggregate {
        const now = new Date();

        return new CashSessionAggregate({
            cashSessionId: CashSessionId.generate(),
            tenantId: params.tenantId,
            branchId: params.branchId,
            openingAmount: params.openingAmount,
            openedBy: params.openedBy,
            openedAt: now,
            closedBy: undefined,
            closedAt: undefined,
            expectedAmount: undefined,
            countedAmount: undefined,
            difference: undefined,
            notes: undefined,
            status: CashSessionStatus.Open,
            createdAt: now,
            updatedAt: now
        });
    }


    public close(params: CashSessionCloseParams): void {
        this.assertOpen();

        const expectedAmount = params.summary.expectedAmount;
        const now = new Date();

        this.status = CashSessionStatus.Closed;
        this.closedBy = params.closedBy;
        this.closedAt = now;
        this.expectedAmount = expectedAmount;
        this.countedAmount = params.countedAmount;
        this.difference = CashDifference.between(params.countedAmount, expectedAmount);
        this.notes = params.notes;
        this.updatedAt = now;
    }


    /** Una caja cerrada no se vuelve a cerrar ni recibe cambios. */
    public assertOpen(): void {
        if (this.status === CashSessionStatus.Closed) {
            throw new CashSessionAlreadyClosedException(this.id.value);
        }
    }


    /** Arma el cuadre del turno con la base inicial de esta caja y los totales que trajo la base de datos. */
    public summarize(totals: CashSessionTotals): CashSessionSummary {
        return CashSessionSummary.from(this.openingAmount, totals);
    }


    /**
     * La caja es de quien la abrió: solo esa persona ve su resumen y la cierra.
     * Cuando existan permisos de administrador, esta es la regla que tendrá su excepción.
     */
    public assertOwnedBy(userId: string): void {
        if (this.openedBy !== userId) {
            throw new CashSessionNotOwnedException(this.id.value, userId);
        }
    }


    public getBranchId(): string {
        return this.branchId;
    }


    public toPrimitives(): CashSessionPrimitives {
        return {
            cashSessionId: this.id.value,
            tenantId: this.tenantId,
            branchId: this.branchId,
            status: this.status,
            openingAmount: this.openingAmount.getAmount(),
            openedBy: this.openedBy,
            openedAt: this.openedAt,
            closedBy: this.closedBy ?? null,
            closedAt: this.closedAt ?? null,
            expectedAmount: this.expectedAmount?.getAmount() ?? null,
            countedAmount: this.countedAmount?.getAmount() ?? null,
            difference: this.difference?.value ?? null,
            notes: this.notes?.value ?? null,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt,
        }
    }


    public static fromPrimitives(primitives: CashSessionPrimitives): CashSessionAggregate {
        return new CashSessionAggregate({
            cashSessionId: CashSessionId.create(primitives.cashSessionId),
            tenantId: primitives.tenantId,
            branchId: primitives.branchId,
            status: primitives.status,
            openingAmount: Money.of(primitives.openingAmount),
            openedBy: primitives.openedBy,
            openedAt: primitives.openedAt,
            closedBy: primitives.closedBy ?? undefined,
            closedAt: primitives.closedAt ?? undefined,
            expectedAmount: primitives.expectedAmount !== null ? Money.of(primitives.expectedAmount) : undefined,
            countedAmount: primitives.countedAmount !== null ? Money.of(primitives.countedAmount) : undefined,
            difference: primitives.difference !== null ? CashDifference.fromPrimitive(primitives.difference) : undefined,
            notes: CashSessionNotes.fromText(primitives.notes ?? undefined),
            createdAt: primitives.createdAt,
            updatedAt: primitives.updatedAt,
        });
    }
}