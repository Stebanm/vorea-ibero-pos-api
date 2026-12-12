import { generateUUID, Uuid } from "@/shared";

export class PaymentId extends Uuid {
    private constructor(value: string) {
        super(value);
    }

    public static create(value: string): PaymentId {
        return new PaymentId(value);
    }

    public static generate(): PaymentId {
        return new PaymentId(generateUUID());
    }
}