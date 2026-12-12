import { VALIDATION_DEFAULTS } from "@/shared";
import { InvalidCancelReasonException } from "../exceptions/order.exceptions";


/** Por qué se canceló la orden. Se pide siempre para que el cierre de caja tenga cómo explicar cada cancelación. */
export class CancelReason {
    public readonly value: string;
    public static readonly MAX_LENGTH = VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_CANCEL_REASON;


    private constructor(value: string) {
        this.value = value;
    }


    public static fromText(raw: string | undefined): CancelReason {
        const value = raw?.trim();

        if (!value || value.length > CancelReason.MAX_LENGTH) {
            throw new InvalidCancelReasonException(CancelReason.MAX_LENGTH);
        }

        return new CancelReason(value);
    }
}