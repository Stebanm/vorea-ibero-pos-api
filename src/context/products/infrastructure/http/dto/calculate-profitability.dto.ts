import {
    IsNotEmpty,
    IsNumberString,
    IsOptional,
} from "class-validator";

export class CalculateProfitabilityDto {
    /** Costo del producto. */
    @IsNumberString()
    @IsNotEmpty()
    cost!: string;

    @IsOptional()
    @IsNumberString()
    price?: string;

    /** Margen sobre el precio de venta, de 0 a 100. */
    @IsOptional()
    @IsNumberString()
    targetMargin?: string;

}
