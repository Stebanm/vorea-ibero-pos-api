import { DomainException } from "@/shared";


/** La orden ya tiene su pago. Pasa también cuando se intenta cobrar dos veces la misma orden. Código 1553. */
export class OrderAlreadyPaidException extends DomainException {
    constructor(orderId: string) {
        super({
            code: "1553",
            detail: `La orden ${orderId} ya tiene un pago.`,
        });
    }
}


/** Con efectivo, lo que entrega el cliente tiene que cubrir el monto. Código 1555. */
export class InsufficientCashReceivedException extends DomainException {
    constructor(amount: string, received: string | undefined) {
        super({
            code: "1555",
            detail: `El efectivo recibido (${received ?? "nada"}) no cubre el monto de ${amount}.`,
        });
    }
}


/** Lo recibido solo aplica a efectivo, y la referencia solo a tarjeta o transferencia. Código 1556. */
export class InvalidPaymentDetailsException extends DomainException {
    constructor(detail: string) {
        super({
            code: "1556",
            detail,
        });
    }
}


/** Código 1557. */
export class PaymentReferenceTooLongException extends DomainException {
    constructor(maxLength: number) {
        super({
            code: "1557",
            detail: `La referencia del pago debe tener máximo ${maxLength} caracteres.`,
        });
    }
}
