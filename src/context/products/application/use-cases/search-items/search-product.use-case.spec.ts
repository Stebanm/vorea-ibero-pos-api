import { EntityStatus } from '@/shared';
import { Paginated } from '@/interfaces';
import { ProductResponse } from '@/context/products/domain/interfaces/product.response';

import { SearchProductsUseCase } from './search-product.use-case';

/**
 * Pruebas del listado de productos con dobles de prueba: que los filtros y la
 * página lleguen al repositorio tal como entraron y que la respuesta salga con
 * los metadatos de paginación y el nombre de la categoría.
 */

const TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';

const buildProduct = (id: string): ProductResponse => ({
    id,
    sku: 'PRD-001',
    name: 'Hamburguesa',
    categoryId: 'categoria-1',
    description: undefined,
    imageUrl: undefined,
    price: '20000',
    cost: '14000',
    currency: 'COP',
    targetMargin: '30',
    status: EntityStatus.Active,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

const buildHarness = (page: Paginated<ProductResponse>) => {
    const search = jest.fn().mockResolvedValue(page);

    const useCase = new SearchProductsUseCase(
        { search } as never,
        { exists: jest.fn().mockResolvedValue(true) },
        { get: jest.fn().mockResolvedValue({ name: 'Platos fuertes' }) },
    );

    return { useCase, search };
};

describe('SearchProductsUseCase', () => {
    it('pasa los filtros y la página al repositorio sin tocarlos', async () => {
        const { useCase, search } = buildHarness({
            rows: [],
            pageNumber: 2,
            pageSize: 20,
            total: 0,
        });

        await useCase.execute(
            {
                tenantId: TENANT_ID,
                text: 'hamburguesa',
                productCategoryId: 'categoria-1',
                status: EntityStatus.Inactive,
            },
            { pageNumber: 2, pageSize: 20 },
        );

        expect(search).toHaveBeenCalledWith(
            {
                tenantId: TENANT_ID,
                text: 'hamburguesa',
                productCategoryId: 'categoria-1',
                status: EntityStatus.Inactive,
            },
            { pageNumber: 2, pageSize: 20 },
        );
    });

    // El total es del filtro completo, no de la página: el front lo necesita
    // para saber cuántas páginas hay.
    it('devuelve las filas con su categoría y los metadatos de paginación', async () => {
        const { useCase } = buildHarness({
            rows: [buildProduct('producto-1')],
            pageNumber: 1,
            pageSize: 20,
            total: 47,
        });

        const result = await useCase.execute(
            { tenantId: TENANT_ID },
            { pageNumber: 1, pageSize: 20 },
        );

        expect(result.rows).toHaveLength(1);
        expect(result.rows[0]).toMatchObject({ id: 'producto-1', categoryName: 'Platos fuertes' });
        expect(result).toMatchObject({ pageNumber: 1, pageSize: 20, total: 47 });
    });
});
