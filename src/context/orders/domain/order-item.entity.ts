import { Entity, Money } from "@/shared";

import { OrderItemConstructorParams, OrderItemCreateParams, OrderItemPrimitives } from "./interfaces/order.domain";
import { OrderItemId } from "./value-objects/order-item-id.value-object";
import { OrderItemQuantity } from "./value-objects/order-item-quantity.value-object";
import { OrderNotes } from "./value-objects/order-notes.value-object";


/** Una línea de la orden. Solo existe dentro de su orden y se guarda junto con ella. */
export class OrderItem extends Entity<OrderItemId> {
    private readonly productId: string;
    private readonly productName: string;
    private readonly unitPrice: Money;
    private readonly quantity: OrderItemQuantity;
    private readonly notes: OrderNotes | undefined;


    private constructor(params: OrderItemConstructorParams) {
        super(params.orderItemId);

        this.productId = params.productId;
        this.productName = params.productName;
        this.unitPrice = params.unitPrice;
        this.quantity = params.quantity;
        this.notes = params.notes;
    }


    public static create(params: OrderItemCreateParams): OrderItem {
        return new OrderItem({ ...params, orderItemId: OrderItemId.generate() });
    }


    public lineTotal(): Money {
        return this.unitPrice.multiply(this.quantity.value);
    }


    public toPrimitives(): OrderItemPrimitives {
        return {
            orderItemId: this.id.value,
            productId: this.productId,
            productName: this.productName,
            unitPrice: this.unitPrice.getAmount(),
            quantity: this.quantity.value,
            lineTotal: this.lineTotal().getAmount(),
            notes: this.notes?.value ?? null,
        };
    }


    public static fromPrimitives(primitives: OrderItemPrimitives): OrderItem {
        return new OrderItem({
            orderItemId: OrderItemId.create(primitives.orderItemId),
            productId: primitives.productId,
            productName: primitives.productName,
            unitPrice: Money.of(primitives.unitPrice),
            quantity: OrderItemQuantity.of(primitives.quantity),
            notes: OrderNotes.forItem(primitives.notes ?? undefined),
        });
    }
}