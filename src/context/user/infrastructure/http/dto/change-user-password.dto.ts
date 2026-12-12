import { VALIDATION_DEFAULTS } from "@/shared";
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";


export class ChangeUserPasswordDto {
  @IsUUID()
  userId!: string;

  /** Solo se compara contra el hash guardado, así que no lleva las reglas de una contraseña nueva. */
  @IsOptional()
  @IsString()
  @MaxLength(VALIDATION_DEFAULTS.PASSWORD_LIMITS.MAX_LENGTH)
  currentPassword?: string;

  /** Las reglas de la contraseña nueva las revisa UserPlainPassword en el dominio. */
  @IsString()
  newPassword!: string;
}
