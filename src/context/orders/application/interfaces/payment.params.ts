import { Pagination } from "@/interfaces";

import { PaymentStatus } from "../../domain";
import { PaymentMethod } from "@/shared";


/** Un pago tal como lo muestra el listado de caja. Es una vista de lectura, no el dominio. */
export interface PaymentListItem {
    paymentId: string;
    tenantId: string;
    branchId: string;
    orderId: string;
    cashSessionId: string;
    status: PaymentStatus;
    method: PaymentMethod;
    amount: string;
    amountReceived: string | null;
    changeGiven: string | null;
    reference: string | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
}


export interface ListPaymentsFilters extends Pagination {
    tenantId: string;
    /** Sin sucursal salen los pagos de todo el negocio. */
    branchId?: string | undefined;
    /** Los pagos que entraron a una caja. Es lo que se revisa al cuadrarla. */
    cashSessionId?: string | undefined;
    orderId?: string | undefined;
    method?: PaymentMethod | undefined;
    status?: PaymentStatus | undefined;
    /** Rango por fecha de cobro, en días de calendario (AAAA-MM-DD), los dos incluidos. */
    startDate?: string | undefined;
    endDate?: string | undefined;
}
