import { IsOptional, IsString, IsUUID, Matches, MaxLength } from "class-validator";

import { VALIDATION_DEFAULTS } from "@/shared";


export class CloseCashSessionDto {
    @IsUUID()
    cashSessionId!: string;

    /** Efectivo contado en el cajón, incluido el monto inicial. */
    @IsString()
    @Matches(VALIDATION_DEFAULTS.CASH_SESSION.AMOUNT_PATTERN, {
        message: "countedAmount debe ser un monto positivo con máximo 2 decimales.",
    })
    countedAmount!: string;

    /**
     * El efectivo esperado que la cajera vio en el resumen. 
     * Si cambió mientras contaba, el cierre responde 1504.
     */
    @IsString()
    @Matches(VALIDATION_DEFAULTS.CASH_SESSION.AMOUNT_PATTERN, {
        message: "expectedAmount debe ser un monto positivo con máximo 2 decimales.",
    })
    expectedAmount!: string;

    @IsOptional()
    @IsString()
    @MaxLength(VALIDATION_DEFAULTS.CASH_SESSION.MAX_LENGTH_NOTES)
    notes?: string;
}