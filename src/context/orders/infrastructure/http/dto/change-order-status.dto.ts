import { VALIDATION_DEFAULTS } from "@/shared";
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

import { OrderFulfillmentStatus } from "../../../domain";


export class ChangeOrderStatusDto {
    @IsUUID()
    orderId!: string;

    /**
     * Cualquier estado que exista. Si la orden no puede pasar a él, como volver a pendiente,
     * lo rechaza el dominio con 1524 y un mensaje que lo explica, en vez del 1000 genérico.
     */
    @IsEnum(OrderFulfillmentStatus)
    status!: OrderFulfillmentStatus;

    /** Solo cuenta al cancelar. Si falta o llega vacío lo rechaza el dominio con su propio código. */
    @IsOptional()
    @IsString()
    @MaxLength(VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_CANCEL_REASON)
    reason?: string;
}