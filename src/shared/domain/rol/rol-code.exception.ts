import { DomainException } from "../domain.exception";


export class InvalidRolCodeException extends DomainException {
    constructor(reason: string) {
        super({
            code: "1017",
            detail: `El código del rol es inválido ${reason}.`,
        });
    }
}

/**
 * El usuario está autenticado y es del negocio, pero su rol no puede hacer esta
 * operación. Lo lanzan los casos de uso que limitan por rol mientras no exista el
 * módulo de permisos. Código 1110, que sale como 403.
 */
export class RolNotAllowedException extends DomainException {
    constructor(rolCode: string) {
        super({
            code: "1110",
            detail: `El rol ${rolCode} no tiene permiso para esta operación.`,
        });
    }
}
