import { Money, TenantNotFoundException } from '@/shared';

import { CashSessionAggregate } from '../../../domain/cash-sessions.aggregate';
import { CashSessionStatus } from '../../../domain/interfaces/cash-session.enum';
import { CashSessionTotals } from '../../../domain/interfaces/cash-session.domain';
import {
    CashSessionNotFoundException,
    CashSessionNotOwnedException,
} from '../../../domain/exceptions/cash-session.exceptions';

import { GetCashSessionSummaryUseCase } from './get-cash-session-summary.use-case';


/**
 * Pruebas del resumen del turno con dobles de prueba.
 *
 * El cálculo en sí ya lo prueba cash-session-summary.value-object.spec.ts. Aquí se
 * prueba lo que agrega el caso de uso: quién puede pedirlo y qué datos responde.
 */

const TENANT_ID = '11111111-1111-4111-8111-111111111111';
const OWNER_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_USER_ID = '55555555-5555-4555-8555-555555555555';
const BRANCH_ID = '33333333-3333-4333-8333-333333333333';

/** El turno del recorrido de prueba: 21.000 en efectivo, una transferencia y una tarjeta débito. */
const TOTALS: CashSessionTotals = {
    payments: [
        { method: 'CASH', count: 2, total: '21000.00' },
        { method: 'TRANSFER', count: 1, total: '32000.00' },
        { method: 'DEBIT_CARD', count: 1, total: '6000.00' },
    ],
    pendingOrders: { count: 0, total: '0.00' },
};


/** Arma el caso de uso con una caja abierta de 100.000 que abrió OWNER_ID. */
const setup = () => {
    const session = CashSessionAggregate.open({
        tenantId: TENANT_ID,
        branchId: BRANCH_ID,
        openedBy: OWNER_ID,
        openingAmount: Money.of('100000'),
    });

    const doubles = {
        findById: jest.fn().mockResolvedValue(session),
        exists: jest.fn().mockResolvedValue(true),
        read: jest.fn().mockResolvedValue(TOTALS),
    };

    const useCase = new GetCashSessionSummaryUseCase(
        { findById: doubles.findById } as never,
        { exists: doubles.exists } as never,
        { read: doubles.read } as never,
    );

    const params = { tenantId: TENANT_ID, userId: OWNER_ID, cashSessionId: session.id.value };

    return { useCase, doubles, params, session };
};


describe('GetCashSessionSummaryUseCase', () => {
    it('le responde a quien abrió la caja con el cuadre del turno', async () => {
        const { useCase, doubles, params, session } = setup();

        const result = await useCase.execute(params);

        expect(doubles.read).toHaveBeenCalledWith(session.id.value, TENANT_ID);
        expect(result).toMatchObject({
            cashSessionId: session.id.value,
            status: CashSessionStatus.Open,
            openingAmount: '100000.00',
            sales: { count: 4, total: '59000.00' },
            cash: { salesAmount: '21000.00', expectedAmount: '121000.00' },
            pendingOrders: { count: 0, total: '0.00' },
        });
        expect(result.calculatedAt).toBeInstanceOf(Date);
    });


    it('no le muestra la caja a otro usuario y no lee sus pagos: 1508', async () => {
        const { useCase, doubles, params } = setup();

        await expect(useCase.execute({ ...params, userId: OTHER_USER_ID }))
            .rejects.toBeInstanceOf(CashSessionNotOwnedException);

        expect(doubles.read).not.toHaveBeenCalled();
    });


    it('responde 1501 si la caja no existe o es de otro negocio', async () => {
        const { useCase, doubles, params } = setup();
        doubles.findById.mockResolvedValue(null);

        await expect(useCase.execute(params)).rejects.toBeInstanceOf(CashSessionNotFoundException);
    });


    it('revisa el negocio antes que la caja', async () => {
        const { useCase, doubles, params } = setup();
        doubles.exists.mockResolvedValue(false);

        await expect(useCase.execute(params)).rejects.toBeInstanceOf(TenantNotFoundException);
        expect(doubles.findById).not.toHaveBeenCalled();
    });


    it('también responde con la caja cerrada', async () => {
        const { useCase, params, session } = setup();
        session.close({
            closedBy: OWNER_ID,
            countedAmount: Money.of('121000'),
            summary: session.summarize(TOTALS),
            notes: undefined,
        });

        const result = await useCase.execute(params);

        expect(result).toMatchObject({ status: CashSessionStatus.Closed, cash: { expectedAmount: '121000.00' } });
    });
});
