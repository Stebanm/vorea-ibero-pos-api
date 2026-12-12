import { RolCodeEnum } from "./rol-code.enum";
import { RolNotAllowedException } from "./rol-code.exception";


/** Roles que gestionan todo el negocio. No se ligan a una sucursal. */
export const ADMINISTRATIVE_ROLES: readonly RolCodeEnum[] = [
    RolCodeEnum.Owner,
    RolCodeEnum.Admin
];


/** Roles que trabajan dentro de una sucursal concreta. */
export const OPERATIONAL_ROLES: readonly RolCodeEnum[] = [
    RolCodeEnum.Supervisor,
    RolCodeEnum.Cashier,
    RolCodeEnum.Waiter,
    RolCodeEnum.Kitchen
]


/**
 * Corta la operación si el rol del usuario no está entre los permitidos. Los casos
 * de uso la llaman al principio, antes de leer o validar nada más. Cuando exista
 * el módulo de permisos, esta revisión se reemplaza por la suya.
 */
export function ensureRolAllowed(rolCode: RolCodeEnum, allowed: readonly RolCodeEnum[]): void {
    if (!allowed.includes(rolCode)) {
        throw new RolNotAllowedException(rolCode);
    }
}
