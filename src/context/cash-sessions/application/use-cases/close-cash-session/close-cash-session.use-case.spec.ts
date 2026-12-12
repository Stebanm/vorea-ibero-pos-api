import { Money } from '@/shared';

import { CashSessionAggregate } from '../../../domain/cash-sessions.aggregate';
import { CashSessionStatus } from '../../../domain/interfaces/cash-session.enum';
import { CashSessionTotals } from '../../../domain/interfaces/cash-session.domain';
import {
    CashSessionAlreadyClosedException,
    CashSessionExpectedAmountChangedException,
    CashSessionHasUnpaidOrdersException,
    CashSessionNotOwnedException,
} from '../../../domain/exceptions/cash-session.exceptions';

import { CloseCashSessionUseCase } from './close-cash-session.use-case';


/**
 * Pruebas del cierre de caja con dobles de prueba.
 *
 * El efectivo esperado es el monto inicial más lo que entró en efectivo a la caja.
 * Solo cierra quien abrió la caja, y el cierre se rechaza si quedan órdenes por cobrar
 * o si el esperado que vio la cajera ya no es el actual.
 * Por defecto la cajera vio 138.000 en el resumen, que es el esperado correcto.
 */

const TENANT_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_USER_ID = '55555555-5555-4555-8555-555555555555';
const BRANCH_ID = '33333333-3333-4333-8333-333333333333';

/** Por defecto entraron 38.000 en efectivo y no hay órdenes pendientes, así que el esperado es 138.000. */
const TOTALS: CashSessionTotals = {
    payments: [{ method: 'CASH', count: 2, total: '38000.00' }],
    pendingOrders: { count: 0, total: '0.00' },
};

const WITH_PENDING_ORDERS: CashSessionTotals = { ...TOTALS, pendingOrders: { count: 2, total: '30000.00' } };


/** Arma el caso de uso con una caja abierta de 100.000 que abrió USER_ID. */
const setup = (session: CashSessionAggregate = openSession()) => {
    const doubles = {
        findById: jest.fn().mockResolvedValue(session),
        close: jest.fn().mockResolvedValue(true),
        // Devuelve la caja como quedó en memoria, con los nombres que pondría el join con usuarios.
        findDetailById: jest.fn(async () => ({
            ...session.toPrimitives(),
            openedByName: 'Laura Gómez',
            closedByName: 'Laura Gómez',
        })),
        exists: jest.fn().mockResolvedValue(true),
        read: jest.fn().mockResolvedValue(TOTALS),
    };

    const useCase = new CloseCashSessionUseCase(
        { findById: doubles.findById, close: doubles.close, findDetailById: doubles.findDetailById } as never,
        { exists: doubles.exists } as never,
        { read: doubles.read } as never,
    );

    const params = {
        tenantId: TENANT_ID,
        userId: USER_ID,
        cashSessionId: session.id.value,
        countedAmount: '137000',
        expectedAmount: '138000.00',
    };

    return { useCase, doubles, params, session };
};

const openSession = () => CashSessionAggregate.open({
    tenantId: TENANT_ID,
    branchId: BRANCH_ID,
    openedBy: USER_ID,
    openingAmount: Money.of('100000'),
});


