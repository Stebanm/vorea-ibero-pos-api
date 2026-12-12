import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from "class-validator";
import { Transform, Type } from "class-transformer";

import { VALIDATION_DEFAULTS } from "@/shared";
import {
    ORDER_FULFILLMENT_STATUSES,
    ORDER_PAYMENT_STATUSES,
    OrderFulfillmentStatus,
    OrderPaymentStatus
} from "../../../domain";


export class ListOrdersDto {
    /** Si llega, se responde solo esa orden y los demás filtros no se tienen en cuenta. */
    @IsOptional()
    @IsUUID()
    orderId?: string;

    /** Sin este filtro salen las órdenes de todas las sucursales del negocio. */
    @IsOptional()
    @IsUUID()
    branchId?: string;

    @IsOptional()
    @IsIn(ORDER_FULFILLMENT_STATUSES)
    fulfillmentStatus?: OrderFulfillmentStatus;

    /** UNPAID para ver las órdenes por cobrar, en cualquier estado de preparación y sin las canceladas. */
    @IsOptional()
    @IsIn(ORDER_PAYMENT_STATUSES)
    paymentStatus?: OrderPaymentStatus;

    /**
     * Texto del buscador. Puede ser parte del nombre del cliente, el número de la orden
     * o el localizador. Se puede combinar con los otros filtros.
     */
    @IsOptional()
    @Transform(({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value))
    @IsString()
    @MaxLength(VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_CUSTOMER_NAME)
    search?: string;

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