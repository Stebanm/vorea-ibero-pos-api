import { IsIn, IsOptional, IsString, Matches, MaxLength } from "class-validator";

import { PAYMENT_METHODS, PaymentMethod, VALIDATION_DEFAULTS } from "@/shared";
import { CreateOrderDto } from "./create-order.dto";


/** Los campos de la orden se heredan de CreateOrderDto, con sus mismas validaciones. */
export class CheckoutDto extends CreateOrderDto {
    @IsIn(PAYMENT_METHODS)
    method!: PaymentMethod;

    /** Solo en efectivo: lo que entregó el cliente, por ejemplo "50000" o "50000.50". */
    @IsOptional()
    @IsString()
    @Matches(VALIDATION_DEFAULTS.CASH_SESSION.AMOUNT_PATTERN, {
        message: "amountReceived debe ser un monto positivo con máximo 2 decimales.",
    })
    amountReceived?: string;

    /** Solo tarjeta o transferencia: número de aprobación o referencia del comprobante. */
    @IsOptional()
    @IsString()
    @MaxLength(VALIDATION_DEFAULTS.PAYMENT.MAX_LENGTH_REFERENCE)
    reference?: string;
}
