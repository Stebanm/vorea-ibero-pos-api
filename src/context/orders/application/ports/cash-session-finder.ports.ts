import { CashSessionFinderResponseAdapter } from "../interfaces/order.params";


/** Lo que el cobro necesita del módulo de caja. */
export abstract class CashSessionFinder {
    /** La caja abierta que abrió este usuario, o null si no tiene ninguna. */
    public abstract findOpenByUser(userId: string, tenantId: string): Promise<CashSessionFinderResponseAdapter | null>;
}