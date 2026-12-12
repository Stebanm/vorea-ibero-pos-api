import { EntityStatus } from '@/shared';

import { ProductEntity } from '../models/product.entity';
import { ProductMapper } from './products-mapper';


const buildRow = (): ProductEntity => Object.assign(new ProductEntity(), {
    id: 'producto-1',
    tenantId: 'negocio-1',
    productCategoryId: 'categoria-1',
    name: 'Hamburguesa',
    description: null,
    basePrice: '20000.00',
    cost: '14000.00',
    profitMargin: '30.00',
    status: EntityStatus.Active,
    imageUrl: null,
    sku: 'PRD-001',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('ProductMapper.toResponse', () => {
    it('devuelve el producto con los nombres de la respuesta', () => {
        const response = ProductMapper.toResponse(buildRow());

        expect(response).toEqual({
            id: 'producto-1',
            sku: 'PRD-001',
            name: 'Hamburguesa',
            categoryId: 'categoria-1',
            description: undefined,
            imageUrl: undefined,
            price: '20000.00',
            cost: '14000.00',
            currency: 'COP',
            targetMargin: '30.00',
            status: EntityStatus.Active,
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        });
    });
});
