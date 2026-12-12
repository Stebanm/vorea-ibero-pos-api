import { RolCodeEnum } from "@/shared";


/** Columnas que la consulta agrega a cada usuario con los datos de su rol. */
export interface UserRolRow {
  user_user_id: string;
  rol_code: RolCodeEnum;
  rol_name: string;
}
