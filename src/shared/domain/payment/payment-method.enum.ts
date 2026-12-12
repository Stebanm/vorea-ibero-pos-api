/**
 * Con qué pagó el cliente. Vive en shared porque lo usan dos módulos: órdenes lo
 * registra al cobrar y caja lo cuenta al cuadrar el turno. Los valores tienen que
 * coincidir con la restricción chk_payments_method de la tabla payments.
 */
export enum PaymentMethod {
    Cash = "CASH",
    DebitCard = "DEBIT_CARD",
    CreditCard = "CREDIT_CARD",
    Transfer = "TRANSFER",
}


export const PAYMENT_METHODS: readonly PaymentMethod[] = Object.values(PaymentMethod);