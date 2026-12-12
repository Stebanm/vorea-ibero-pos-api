import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

import { VALIDATION_DEFAULTS } from "@/shared";

import { UserSexEnum } from "../../../domain";


export class CreateUserDto {
  @IsOptional()
  @IsUUID()
  branchId?: string | null;

  @IsUUID()
  rolId!: string;

  @IsString()
  @MinLength(VALIDATION_DEFAULTS.USER.MIN_LENGTH_USER_NAME)
  @MaxLength(VALIDATION_DEFAULTS.USER.MAX_LENGTH_USER_NAME)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: "El nombre de usuario solo puede contener letras, números, puntos, guiones bajos y guiones.",
  })
  userName!: string;

  @IsOptional()
  @IsEmail()
  @MinLength(VALIDATION_DEFAULTS.USER.MIN_LENGTH_EMAIL)
  @MaxLength(VALIDATION_DEFAULTS.USER.MAX_LENGTH_EMAIL)
  email?: string | null;

  /** Las reglas de la contraseña las revisa UserPlainPassword en el dominio. */
  @IsString()
  password!: string;

  @IsString()
  @MinLength(VALIDATION_DEFAULTS.USER.MIN_LENGTH_NAME)
  @MaxLength(VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME)
  firstName!: string;

  @IsOptional()
  @IsString()
  @MinLength(VALIDATION_DEFAULTS.USER.MIN_LENGTH_NAME)
  @MaxLength(VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME)
  secondName?: string | null;

  @IsString()
  @MinLength(VALIDATION_DEFAULTS.USER.MIN_LENGTH_NAME)
  @MaxLength(VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME)
  firstLastName!: string;

  @IsOptional()
  @IsString()
  @MinLength(VALIDATION_DEFAULTS.USER.MIN_LENGTH_NAME)
  @MaxLength(VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME)
  secondLastName?: string | null;

  @IsDateString()
  birthDate!: string;

  @IsEnum(UserSexEnum)
  sex!: UserSexEnum;

  @IsOptional()
  @IsString()
  @MinLength(VALIDATION_DEFAULTS.USER.MIN_LENGTH_PHONE)
  @MaxLength(VALIDATION_DEFAULTS.USER.MAX_LENGTH_PHONE)
  @Matches(/^[0-9+\-\s()]+$/, {
    message: "El teléfono contiene caracteres no válidos.",
  })
  phone?: string | null;
}
