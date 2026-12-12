import { BranchNotFoundException } from '@/shared';
import { Paginated } from '@/interfaces';

import { OrderPrimitives } from '../../../domain/interfaces/order.domain';
import { OrderFulfillmentStatus } from '../../../domain/interfaces/order.enum';

import { ListOrdersUseCase } from './list-orders.use-case';


/**
 * Pruebas del listado de órdenes con dobles de prueba.
 *
 * El caso de uso solo revisa la sucursal del filtro; los filtros y la página
 * tienen que llegar al repositorio tal como entraron.
 */

const TENANT_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '33333333-3333-4333-8333-333333333333';

const PAGE: Paginated<OrderPrimitives> = {
    rows: [],
    pageNumber: 1,
    pageSize: 20,
    total: 0,
};


const setup = (branchExists = true, page: Paginated<OrderPrimitives> = PAGE) => {
    const list = jest.fn().mockResolvedValue(page);
    const existsInTenant = jest.fn().mockResolvedValue(branchExists);
    const useCase = new ListOrdersUseCase({ list } as never, { existsInTenant } as never);

    return { useCase, list, existsInTenant };
};


describe('ListOrdersUseCase', () => {
    it('sin sucursal lista todo el negocio sin consultar sucursales', async () => {
        const { useCase, list, existsInTenant } = setup();
        const filters = { tenantId: TENANT_ID, pageNumber: 1, pageSize: 20 };

        const result = await useCase.execute(filters);

        expect(existsInTenant).not.toHaveBeenCalled();
        expect(list).toHaveBeenCalledWith(filters);
        expect(result).toEqual(PAGE);
    });


    it('con una sucursal del negocio pasa los filtros al repositorio sin tocarlos', async () => {
        const { useCase, list, existsInTenant } = setup();
        const filters = {
            tenantId: TENANT_ID,
            branchId: BRANCH_ID,
            fulfillmentStatus: OrderFulfillmentStatus.Pending,
            pageNumber: 2,
            pageSize: 10,
        };

        await useCase.execute(filters);

        expect(existsInTenant).toHaveBeenCalledWith(BRANCH_ID, TENANT_ID);
        expect(list).toHaveBeenCalledWith(filters);
    });


    it('rechaza una sucursal de otro negocio sin listar', async () => {
        const { useCase, list } = setup(false);

        await expect(useCase.execute({ tenantId: TENANT_ID, branchId: BRANCH_ID, pageNumber: 1, pageSize: 20 }))
            .rejects.toBeInstanceOf(BranchNotFoundException);

        expect(list).not.toHaveBeenCalled();
    });
});
