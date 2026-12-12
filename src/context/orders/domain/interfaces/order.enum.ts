/**
 * En qué va la preparación del pedido, sin mezclar el pago (para eso está OrderPaymentStatus).
 * Toda orden nace pendiente. De pendiente se puede entregar directo, o pasar primero por
 * lista cuando hay cocina que la marque. Solo una orden sin pagar se puede cancelar.
 */
export enum OrderFulfillmentStatus {
    Pending = "PENDING",
    Ready = "READY",
    Delivered = "DELIVERED",
    Cancelled = "CANCELLED",
}


/** Las órdenes que todavía no salen del local. Mientras estén en uno de estos estados conservan su localizador. */
export const ACTIVE_FULFILLMENT_STATUSES: readonly OrderFulfillmentStatus[] = [
    OrderFulfillmentStatus.Pending,
    OrderFulfillmentStatus.Ready,
];


export const ORDER_FULFILLMENT_STATUSES: readonly OrderFulfillmentStatus[] = Object.values(OrderFulfillmentStatus);


/**
 * Si la orden ya está pagada. Es un eje aparte de la preparación. Se llama así para no
 * confundirlo con PaymentStatus, que es el estado del pago mismo.
 */
export enum OrderPaymentStatus {
    Unpaid = "UNPAID",
    Paid = "PAID",
}


export const ORDER_PAYMENT_STATUSES: readonly OrderPaymentStatus[] = Object.values(OrderPaymentStatus);
