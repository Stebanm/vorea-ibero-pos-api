import { Type } from "class-transformer";
import { IsDateString, IsIn, IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";

import { PAYMENT_METHODS, PaymentMethod, VALIDATION_DEFAULTS } from "@/shared";
import { PAYMENT_STATUSES, PaymentStatus } from "../../../domain";


export class ListPaymentsDto {
    /** Sin este filtro salen los pagos de todas las sucursales del negocio. */
    @IsOptional()
    @IsUUID()
    branchId?: string;

    /** Los pagos que entraron a una caja, para revisarla al cuadrarla. */
    @IsOptional()
    @IsUUID()
    cashSessionId?: string;

    @IsOptional()
    @IsUUID()
    orderId?: string;

    @IsOptional()
    @IsIn(PAYMENT_METHODS)
    method?: PaymentMethod;

    @IsOptional()
    @IsIn(PAYMENT_STATUSES)
    status?: PaymentStatus;

    /** Primer día del rango de cobro, AAAA-MM-DD, incluido. */
    @IsOptional()
    @IsDateString()
    startDate?: string;

    /** Último día del rango de cobro, AAAA-MM-DD, incluido. */
    @IsOptional()
    @IsDateString()
    endDate?: string;

    @Type(() => Number)
    @IsInt()
    @Min(VALIDATION_DEFAULTS.PAGINATION.MIN_VALUE)
    @IsOptional()
    pageNumber = VALIDATION_DEFAULTS.PAGINATION.PAGE_NUMBER;

    @Type(() => Number)
    @IsInt()
    @Min(VALIDATION_DEFAULTS.PAGINATION.MIN_VALUE)
    @Max(VALIDATION_DEFAULTS.PAGINATION.MAX_PAGE_SIZE)
    @IsOptional()
    pageSize = VALIDATION_DEFAULTS.PAGINATION.PAGE_SIZE;
}