import { generateUUID, Uuid } from "@/shared";


export class OrderItemId extends Uuid {
    private constructor(value: string) {
        super(value);
    }

    public static create(value: string): OrderItemId {
        return new OrderItemId(value);
    }

    public static generate(): OrderItemId {
        return new OrderItemId(generateUUID());
    }
}