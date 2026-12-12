import { Money, PaymentMethod } from "@/shared";

import { PaymentDetailsParams } from "../interfaces/order-payment.interfaces";
import { InvalidPaymentDetailsException } from "../exceptions/payment.exceptions";
import { PaymentReference } from "./payment-reference.value-object";


/**
 * Cómo pagó el cliente. Solo revisa que los datos correspondan al método:
 * lo recibido es de efectivo y la referencia es de tarjeta o transferencia.
 * No sabe cuánto cuesta la orden; eso lo resuelve OrderPayment.
 */
export class PaymentDetails {
    public readonly method: PaymentMethod;
    public readonly amountReceived: Money | undefined;
    public readonly reference: PaymentReference | undefined;


    private constructor(params: PaymentDetailsParams) {
        this.method = params.method;
        this.amountReceived = params.amountReceived;
        this.reference = params.reference;
    }


    public static of(params: PaymentDetailsParams): PaymentDetails {
        PaymentDetails.assertMatchesMethod(params);

        return new PaymentDetails(params);
    }


    public isCash(): boolean {
        return this.method === PaymentMethod.Cash;
    }


    /**
     * Evita que se mezclen datos de métodos distintos. Con tarjeta o transferencia se cobra el monto exacto,
     * así que no hay recibido; y la referencia sale del datáfono o del comprobante, así que en efectivo no existe.
     */
    private static assertMatchesMethod({ method, amountReceived, reference }: PaymentDetailsParams): void {
        const isCash = method === PaymentMethod.Cash;

        if (!isCash && amountReceived !== undefined) {
            throw new InvalidPaymentDetailsException(`Lo recibido solo aplica a efectivo, no a ${method}.`);
        }

        if (isCash && reference !== undefined) {
            throw new InvalidPaymentDetailsException("La referencia solo aplica a tarjeta o transferencia.");
        }
    }
}
