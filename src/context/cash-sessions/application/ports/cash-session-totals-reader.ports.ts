import { CashSessionTotals } from "../../domain";


/** Lo que caja necesita de pagos y órdenes para cuadrar un turno. */
export abstract class CashSessionTotalsReader {
    /**
     * Los pagos vigentes de la caja agrupados por medio de pago, y las órdenes que se tomaron
     * en ella y siguen sin cobrar. Sin movimientos devuelve listas y totales en cero.
     */
    public abstract read(cashSessionId: string, tenantId: string): Promise<CashSessionTotals>;
}