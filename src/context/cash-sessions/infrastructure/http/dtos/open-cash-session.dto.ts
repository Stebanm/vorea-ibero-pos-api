import { IsString, IsUUID, Matches } from "class-validator";

import { VALIDATION_DEFAULTS } from "@/shared";


export class OpenCashSessionDto {
    @IsUUID()
    branchId!: string;

    /** Efectivo con el que arranca la caja, por ejemplo "200000" o "200000.50". */
    @IsString()
    @Matches(VALIDATION_DEFAULTS.CASH_SESSION.AMOUNT_PATTERN, {
        message: "openingAmount debe ser un monto positivo con máximo 2 decimales.",
    })
    openingAmount!: string;
}