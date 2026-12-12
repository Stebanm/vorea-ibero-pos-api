import {
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from "class-validator";

export class CreateProductDto {

  @IsUUID()
  categoryId!: string;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @IsOptional()
  description: string | undefined;

  @IsString()
  @IsOptional()
  imageUrl: string | undefined;

  /**
   * Precio, costo y margen tienen que cuadrar: el precio debe dejar ese margen
   * sobre el costo. El front puede obtener el precio en POST /products/profitability.
   */
  @IsString()
  price!: string;

  @IsNumberString()
  cost!: string;

  @IsNumberString()
  targetMargin!: string;

}
