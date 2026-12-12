import { DomainException } from "@/shared";


/** No existe o es de otro negocio. Código 1520. */
export class OrderNotFoundException extends DomainException {
    constructor(orderId: string) {
        super({
            code: "1520",
            detail: `La orden ${orderId} no existe o no está disponible.`,
        });
    }
}


/** El producto no existe en el negocio, está inactivo o la sucursal lo marcó como no disponible. Código 1522. */
export class ProductNotAvailableException extends DomainException {
    constructor(productId: string, branchId: string) {
        super({
            code: "1522",
            detail: `El producto ${productId} no está disponible en la sucursal ${branchId}.`,
        });
    }
}


/** Código 1532. */
export class EmptyOrderException extends DomainException {
    constructor() {
        super({
            code: "1532",
            detail: "Se intentó crear una orden sin productos.",
        });
    }
}


/** Código 1533. */
export class InvalidOrderItemQuantityException extends DomainException {
    constructor(quantity: number, max: number) {
        super({
            code: "1533",
            detail: `La cantidad ${quantity} no es válida. Debe ser un entero entre 1 y ${max}.`,
        });
    }
}


/** Lo usan las notas de la orden y las de cada producto, cada una con su propio máximo. Código 1534. */
export class OrderNotesTooLongException extends DomainException {
    constructor(maxLength: number) {
        super({
            code: "1534",
            detail: `Las notas deben tener máximo ${maxLength} caracteres.`,
        });
    }
}


/** Código 1535. */
export class CustomerNameTooLongException extends DomainException {
    constructor(maxLength: number) {
        super({
            code: "1535",
            detail: `El nombre del cliente debe tener máximo ${maxLength} caracteres.`,
        });
    }
}


/** Dos órdenes activas de la misma sucursal no pueden llevar el mismo localizador. Código 1523. */
export class BuzzerNumberInUseException extends DomainException {
    constructor(buzzerNumber: number, branchId: string) {
        super({
            code: "1523",
            detail: `El localizador ${buzzerNumber} ya lo tiene otra orden activa de la sucursal ${branchId}.`,
        });
    }
}


/** Por ejemplo entregar una orden que todavía no está lista o cancelar una ya entregada. Código 1524. */
export class InvalidOrderTransitionException extends DomainException {
    constructor(orderId: string, from: string, to: string) {
        super({
            code: "1524",
            detail: `La orden ${orderId} no puede pasar de ${from} a ${to}.`,
        });
    }
}


/**
 * La orden cambió de estado entre que se leyó y se guardó, casi siempre porque otro cajero
 * la marcó al mismo tiempo. Para quien la ve es lo mismo que una transición no permitida. Código 1524.
 */
export class OrderStatusChangedException extends DomainException {
    constructor(orderId: string) {
        super({
            code: "1524",
            detail: `La orden ${orderId} cambió de estado mientras se actualizaba.`,
        });
    }
}


/**
 * Cancelar una orden pagada dejaría el dinero en la caja sin una venta que lo respalde.
 * Mientras no exista la anulación del pago, una orden pagada no se cancela. Código 1526.
 */
export class PaidOrderCannotBeCancelledException extends DomainException {
    constructor(orderId: string) {
        super({
            code: "1526",
            detail: `La orden ${orderId} tiene un pago vigente y no se puede cancelar.`,
        });
    }
}


/** Vacío o más largo de lo permitido. Código 1528. */
export class InvalidCancelReasonException extends DomainException {
    constructor(maxLength: number) {
        super({
            code: "1528",
            detail: `El motivo de cancelación es obligatorio y debe tener máximo ${maxLength} caracteres.`,
        });
    }
}


/** Código 1531. */
export class BuzzerNumberOutOfRangeException extends DomainException {
    constructor(buzzerNumber: number, max: number) {
        super({
            code: "1531",
            detail: `El localizador ${buzzerNumber} no es válido. Debe ser un entero entre 1 y ${max}.`,
        });
    }
}


/**
 * Quien cobra no tiene una caja abierta. Desde la regla R4, el cobro busca la caja
 * abierta del usuario y ya no la de la sucursal, así que un mesero o alguien que ya
 * cerró su caja no puede cobrar. El código es de caja porque el motivo es la caja.
 * Código 1506.
 */
export class NoOpenCashSessionForUserException extends DomainException {
    constructor(userId: string) {
        super({
            code: "1506",
            detail: `El usuario ${userId} intentó cobrar sin tener una caja abierta.`,
        });
    }
}


/**
 * La orden llegó con una sucursal distinta a la de la caja de quien cobra (regla R5).
 * La orden siempre queda en la sucursal de esa caja. Código 1507.
 */
export class CashSessionBranchMismatchException extends DomainException {
    constructor(requestedBranchId: string, cashSessionBranchId: string) {
        super({
            code: "1507",
            detail: `La orden llegó para la sucursal ${requestedBranchId}, pero la caja del usuario está en la sucursal ${cashSessionBranchId}.`,
        });
    }
}

/** Una orden cancelada no se cobra (RG-10): ya no es una venta. Código 1538. */
export class CancelledOrderCannotBePaidException extends DomainException {
    constructor(orderId: string) {
        super({
            code: "1538",
            detail: `La orden ${orderId} está cancelada y no se puede cobrar.`,
        });
    }
}


/**
 * Error de programación y no del usuario. La orden se numeró dos veces o se intentó leer antes de guardarla.
 * Sale como error inesperado porque el cliente no puede hacer nada para corregirlo. Código 9999.
 */
export class OrderNumberInvariantException extends DomainException {
    constructor(detail: string) {
        super({
            code: "9999",
            detail,
        });
    }
}
