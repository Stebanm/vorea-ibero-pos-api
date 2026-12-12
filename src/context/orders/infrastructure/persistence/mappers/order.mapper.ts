import { OrderAggregate, OrderItemPrimitives, OrderPaymentPrimitives, OrderPrimitives } from "../../../domain";

import { OrderModel } from "../model/order.model";
import { OrderItemModel } from "../model/order-item.model";
import { PaymentModel } from "../model/payment.model";


export class OrderMapper {
    public static toModel(order: OrderAggregate): OrderModel {
        const primitives = order.toPrimitives();

        const model = new OrderModel();

        model.orderId = primitives.orderId;
        model.tenantId = primitives.tenantId;
        model.branchId = primitives.branchId;
        model.cashSessionId = primitives.cashSessionId;
        model.orderNumber = primitives.orderNumber;
        model.buzzerNumber = primitives.buzzerNumber;
        model.customerName = primitives.customerName;
        model.notes = primitives.notes;
        model.fulfillmentStatus = primitives.fulfillmentStatus;
        model.paymentStatus = primitives.paymentStatus;
        model.total = primitives.total;
        model.createdBy = primitives.createdBy;
        model.createdAt = primitives.createdAt;
        model.readyBy = primitives.readyBy;
        model.readyAt = primitives.readyAt;
        model.deliveredBy = primitives.deliveredBy;
        model.deliveredAt = primitives.deliveredAt;
        model.cancelledBy = primitives.cancelledBy;
        model.cancelledAt = primitives.cancelledAt;
        model.cancelReason = primitives.cancelReason;
        model.updatedAt = primitives.updatedAt;

        return model;
    }


    public static toItemModels(order: OrderAggregate): OrderItemModel[] {
        const { orderId, items } = order.toPrimitives();

        return items.map((item: OrderItemPrimitives) => {
            const model = new OrderItemModel();

            model.orderItemId = item.orderItemId;
            model.orderId = orderId;
            model.productId = item.productId;
            model.productName = item.productName;
            model.unitPrice = item.unitPrice;
            model.quantity = item.quantity;
            model.lineTotal = item.lineTotal;
            model.notes = item.notes;

            return model;
        });
    }


    /**
     * El pago vive en su propia tabla, con los datos de la orden a la que pertenece y la
     * caja de quien cobró. Sin pago no hay fila.
     */
    public static toPaymentModel(order: OrderAggregate): PaymentModel | null {
        const { orderId, tenantId, branchId, payment } = order.toPrimitives();

        if (payment === null) {
            return null;
        }

        const model = new PaymentModel();

        model.paymentId = payment.paymentId;
        model.tenantId = tenantId;
        model.branchId = branchId;
        model.orderId = orderId;
        model.cashSessionId = payment.cashSessionId;
        model.status = payment.status;
        model.method = payment.method;
        model.amount = payment.amount;
        model.amountReceived = payment.amountReceived;
        model.changeGiven = payment.changeGiven;
        model.reference = payment.reference;
        model.createdBy = payment.paidBy;
        model.createdAt = payment.paidAt;
        model.updatedAt = payment.paidAt;

        return model;
    }


    public static toPrimitives(model: OrderModel, items: OrderItemModel[], payment: PaymentModel | null): OrderPrimitives {
        return {
            orderId: model.orderId,
            tenantId: model.tenantId,
            branchId: model.branchId,
            cashSessionId: model.cashSessionId,
            orderNumber: model.orderNumber,
            buzzerNumber: model.buzzerNumber,
            customerName: model.customerName,
            notes: model.notes,
            fulfillmentStatus: model.fulfillmentStatus,
            paymentStatus: model.paymentStatus,
            total: model.total,
            items: items.map((item) => OrderMapper.toItemPrimitives(item)),
            payment: payment === null ? null : OrderMapper.toPaymentPrimitives(payment),
            createdBy: model.createdBy,
            createdAt: model.createdAt,
            readyBy: model.readyBy,
            readyAt: model.readyAt,
            deliveredBy: model.deliveredBy,
            deliveredAt: model.deliveredAt,
            cancelledBy: model.cancelledBy,
            cancelledAt: model.cancelledAt,
            cancelReason: model.cancelReason,
            updatedAt: model.updatedAt,
        };
    }


    public static toDomain(model: OrderModel, items: OrderItemModel[], payment: PaymentModel | null): OrderAggregate {
        return OrderAggregate.fromPrimitives(OrderMapper.toPrimitives(model, items, payment));
    }


    private static toPaymentPrimitives(model: PaymentModel): OrderPaymentPrimitives {
        return {
            paymentId: model.paymentId,
            status: model.status,
            method: model.method,
            amount: model.amount,
            amountReceived: model.amountReceived,
            changeGiven: model.changeGiven,
            reference: model.reference,
            cashSessionId: model.cashSessionId,
            paidBy: model.createdBy,
            paidAt: model.createdAt,
        };
    }


    private static toItemPrimitives(item: OrderItemModel): OrderItemPrimitives {
        return {
            orderItemId: item.orderItemId,
            productId: item.productId,
            productName: item.productName,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
            notes: item.notes,
        };
    }
}