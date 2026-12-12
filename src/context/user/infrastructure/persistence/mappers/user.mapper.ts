import { RolCodeEnum } from "@/shared";

import { UserAggregate, UserListResponse } from "../../../domain";
import { UserModel } from "../models/user.model";
import { UserRolRow } from "../models/user-rol.row";


export class UserMapper {
  /** Convierte el usuario en el modelo que se guarda en la base. */
  public static toModel(user: UserAggregate): UserModel {
    const primitives = user.toPrimitives();

    const model = new UserModel();

    model.userId = primitives.userId;
    model.tenantId = primitives.tenantId;
    model.branchId = primitives.branchId;
    model.rolId = primitives.rolId;
    model.userName = primitives.userName;
    model.email = primitives.email;
    model.password = primitives.password;
    model.firstName = primitives.firstName;
    model.secondName = primitives.secondName;
    model.firstLastName = primitives.firstLastName;
    model.secondLastName = primitives.secondLastName;
    model.birthDate = primitives.birthDate;
    model.sex = primitives.sex;
    model.phone = primitives.phone;
    model.isActive = primitives.isActive;
    model.createdAt = primitives.createdAt;
    model.updatedAt = primitives.updatedAt;

    return model;
  }


  /** Reconstruye el usuario a partir de la fila leída de la base y el código de su rol. */
  public static toAggregate(model: UserModel, rolCode: RolCodeEnum): UserAggregate {
    return UserAggregate.fromPrimitives({ ...model, rolCode });
  }


  /** Arma el usuario que devuelve el listado, sin la contraseña y con el código y el nombre de su rol. */
  public static toResponse(model: UserModel, rol: UserRolRow): UserListResponse {
    return {
      userId: model.userId,
      tenantId: model.tenantId,
      branchId: model.branchId,
      rolId: model.rolId,
      rolCode: rol.rol_code,
      rolName: rol.rol_name,
      userName: model.userName,
      email: model.email,
      firstName: model.firstName,
      secondName: model.secondName,
      firstLastName: model.firstLastName,
      secondLastName: model.secondLastName,
      birthDate: model.birthDate,
      sex: model.sex,
      phone: model.phone,
      isActive: model.isActive,
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    };
  }


  /** Empareja cada usuario con su rol, que llega en las filas crudas de la misma consulta. */
  public static toResponseList(models: UserModel[], rows: UserRolRow[]): UserListResponse[] {
    const rolByUserId = new Map(rows.map((row) => [row.user_user_id, row]));

    return models.flatMap((model) => {
      const rol = rolByUserId.get(model.userId);

      return rol ? [UserMapper.toResponse(model, rol)] : [];
    });
  }
}