describe('CloseCashSessionUseCase', () => {
    it('espera el monto inicial más el efectivo cobrado y guarda el faltante', async () => {
        const { useCase, doubles, params, session } = setup();

        await useCase.execute(params);

        expect(doubles.read).toHaveBeenCalledWith(session.id.value, TENANT_ID);
        expect(doubles.close).toHaveBeenCalledWith(session);
        expect(session.toPrimitives()).toMatchObject({
            status: CashSessionStatus.Closed,
            expectedAmount: '138000.00',
            countedAmount: '137000.00',
            difference: '-1000.00',
        });
    });


    it('responde el registro del cierre con los nombres y las ventas del turno', async () => {
        const { useCase, params } = setup();

        const result = await useCase.execute(params);

        expect(result).toMatchObject({
            status: CashSessionStatus.Closed,
            expectedAmount: '138000.00',
            countedAmount: '137000.00',
            difference: '-1000.00',
            closedBy: USER_ID,
            closedByName: 'Laura Gómez',
            sales: { count: 2, total: '38000.00', byMethod: { CASH: { count: 2, total: '38000.00' } } },
        });
    });


    it('no le suma al esperado lo que se cobró por transferencia o tarjeta', async () => {
        const { useCase, doubles, params, session } = setup();
        doubles.read.mockResolvedValue({
            ...TOTALS,
            payments: [
                ...TOTALS.payments,
                { method: 'TRANSFER', count: 1, total: '32000.00' },
                { method: 'DEBIT_CARD', count: 1, total: '6000.00' },
            ],
        });

        await useCase.execute(params);

        expect(session.toPrimitives().expectedAmount).toBe('138000.00');
    });


    it('no deja cerrar la caja de otra persona y no lee sus pagos: 1508', async () => {
        const { useCase, doubles, params } = setup();

        await expect(useCase.execute({ ...params, userId: OTHER_USER_ID }))
            .rejects.toBeInstanceOf(CashSessionNotOwnedException);

        expect(doubles.read).not.toHaveBeenCalled();
        expect(doubles.close).not.toHaveBeenCalled();
    });


    it('responde que ya está cerrada sin leer los pagos: 1502', async () => {
        const session = openSession();
        // La caja se cierra antes de la prueba con un turno sin movimientos.
        session.close({
            closedBy: USER_ID,
            countedAmount: Money.of('100000'),
            summary: session.summarize({ payments: [], pendingOrders: { count: 0, total: '0.00' } }),
            notes: undefined,
        });
        const { useCase, doubles, params } = setup(session);

        await expect(useCase.execute(params)).rejects.toBeInstanceOf(CashSessionAlreadyClosedException);

        expect(doubles.read).not.toHaveBeenCalled();
        expect(doubles.close).not.toHaveBeenCalled();
    });


    it('avisa si otro cierre ganó primero: 1502', async () => {
        const { useCase, doubles, params } = setup();
        doubles.close.mockResolvedValue(false);

        await expect(useCase.execute(params)).rejects.toBeInstanceOf(CashSessionAlreadyClosedException);
        expect(doubles.findDetailById).not.toHaveBeenCalled();
    });


    it('no cierra la caja si quedan órdenes por cobrar: 1530', async () => {
        const { useCase, doubles, params } = setup();
        doubles.read.mockResolvedValue(WITH_PENDING_ORDERS);

        await expect(useCase.execute(params)).rejects.toBeInstanceOf(CashSessionHasUnpaidOrdersException);

        expect(doubles.close).not.toHaveBeenCalled();
    });


    it('no cierra si el esperado que vio la cajera ya no es el actual: 1504', async () => {
        const { useCase, doubles, params, session } = setup();

        // La cajera vio 121.000 en el resumen, pero después entró más efectivo y ahora son 138.000.
        await expect(useCase.execute({ ...params, expectedAmount: '121000' }))
            .rejects.toBeInstanceOf(CashSessionExpectedAmountChangedException);

        expect(doubles.close).not.toHaveBeenCalled();
        expect(session.toPrimitives().status).toBe(CashSessionStatus.Open);
    });


    it('cierra si el esperado coincide, aunque llegue sin decimales', async () => {
        const { useCase, doubles, params } = setup();

        await useCase.execute({ ...params, expectedAmount: '138000' });

        expect(doubles.close).toHaveBeenCalledTimes(1);
    });


    it('las órdenes por cobrar se revisan antes que el esperado', async () => {
        const { useCase, doubles, params } = setup();
        doubles.read.mockResolvedValue(WITH_PENDING_ORDERS);

        await expect(useCase.execute({ ...params, expectedAmount: '1' }))
            .rejects.toBeInstanceOf(CashSessionHasUnpaidOrdersException);
    });
});
