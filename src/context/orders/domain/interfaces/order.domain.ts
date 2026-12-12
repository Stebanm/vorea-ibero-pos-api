import { Money } from "@/shared";

import { OrderFulfillmentStatus, OrderPaymentStatus } from "./order.enum";
import { CustomerName } from "../value-objects/customer-name.value-object";
import { OrderId } from "../value-objects/order-id.value-object";
import { OrderNotes } from "../value-objects/order-notes.value-object";
import { OrderItemId } from "../value-objects/order-item-id.value-object";
import { OrderItemQuantity } from "../value-objects/order-item-quantity.value-object";
import { OrderItem } from "../order-item.entity";
import { Pagination } from "@/interfaces";
import { BuzzerNumber } from "../value-objects/buzzer-number.value-object";
import { CancelReason } from "../value-objects/cancel-reason.value-object";
import { OrderPayment } from "../order-payment.entity";
import { OrderPaymentPrimitives } from "./order-payment.interfaces";
import { PaymentDetails } from "../value-objects/payment-details.value-object";


export interface OrderItemConstructorParams {
    orderItemId: OrderItemId;
    productId: string;
    productName: string;
    unitPrice: Money;
    quantity: OrderItemQuantity;
    notes: OrderNotes | undefined;
}


export type OrderItemCreateParams = Omit<OrderItemConstructorParams, "orderItemId">;


export interface OrderItemPrimitives {
    orderItemId: string;
    productId: string;
    productName: string;
    unitPrice: string;
    quantity: number;
    lineTotal: string;
    notes: string | null;
}


export interface OrderConstructorParams {
    orderId: OrderId;
    tenantId: string;
    branchId: string;
    cashSessionId: string | undefined;
    orderNumber: number | undefined;
    buzzerNumber: BuzzerNumber | undefined;
    customerName: CustomerName | undefined;
    notes: OrderNotes | undefined;
    fulfillmentStatus: OrderFulfillmentStatus;
    items: OrderItem[];
    /** Sin pago la orden está por cobrar. */
    payment: OrderPayment | undefined;
    createdBy: string;
    createdAt: Date;
    readyBy: string | undefined;
    readyAt: Date | undefined;
    deliveredBy: string | undefined;
    deliveredAt: Date | undefined;
    cancelledBy: string | undefined;
    cancelledAt: Date | undefined;
    cancelReason: CancelReason | undefined;
    updatedAt: Date;
}


export type OrderCreateParams = Pick<
    OrderConstructorParams,
    "tenantId" | "branchId" | "buzzerNumber" | "customerName" | "notes" | "items" | "createdBy"
>;


export interface OrderCancelParams {
    cancelledBy: string;
    reason: CancelReason;
}


export interface OrderPayParams {
    details: PaymentDetails;
    cashSessionId: string;
    paidBy: string;
}


export interface OrderPrimitives {
    orderId: string;
    tenantId: string;
    branchId: string;
    cashSessionId: string | null;
    orderNumber: number;
    buzzerNumber: number | null;
    customerName: string | null;
    notes: string | null;
    fulfillmentStatus: OrderFulfillmentStatus;
    paymentStatus: OrderPaymentStatus;
    total: string;
    items: OrderItemPrimitives[];
    payment: OrderPaymentPrimitives | null;
    createdBy: string;
    createdAt: Date;
    readyBy: string | null;
    readyAt: Date | null;
    deliveredBy: string | null;
    deliveredAt: Date | null;
    cancelledBy: string | null;
    cancelledAt: Date | null;
    cancelReason: string | null;
    updatedAt: Date;
}


export interface ListOrdersFilters extends Pagination {
    tenantId: string;
    /** Sin sucursal salen las órdenes de todo el negocio. */
    branchId?: string | undefined;
    fulfillmentStatus?: OrderFulfillmentStatus | undefined;
    /** Con UNPAID salen las órdenes por cobrar: sin las canceladas, salvo que fulfillmentStatus diga otra cosa. */
    paymentStatus?: OrderPaymentStatus | undefined;
    /** Texto del buscador. Busca en el nombre del cliente, el número de la orden y el localizador. */
    search?: string | undefined;
}
