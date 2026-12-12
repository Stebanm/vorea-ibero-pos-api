import { DomainException } from "@/shared";


/** La sucursal ya tiene una caja abierta. Código 1500. */
export class CashSessionAlreadyOpenException extends DomainException {
    constructor(branchId: string) {
        super({
            code: "1500",
            detail: `La sucursal ${branchId} ya tiene una sesión de caja abierta.`,
        });
    }
}


/** No existe o es de otro negocio. Código 1501. */
export class CashSessionNotFoundException extends DomainException {
    constructor(cashSessionId: string) {
        super({
            code: "1501",
            detail: `La sesión de caja ${cashSessionId} no existe o no está disponible.`,
        });
    }
}


/** Código 1502. */
export class CashSessionAlreadyClosedException extends DomainException {
    constructor(cashSessionId: string) {
        super({
            code: "1502",
            detail: `La sesión de caja ${cashSessionId} ya está cerrada.`,
        });
    }
}


/** Código 1503. */
export class CashSessionNotesTooLongException extends DomainException {
    constructor(maxLength: number) {
        super({
            code: "1503",
            detail: `Las notas del cierre deben tener máximo ${maxLength} caracteres.`,
        });
    }
}


/**
 * La caja no se cierra mientras su sucursal tenga órdenes por cobrar (RG-11), igual que Toast
 * pide cerrar las cuentas antes del turno. Usa el código que el análisis le dejó en el rango
 * de órdenes porque el bloqueo viene de ellas. Código 1530.
 */
export class CashSessionHasUnpaidOrdersException extends DomainException {
    constructor(cashSessionId: string, unpaidOrders: number) {
        super({
            code: "1530",
            detail: `La sucursal de la caja ${cashSessionId} tiene ${unpaidOrders} órdenes sin pagar.`,
        });
    }
}


/**
 * El efectivo esperado cambió entre el momento en que el panel pidió el resumen y el
 * momento en que la cajera envió el cierre. Pasa cuando entra un cobro en efectivo
 * mientras ella cuenta. El cierre se rechaza para que no quede registrado contra una
 * cifra vieja. Código 1504.
 */
export class CashSessionExpectedAmountChangedException extends DomainException {
    constructor(cashSessionId: string, sentAmount: string, currentAmount: string) {
        super({
            code: "1504",
            // Se guardan las dos cifras para que en el log se vea de cuánto fue el cambio.
            detail: `La caja ${cashSessionId} se intentó cerrar con un esperado de ${sentAmount}, pero el actual es ${currentAmount}.`,
        });
    }
}


/**
 * El conteo no coincide con el esperado y la cajera no dejó una nota que lo explique.
 * Si cuadra exacto, la nota sigue siendo opcional. Código 1505.
 */
export class CashSessionNotesRequiredException extends DomainException {
    constructor(cashSessionId: string, difference: string) {
        super({
            code: "1505",
            // La diferencia llega con signo: negativa es faltante y positiva es sobrante.
            detail: `La caja ${cashSessionId} tiene una diferencia de ${difference} y el cierre llegó sin notas.`,
        });
    }
}


/**
 * La caja existe, pero la abrió otra persona. Solo quien la abrió puede ver su resumen
 * y cerrarla (reglas R7 y R9). Cuando existan permisos de administrador, ellos serán
 * la excepción a esta regla. Código 1508.
 */
export class CashSessionNotOwnedException extends DomainException {
    constructor(cashSessionId: string, userId: string) {
        super({
            code: "1508",
            detail: `El usuario ${userId} intentó usar la caja ${cashSessionId}, que abrió otra persona.`,
        });
    }
}


/**
 * El usuario pertenece a una sucursal e intentó abrir caja en otra. Cada cajero solo
 * abre caja donde trabaja (regla R2). Código 1509.
 */
export class CashSessionBranchNotAllowedException extends DomainException {
    constructor(requestedBranchId: string, userBranchId: string) {
        super({
            code: "1509",
            // Se registran las dos sucursales para saber desde dónde se intentó y cuál le corresponde.
            detail: `Se intentó abrir caja en la sucursal ${requestedBranchId}, pero el usuario pertenece a la sucursal ${userBranchId}.`,
        });
    }
}


/**
 * El usuario no está asignado a ninguna sucursal, como ADMIN y OWNER, y por ahora
 * esos usuarios no abren caja. Se revisará cuando existan los permisos. Código 1510.
 */
export class CashSessionUserWithoutBranchException extends DomainException {
    constructor(userId: string) {
        super({
            code: "1510",
            detail: `El usuario ${userId} no tiene sucursal asignada y no puede abrir caja.`,
        });
    }
}