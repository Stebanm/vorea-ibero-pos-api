import { generateUUID, Uuid } from "@/shared";


export class OrderId extends Uuid {
    private constructor(value: string) {
        super(value);
    }

    public static create(value: string): OrderId {
        return new OrderId(value);
    }

    public static generate(): OrderId {
        return new OrderId(generateUUID());
    }
}