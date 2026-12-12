import { VALIDATION_DEFAULTS } from "@/shared";
import { CustomerNameTooLongException } from "../exceptions/order.exceptions";


/** 
 * Nombre corto con el que se reconoce al cliente en el mostrador. 
 * Es opcional, al cliente se le llama por el localizador. 
 */
export class CustomerName {
    public readonly value: string;
    public static readonly MAX_LENGTH = VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_CUSTOMER_NAME;


    private constructor(value: string) {
        this.value = value;
    }


    public static fromText(raw: string | undefined): CustomerName | undefined {
        const value = raw?.trim();

        if (!value) {
            return undefined;
        }

        if (value.length > CustomerName.MAX_LENGTH) {
            throw new CustomerNameTooLongException(CustomerName.MAX_LENGTH);
        }

        return new CustomerName(value);
    }
}