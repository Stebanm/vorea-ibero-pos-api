import { BranchNotFoundException } from '@/shared';

import { CashSessionStatus } from '../../../domain/interfaces/cash-session.enum';
import {
    CashSessionAlreadyOpenException,
    CashSessionBranchNotAllowedException,
    CashSessionUserWithoutBranchException,
} from '../../../domain/exceptions/cash-session.exceptions';

import { OpenCashSessionUseCase } from './open-cash-session.use-case';


/**
 * Pruebas de la apertura de caja con dobles de prueba.
 *
 * Solo abre caja quien pertenece a la sucursal, y la sucursal no puede pasar
 * del límite de cajas abiertas.
 */

const TENANT_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '22222222-2222-4222-8222-222222222222';
const CENTRO = '33333333-3333-4333-8333-333333333333';
const LAURELES = '44444444-4444-4444-8444-444444444444';


/** Arma el caso de uso para una cajera de Centro que abre en Centro, sin otras cajas abiertas. */
const setup = () => {
    const doubles = {
        save: jest.fn().mockResolvedValue(undefined),
        countOpenByBranch: jest.fn().mockResolvedValue(0),
        exists: jest.fn().mockResolvedValue(true),
        existsInTenant: jest.fn().mockResolvedValue(true),
    };

    const useCase = new OpenCashSessionUseCase(
        { save: doubles.save, countOpenByBranch: doubles.countOpenByBranch } as never,
        { exists: doubles.exists } as never,
        { existsInTenant: doubles.existsInTenant } as never,
    );

    // Cada prueba cambia solo el dato que le interesa sobre esta base.
    const params = {
        tenantId: TENANT_ID,
        userId: USER_ID,
        branchId: CENTRO,
        userBranchId: CENTRO as string | null,
        openingAmount: '100000',
    };

    return { useCase, doubles, params };
};


describe('OpenCashSessionUseCase', () => {
    it('abre la caja cuando el usuario pertenece a la sucursal', async () => {
        const { useCase, doubles, params } = setup();

        const result = await useCase.execute(params);

        expect(doubles.save).toHaveBeenCalledTimes(1);
        expect(result).toMatchObject({
            status: CashSessionStatus.Open,
            branchId: CENTRO,
            openedBy: USER_ID,
            openingAmount: '100000.00',
        });
    });


    it('no deja abrir en otra sucursal: 1509', async () => {
        const { useCase, doubles, params } = setup();

        await expect(useCase.execute({ ...params, branchId: LAURELES }))
            .rejects.toBeInstanceOf(CashSessionBranchNotAllowedException);

        // Se rechaza antes de tocar la base, así que nunca se cuenta ni se guarda nada.
        expect(doubles.countOpenByBranch).not.toHaveBeenCalled();
        expect(doubles.save).not.toHaveBeenCalled();
    });


    it('no deja abrir a un usuario sin sucursal, como ADMIN u OWNER: 1510', async () => {
        const { useCase, doubles, params } = setup();

        await expect(useCase.execute({ ...params, userBranchId: null }))
            .rejects.toBeInstanceOf(CashSessionUserWithoutBranchException);

        expect(doubles.save).not.toHaveBeenCalled();
    });


    it('no abre una segunda caja en la sucursal: 1500', async () => {
        const { useCase, doubles, params } = setup();
        doubles.countOpenByBranch.mockResolvedValue(1);

        await expect(useCase.execute(params)).rejects.toBeInstanceOf(CashSessionAlreadyOpenException);
        expect(doubles.save).not.toHaveBeenCalled();
    });


    it('responde por la sucursal antes que por el límite', async () => {
        const { useCase, doubles, params } = setup();
        // Laureles ya tiene caja abierta, pero el motivo que importa es que no es la sucursal del usuario.
        doubles.countOpenByBranch.mockResolvedValue(1);

        await expect(useCase.execute({ ...params, branchId: LAURELES }))
            .rejects.toBeInstanceOf(CashSessionBranchNotAllowedException);
    });


    it('acepta el UUID de la sucursal en mayúsculas', async () => {
        const { useCase, doubles, params } = setup();

        await useCase.execute({ ...params, branchId: CENTRO.toUpperCase() });

        // No responde 1509 por una diferencia de mayúsculas, y la caja se guarda.
        expect(doubles.save).toHaveBeenCalledTimes(1);
        // El límite se cuenta con la sucursal del token.
        expect(doubles.countOpenByBranch).toHaveBeenCalledWith(CENTRO, TENANT_ID);
    });


    it('responde 404 si la sucursal no existe, antes de revisar al usuario', async () => {
        const { useCase, doubles, params } = setup();
        doubles.existsInTenant.mockResolvedValue(false);

        await expect(useCase.execute({ ...params, userBranchId: null }))
            .rejects.toBeInstanceOf(BranchNotFoundException);
    });
});
