import { VALIDATION_DEFAULTS } from "@/shared";

import { OrderNotesTooLongException } from "../exceptions/order.exceptions";


/**
 * Texto libre que acompaña la orden o uno de sus productos, por ejemplo: "sin cebolla".
 * La orden permite notas más largas que cada producto, por eso hay dos fábricas.
 */
export class OrderNotes {
    public readonly value: string;
    public static readonly MAX_LENGTH_ORDER = VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_NOTES;
    public static readonly MAX_LENGTH_ITEM = VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_ITEM_NOTES;


    private constructor(value: string) {
        this.value = value;
    }


    public static forOrder(raw: string | undefined): OrderNotes | undefined {
        return OrderNotes.fromText(raw, OrderNotes.MAX_LENGTH_ORDER);
    }


    public static forItem(raw: string | undefined): OrderNotes | undefined {
        return OrderNotes.fromText(raw, OrderNotes.MAX_LENGTH_ITEM);
    }

    
    /** Un texto vacío o solo con espacios cuenta como que no hay notas. */
    private static fromText(raw: string | undefined, maxLength: number): OrderNotes | undefined {
        const value = raw?.trim();

        if (!value) {
            return undefined;
        }

        if (value.length > maxLength) {
            throw new OrderNotesTooLongException(maxLength);
        }

        return new OrderNotes(value);
    }
}