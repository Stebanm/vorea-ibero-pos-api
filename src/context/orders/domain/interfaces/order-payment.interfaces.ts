import { Money, PaymentMethod } from "@/shared";

import { PaymentStatus } from "./payment.enum";
import { PaymentId } from "../value-objects/payment-id.value-object";
import { PaymentDetails } from "../value-objects/payment-details.value-object";
import { PaymentReference } from "../value-objects/payment-reference.value-object";



export interface OrderPaymentConstructorParams {
    paymentId: PaymentId;
    status: PaymentStatus;
    details: PaymentDetails;
    amount: Money;
    changeGiven: Money | undefined;
    cashSessionId: string;
    paidBy: string;
    paidAt: Date;
}


/** El monto no lo envía el cajero: lo pone la orden con su total. */
export type OrderPaymentCreateParams = Pick<OrderPaymentConstructorParams, "amount" | "details" | "cashSessionId" | "paidBy">;


export interface OrderPaymentPrimitives {
    paymentId: string;
    status: PaymentStatus;
    method: PaymentMethod;
    amount: string;
    amountReceived: string | null;
    changeGiven: string | null;
    reference: string | null;
    cashSessionId: string;
    paidBy: string;
    paidAt: Date;
}


export interface PaymentDetailsParams {
    method: PaymentMethod;
    amountReceived: Money | undefined;
    reference: PaymentReference | undefined;
}
