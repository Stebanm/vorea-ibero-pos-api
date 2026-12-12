import { PaymentMethod } from "@/shared";
import { OrderFulfillmentStatus } from "../../domain";


export interface CreateOrderItemApplicationParams {
    productId: string;
    quantity: number;
    notes?: string | undefined;
}


/** Lo que hace falta para armar una orden nueva. Usuario y negocio salen del token. */
export interface CreateOrderApplicationParams {
    tenantId: string;
    userId: string;
    branchId: string;
    buzzerNumber?: number | undefined;
    customerName?: string | undefined;
    notes?: string | undefined;
    items: CreateOrderItemApplicationParams[];
}


/** La venta completa de la caja: la orden con sus productos y cómo pagó el cliente. */
export interface CheckoutApplicationParams extends CreateOrderApplicationParams {
    method: PaymentMethod;
    /** Solo en efectivo: lo que entregó el cliente. */
    amountReceived?: string | undefined;
    /** Solo tarjeta o transferencia: número de aprobación o referencia del comprobante. */
    reference?: string | undefined;
}


/** Lo que la caja muestra al terminar el cobro. */
export interface CheckoutResponse {
    orderId: string;
    orderNumber: number;
    total: string;
    /** Solo en efectivo. */
    changeGiven: string | null;
}


export interface FindOrderApplicationParams {
    tenantId: string;
    orderId: string;
}


export interface ChangeOrderStatusApplicationParams {
    tenantId: string;
    userId: string;
    orderId: string;
    status: OrderFulfillmentStatus;
    reason?: string | undefined;
}


export interface ProductFinderResponseAdapter {
    productId: string;
    productName: string;
    unitPrice: string;
    currency: string;
}


/** Lo que el cobro necesita saber de la caja abierta de quien cobra. */
export interface CashSessionFinderResponseAdapter {
    cashSessionId: string;
    /** La sucursal de esa caja. El cobro la compara con la que llega en la orden y la usa para guardarla. */
    branchId: string;
}
