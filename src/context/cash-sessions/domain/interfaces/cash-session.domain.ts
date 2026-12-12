import { Pagination } from "@/interfaces";
import { Money, PaymentMethod } from "@/shared";

import { CashSessionStatus } from "./cash-session.enum";
import { CashSessionId } from "../value-objects/cash-session-id.value-object";
import { CashDifference } from "../value-objects/cash-difference.value-object";
import { CashSessionNotes } from "../value-objects/cash-session-notes.value-object";
import { CashSessionSummary } from "../value-objects/cash-session-summary.value-object";


export interface CashSessionConstructorParams {
    cashSessionId: CashSessionId;
    tenantId: string;
    branchId: string;
    status: CashSessionStatus;
    openingAmount: Money;
    openedBy: string;
    openedAt: Date;
    closedBy: string | undefined;
    closedAt: Date | undefined;
    expectedAmount: Money | undefined;
    countedAmount: Money | undefined;
    difference: CashDifference | undefined;
    notes: CashSessionNotes | undefined;
    createdAt: Date;
    updatedAt: Date;
}


export type CashSessionOpenParams = Pick<
    CashSessionConstructorParams,
    "tenantId" | "branchId" | "openedBy" | "openingAmount"
>


export interface CashSessionCloseParams extends Pick<
    CashSessionConstructorParams,
    "closedBy" | "notes"
> {
    summary: CashSessionSummary;
    countedAmount: Money;
}


export interface CashSessionPrimitives {
    cashSessionId: string;
    tenantId: string;
    branchId: string;
    status: CashSessionStatus;
    openingAmount: string;
    openedBy: string;
    openedAt: Date;
    closedBy: string | null;
    closedAt: Date | null;
    /** Monto inicial más las ventas en efectivo del turno. */
    expectedAmount: string | null;
    countedAmount: string | null;
    /** Contado menos esperado: negativo es faltante, positivo es sobrante. */
    difference: string | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
}


export interface SearchCashSessionsFilters extends Pagination {
    tenantId: string;
    /** Sin sucursal salen las de todo el negocio. */
    branchId?: string | undefined;
    status?: CashSessionStatus | undefined;
    /** Rango por fecha de apertura, en días de calendario (AAAA-MM-DD), los dos incluidos. */
    startDate?: string | undefined;
    endDate?: string | undefined;
}


/** La sesión como sale en las consultas, con el nombre de quien abrió y de quien cerró la caja. */
export interface CashSessionDetail extends CashSessionPrimitives {
    /** Primer nombre y primer apellido de quien abrió la caja. */
    openedByName: string;
    /** Primer nombre y primer apellido de quien la cerró, o null si sigue abierta. */
    closedByName: string | null;
}


/** Un medio de pago ya convertido: cuántos pagos y cuánto suman como Money. */
export interface MethodTotalObject {
    count: number;
    total: Money;
}


/** Una cantidad de movimientos y lo que suman, con el monto como texto de dos decimales. */
export interface CountAndTotal {
    count: number;
    total: string;
}


/** Un medio de pago con sus pagos, tal como lo trae la base. */
export interface PaymentMethodRow extends CountAndTotal {
    /** Viene como texto porque sale de la base. El resumen solo acepta los medios de PaymentMethod. */
    method: string;
}


/** Lo que el lector trae de la base para una caja. Solo trae los medios que tuvieron pagos. */
export interface CashSessionTotals {
    payments: PaymentMethodRow[];
    pendingOrders: CountAndTotal;
}


/** El cuadre de un turno, listo para responder. Todos los montos van con dos decimales. */
export interface CashSessionSummaryPrimitives {
    openingAmount: string;
    sales: {
        count: number;
        total: string;
        /** Siempre trae una clave por cada medio de pago, en cero si no hubo pagos con alguno. */
        byMethod: Record<PaymentMethod, CountAndTotal>;
    };
    cash: {
        /** Lo que entró al cajón: el monto de cada venta en efectivo, sin contar lo recibido ni las vueltas. */
        salesAmount: string;
        /** Base inicial más el efectivo de las ventas. */
        expectedAmount: string;
    };
    /** Las órdenes por cobrar de la sucursal de la caja en el momento de la consulta, no solo las de este turno. */
    pendingOrders: CountAndTotal;
}
