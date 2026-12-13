import { DomainException } from "@/shared/domain/domain.exception";


export class InvalidUserNameException extends DomainException {
  constructor(reason: string) {
    super({
      code: "1019",
      detail: `El nombre de usuario es inválido ${reason}.`,
    });
  }
}


export class InvalidUserEmailException extends DomainException {
  constructor(reason: string) {
    super({
      code: "1020",
      detail: `El correo electrónico es inválido ${reason}.`,
    });
  }
}


export class InvalidUserPasswordException extends DomainException {
  constructor(reason: string) {
    super({
      code: "1021",
      detail: `La contraseña es inválida ${reason}.`,
    });
  }
}


/**
 * El hash guardado no es de argon2. No es un error de quien hace la petición
 * sino un dato dañado o migrado mal, por eso va en el rango de sistema y no
 * con las reglas de la contraseña.
 */
export class InvalidUserPasswordHashException extends DomainException {
  constructor() {
    super({
      code: "9001",
      detail: "El hash de la contraseña guardado no es un hash argon2 válido.",
    });
  }
}


export class InvalidUserPersonNameException extends DomainException {
  constructor(reason: string) {
    super({
      code: "1022",
      detail: `El nombre o apellido del usuario es inválido: ${reason}.`,
    });
  }
}


export class InvalidUserBirthDateException extends DomainException {
  constructor(reason: string) {
    super({
      code: "1023",
      detail: `La fecha de nacimiento es inválida ${reason}.`,
    });
  }
}


export class InvalidUserSexException extends DomainException {
  constructor(reason: string) {
    super({
      code: "1024",
      detail: `El sexo del usuario es inválido ${reason}.`,
    });
  }
}


export class InvalidUserPhoneException extends DomainException {
  constructor(reason: string) {
    super({
      code: "1025",
      detail: `El teléfono es inválido ${reason}.`,
    });
  }
}


export class UserAlreadyActiveException extends DomainException {
  constructor() {
    super({
      code: "1213",
      detail: "El usuario ya se encuentra activo.",
    });
  }
}


export class UserAlreadyInactiveException extends DomainException {
  constructor() {
    super({
      code: "1214",
      detail: "El usuario ya se encuentra inactivo.",
    });
  }
}


export class UserNotFoundException extends DomainException {
  constructor(id: string) {
    super({
      code: "1215",
      detail: `No existe un usuario con id '${id}'.`,
    });
  }
}


export class UserNameAlreadyExistsException extends DomainException {
  constructor(userName: string) {
    super({
      code: "1211",
      detail: `El nombre de usuario '${userName}' ya se encuentra registrado.`,
    });
  }
}


export class UserEmailAlreadyExistsException extends DomainException {
  constructor(email: string) {
    super({
      code: "1212",
      detail: `El correo electrónico '${email}' ya se encuentra registrado.`,
    });
  }
}


export class AdministrativeUserCannotBelongToBranchException extends DomainException {
  constructor() {
    super({
      code: "1027",
      detail:
        "Un usuario con rol administrativo no puede pertenecer a una sucursal.",
    });
  }
}


export class OperationalUserRequiresBranchException extends DomainException {
  constructor() {
    super({
      code: "1028",
      detail: "Un usuario con rol operativo debe pertenecer a una sucursal.",
    });
  }
}


export class UserRolNotFoundException extends DomainException {
  constructor(rolId: string) {
    super({
      code: "1210",
      detail: `El rol '${rolId}' no existe.`,
    });
  }
}


export class EmptyUpdateException extends DomainException {
  constructor() {
    super({
      code: "1030",
      detail: "No se proporcionaron datos para actualizar el usuario.",
    });
  }
}


export class IncorrectCurrentPasswordException extends DomainException {
  constructor() {
    super({
      code: "1033",
      detail: "La contraseña actual no es correcta.",
    });
  }
}


export class UnauthorizedPasswordChangeException extends DomainException {
  constructor() {
    super({
      code: "1034",
      detail:
        "El usuario no tiene permisos para cambiar la contraseña de otro usuario.",
    });
  }
}


/**
 * El usuario ya tiene cajas, órdenes o pagos a su nombre. Borrarlo dejaría esos registros
 * sin responsable, así que se pide desactivarlo en su lugar.
 */
export class UserHasHistoryException extends DomainException {
  constructor(userId: string) {
    super({
      code: "1218",
      detail: `El usuario '${userId}' tiene movimientos registrados y no se puede eliminar.`,
    });
  }
}


export class CannotDeleteOwnUserException extends DomainException {
  constructor() {
    super({
      code: "1219",
      detail: "Un usuario no puede eliminar su propia cuenta.",
    });
  }
}
