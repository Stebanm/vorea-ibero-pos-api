import { Type } from "class-transformer";
import { IsDateString, IsIn, IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";

import { VALIDATION_DEFAULTS } from "@/shared";

import { CASH_SESSION_STATUSES, CashSessionStatus } from "../../../domain";


export class ListCashSessionsDto {
    /** Sin este filtro salen las sesiones de todas las sucursales del negocio. */
    @IsOptional()
    @IsUUID()
    branchId?: string;

    @IsOptional()
    @IsIn(CASH_SESSION_STATUSES)
    status?: CashSessionStatus;

    /** Primer día del rango de apertura, AAAA-MM-DD, incluido. */
    @IsOptional()
    @IsDateString()
    startDate?: string;

    /** Último día del rango de apertura, AAAA-MM-DD, incluido. */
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