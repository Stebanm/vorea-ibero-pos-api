import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from "class-validator";

import { VALIDATION_DEFAULTS } from "@/shared";

import { UserSexEnum } from "../../../domain";


export class SearchUsersDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @IsUUID()
  rolId?: string;

  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsEnum(UserSexEnum)
  sex?: UserSexEnum;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsDateString()
  updatedAt?: string;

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
