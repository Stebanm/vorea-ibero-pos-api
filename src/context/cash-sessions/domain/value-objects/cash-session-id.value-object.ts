import { generateUUID, Uuid } from "@/shared";


export class CashSessionId extends Uuid {
    private constructor(value: string) {
        super(value);
    }

    public static create(value: string): CashSessionId {
        return new CashSessionId(value);
    }

    public static generate(): CashSessionId {
        return new CashSessionId(generateUUID());
    }
}