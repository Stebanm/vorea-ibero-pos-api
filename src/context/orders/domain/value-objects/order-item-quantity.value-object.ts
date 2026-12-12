import { VALIDATION_DEFAULTS } from "@/shared";
import { InvalidOrderItemQuantityException } from "../exceptions/order.exceptions";

export class OrderItemQuantity {
    public readonly value: number;
    public static readonly MAX = VALIDATION_DEFAULTS.ORDER.MAX_ITEM_QUANTITY;


    private constructor(value: number) {
        this.value = value;
    }


    public static of(value: number): OrderItemQuantity {
        if (!Number.isInteger(value) || value < 1 || value > OrderItemQuantity.MAX) {
            throw new InvalidOrderItemQuantityException(value, OrderItemQuantity.MAX);
        }

        return new OrderItemQuantity(value);
    }
}