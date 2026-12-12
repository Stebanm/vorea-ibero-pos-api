import { Money } from '@/shared';

import { CashSessionTotals } from '../interfaces/cash-session.domain';
import { CashSessionSummary } from './cash-session-summary.value-object';


/** Un turno sin pagos ni órdenes pendientes. */
const NO_MOVEMENTS: CashSessionTotals = {
    payments: [],
    pendingOrders: { count: 0, total: '0.00' },
};

/** El turno del recorrido de prueba: 4 ventas por 59.000, de las que 21.000 fueron en efectivo. */
const SHIFT: CashSessionTotals = {
    payments: [
        { method: 'CASH', count: 2, total: '21000.00' },
        { method: 'TRANSFER', count: 1, total: '32000.00' },
        { method: 'DEBIT_CARD', count: 1, total: '6000.00' },
    ],
    pendingOrders: { count: 0, total: '0.00' },
};


describe('CashSessionSummary', () => {
    it('sin ventas espera solo la base y trae los cuatro medios en cero', () => {
        const summary = CashSessionSummary.from(Money.of('100000'), NO_MOVEMENTS).toPrimitives();

        expect(summary).toEqual({
            openingAmount: '100000.00',
            sales: {
                count: 0,
                total: '0.00',
                byMethod: {
                    CASH: { count: 0, total: '0.00' },
                    DEBIT_CARD: { count: 0, total: '0.00' },
                    CREDIT_CARD: { count: 0, total: '0.00' },
                    TRANSFER: { count: 0, total: '0.00' },
                },
            },
            cash: { salesAmount: '0.00', expectedAmount: '100000.00' },
            pendingOrders: { count: 0, total: '0.00' },
        });
    });


    it('suma todas las ventas, pero al esperado solo le suma el efectivo', () => {
        const summary = CashSessionSummary.from(Money.of('100000'), SHIFT).toPrimitives();

        expect(summary.sales).toMatchObject({ count: 4, total: '59000.00' });
        expect(summary.sales.byMethod.DEBIT_CARD).toEqual({ count: 1, total: '6000.00' });
        // Crédito no tuvo ventas, pero su clave igual aparece, en cero.
        expect(summary.sales.byMethod.CREDIT_CARD).toEqual({ count: 0, total: '0.00' });
        expect(summary.cash).toEqual({ salesAmount: '21000.00', expectedAmount: '121000.00' });
    });


    it('no pierde centavos al sumar', () => {
        const summary = CashSessionSummary.from(Money.of('100000.50'), {
            ...NO_MOVEMENTS,
            payments: [{ method: 'CASH', count: 1, total: '16000.25' }],
        });

        expect(summary.expectedAmount.getAmount()).toBe('116000.75');
    });


    it('pasa las órdenes por cobrar tal como llegan', () => {
        const summary = CashSessionSummary.from(Money.of('100000'), {
            ...SHIFT,
            pendingOrders: { count: 2, total: '30000.00' },
        });

        expect(summary.pendingOrdersCount).toBe(2);
        expect(summary.toPrimitives().pendingOrders).toEqual({ count: 2, total: '30000.00' });
        // Las órdenes por cobrar no son ventas, así que no cambian el esperado.
        expect(summary.expectedAmount.getAmount()).toBe('121000.00');
    });


    it('ignora un medio de pago que no conoce', () => {
        const summary = CashSessionSummary.from(Money.of('100000'), {
            ...NO_MOVEMENTS,
            payments: [{ method: 'BITCOIN', count: 1, total: '5000.00' }],
        }).toPrimitives();

        expect(summary.sales).toMatchObject({ count: 0, total: '0.00' });
    });
});
