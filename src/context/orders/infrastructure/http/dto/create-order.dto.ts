import { Type } from "class-transformer";
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsInt,
    IsOptional,
    IsString,
    IsUUID,
    Max,
    MaxLength,
    Min,
    ValidateNested
} from "class-validator";

import { VALIDATION_DEFAULTS } from "@/shared";


export class CreateOrderItemsDto {
    @IsUUID()
    productId!: string;

    @IsInt()
    @Min(1)
    @Max(VALIDATION_DEFAULTS.ORDER.MAX_ITEM_QUANTITY)
    quantity!: number;

    @IsOptional()
    @IsString()
    @MaxLength(VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_ITEM_NOTES)
    notes?: string;
}


export class CreateOrderDto {
    @IsUUID()
    branchId!: string;

    /** Número del localizador que se le entrega al cliente, si el local los usa. */
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(VALIDATION_DEFAULTS.ORDER.MAX_BUZZER_NUMBER)
    buzzerNumber?: number;

    @IsOptional()
    @IsString()
    @MaxLength(VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_CUSTOMER_NAME)
    customerName?: string;

    @IsOptional()
    @IsString()
    @MaxLength(VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_NOTES)
    notes?: string;

    @IsArray()
    @ArrayMinSize(1, { message: "La orden debe tener al menos un producto." })
    @ArrayMaxSize(VALIDATION_DEFAULTS.ORDER.MAX_ITEMS)
    @ValidateNested({ each: true })
    @Type(() => CreateOrderItemsDto)
    items!: CreateOrderItemsDto[];
}