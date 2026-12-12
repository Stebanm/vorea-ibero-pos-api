import { Entity, Money } from "@/shared";

import { PaymentStatus } from "./interfaces/payment.enum";
import { PaymentId } from "./value-objects/payment-id.value-object";
import { PaymentDetails } from "./value-objects/payment-details.value-object";
import { PaymentReference } from "./value-objects/payment-reference.value-object";
import { InsufficientCashReceivedException } from "./exceptions/payment.exceptions";
import { OrderPaymentConstructorParams, OrderPaymentCreateParams, OrderPaymentPrimitives } from "./interfaces/order-payment.interfaces";


/**
 * El cobro de una orden. Solo existe dentro de su orden y se guarda junto con ella,
 * así nunca hay una orden pagada sin pago ni un pago sin orden.
 */
export class OrderPayment extends Entity<PaymentId> {
    private readonly status: PaymentStatus;
    private readonly details: PaymentDetails;
    private readonly amount: Money;
    private readonly changeGiven: Money | undefined;
    private readonly cashSessionId: string;
    private readonly paidBy: string;
    private readonly paidAt: Date;


    private constructor(params: OrderPaymentConstructorParams) {
        super(params.paymentId);

        this.status = params.status;
        this.details = params.details;
        this.amount = params.amount;
        this.changeGiven = params.changeGiven;
        this.cashSessionId = params.cashSessionId;
        this.paidBy = params.paidBy;
        this.paidAt = params.paidAt;
    }


    /**
     * Cobra el monto de la orden en la caja de quien cobra. En efectivo calcula las
     * vueltas; si lo recibido no alcanza, no hay cobro.
     */
    public static create({ amount, details, cashSessionId, paidBy }: OrderPaymentCreateParams): OrderPayment {
        return new OrderPayment({
            paymentId: PaymentId.generate(),
            status: PaymentStatus.Paid,
            details,
            amount,
            changeGiven: OrderPayment.changeFor(amount, details),
            cashSessionId,
            paidBy,
            paidAt: new Date(),
        });
    }


    public toPrimitives(): OrderPaymentPrimitives {
        return {
            paymentId: this.id.value,
            status: this.status,
            method: this.details.method,
            amount: this.amount.getAmount(),
            amountReceived: this.details.amountReceived?.getAmount() ?? null,
            changeGiven: this.changeGiven?.getAmount() ?? null,
            reference: this.details.reference?.value ?? null,
            cashSessionId: this.cashSessionId,
            paidBy: this.paidBy,
            paidAt: this.paidAt,
        };
    }


    /** Las vueltas se leen tal como se guardaron; no se recalculan. */
    public static fromPrimitives(primitives: OrderPaymentPrimitives): OrderPayment {
        return new OrderPayment({
            paymentId: PaymentId.create(primitives.paymentId),
            status: primitives.status,
            details: PaymentDetails.of({
                method: primitives.method,
                amountReceived: primitives.amountReceived === null ? undefined : Money.of(primitives.amountReceived),
                reference: PaymentReference.fromText(primitives.reference ?? undefined),
            }),
            amount: Money.of(primitives.amount),
            changeGiven: primitives.changeGiven === null ? undefined : Money.of(primitives.changeGiven),
            cashSessionId: primitives.cashSessionId,
            paidBy: primitives.paidBy,
            paidAt: primitives.paidAt,
        });
    }


    /** Solo el efectivo tiene vueltas. Si el cajero no indicó lo recibido, o no alcanza, el cobro no se hace. */
    private static changeFor(amount: Money, details: PaymentDetails): Money | undefined {
        if (!details.isCash()) {
            return undefined;
        }

        const received = details.amountReceived;

        if (received === undefined || received.isLessThan(amount)) {
            throw new InsufficientCashReceivedException(amount.getAmount(), received?.getAmount());
        }

        return received.subtract(amount);
    }
}
