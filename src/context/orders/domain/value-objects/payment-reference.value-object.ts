import { VALIDATION_DEFAULTS } from "@/shared";
import { PaymentReferenceTooLongException } from "../exceptions/payment.exceptions";


/**
 * Número de aprobación del datáfono o referencia del comprobante de la transferencia.
 * Es opcional para no frenar al cajero, pero ayuda a resolver un reclamo como "me cobraron dos veces".
 */
export class PaymentReference {
    public readonly value: string;
    public static readonly MAX_LENGTH = VALIDATION_DEFAULTS.PAYMENT.MAX_LENGTH_REFERENCE;


    private constructor(value: string) {
        this.value = value;
    }


    /** Vacía o solo con espacios cuenta como que no se escribió. */
    public static fromText(raw: string | undefined): PaymentReference | undefined {
        const value = raw?.trim();

        if (!value) {
            return undefined;
        }

        if (value.length > PaymentReference.MAX_LENGTH) {
            throw new PaymentReferenceTooLongException(PaymentReference.MAX_LENGTH);
        }

        return new PaymentReference(value);
    }
}