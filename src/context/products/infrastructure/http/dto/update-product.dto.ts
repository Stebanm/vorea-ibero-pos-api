import {
  IsIn,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
} from "class-validator";
import { ENTITY_STATUSES_USER_SET, EntityStatus } from "@/shared";

export class UpdateProductDto {
  @IsUUID()
  productId!: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  /**
   * Si cambia el precio, el costo o el margen, lo que no llegue se toma de lo
   * guardado y los tres resultantes tienen que cuadrar.
   */
  @IsOptional()
  @IsString()
  price?: string;

  @IsOptional()
  @IsNumberString()
  cost?: string;

  @IsOptional()
  @IsNumberString()
  targetMargin?: string;

  @IsOptional()
  @IsIn(ENTITY_STATUSES_USER_SET)
  status?: EntityStatus;

}
