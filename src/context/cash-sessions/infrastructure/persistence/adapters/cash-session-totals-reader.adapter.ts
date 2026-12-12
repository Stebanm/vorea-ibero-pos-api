import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";

import { DataSource } from "typeorm";

import { CashSessionTotalsReader } from "../../../application";
import { CashSessionTotals, CountAndTotal, PaymentMethodRow } from "../../../domain";


/**
 * Lee con SQL las tablas de pagos y de órdenes, que son del módulo de órdenes.
 * OrdersModule importa CashSessionsModule, así que caja no puede importar órdenes
 * sin que los módulos queden en círculo.
 */
@Injectable()
export class CashSessionTotalsReaderAdapter implements CashSessionTotalsReader {
    private readonly dataSource: DataSource;


    constructor(@InjectDataSource() dataSource: DataSource) {
        this.dataSource = dataSource;
    }


    /** Las dos consultas no dependen una de la otra, así que corren al mismo tiempo. */
    public async read(cashSessionId: string, tenantId: string): Promise<CashSessionTotals> {
        const [payments, pendingOrders] = await Promise.all([
            this.readPayments(cashSessionId, tenantId),
            this.readPendingOrders(cashSessionId, tenantId),
        ]);

        return { payments, pendingOrders };
    }


    /**
     * Los pagos vigentes de la caja, una fila por medio de pago.
     * Se suma el monto de cada pago y no lo recibido: al cajón solo entra el valor de la orden,
     * porque las vueltas salen en el mismo momento.
     */
    private async readPayments(cashSessionId: string, tenantId: string): Promise<PaymentMethodRow[]> {
        return this.dataSource.query(
            `SELECT method,
                    COUNT(*)::INTEGER AS count,
                    SUM(amount)::NUMERIC(12, 2)::TEXT AS total
             FROM payments
             WHERE tenant_id = $1 AND cash_session_id = $2 AND status = 'PAID'
             GROUP BY method`,
            [tenantId, cashSessionId]
        );
    }


    /**
     * Las órdenes por cobrar de la sucursal de la caja, con lo que suman: sin pagar y sin
     * cancelar, en cualquier estado de preparación. Se cuentan por sucursal y no por caja
     * porque una orden sin pagar no tiene caja hasta que se cobra (RG-11). Con una sola caja abierta por sucursal es lo mismo que contar las de la caja.
     */
    private async readPendingOrders(cashSessionId: string, tenantId: string): Promise<CountAndTotal> {
        const [row]: CountAndTotal[] = await this.dataSource.query(
            `SELECT COUNT(*)::INTEGER AS count,
                    COALESCE(SUM(total), 0)::NUMERIC(12, 2)::TEXT AS total
             FROM orders
             WHERE tenant_id = $1
               AND branch_id = (SELECT branch_id FROM cash_sessions WHERE cash_session_id = $2 AND tenant_id = $1)
               AND payment_status = 'UNPAID'
               AND fulfillment_status <> 'CANCELLED'`,
            [tenantId, cashSessionId]
        );

        // Un COUNT sin GROUP BY siempre devuelve una fila, aunque no haya órdenes.
        return row!;
    }
}