import { OrderAggregate } from '../../../domain/order.aggregate';
import { OrderPrimitives } from '../../../domain/interfaces/order.domain';
import { OrderFulfillmentStatus, OrderPaymentStatus } from '../../../domain/interfaces/order.enum';
import { OrderNotFoundException } from '../../../domain/exceptions/order.exceptions';
import { PaymentStatus } from '../../../domain/interfaces/payment.enum';

import { FindOrderUseCase } from './find-order.use-case';
import { PaymentMethod } from '@/shared';


/**
 * Pruebas de la consulta de una orden con dobles de prueba.
 *
 * El filtro por negocio lo hace el repositorio; aquí se revisa que le llegue el
 * negocio del token, que la orden salga con su propio pago y que una orden
 * que no aparece salga como no encontrada.
 */

const TENANT_ID = '11111111-1111-4111-8111-111111111111';
const ORDER_ID = '77777777-7777-4777-8777-777777777777';

const ORDER: OrderPrimitives = {
    orderId: ORDER_ID,
    tenantId: TENANT_ID,
    branchId: '33333333-3333-4333-8333-333333333333',
    cashSessionId: '44444444-4444-4444-8444-444444444444',
    orderNumber: 7,
    buzzerNumber: null,
    customerName: 'Camila',
    notes: null,
    fulfillmentStatus: OrderFulfillmentStatus.Pending,
    paymentStatus: OrderPaymentStatus.Paid,
    total: '36000.00',
    items: [
        {
            orderItemId: '88888888-8888-4888-8888-888888888888',
            productId: '55555555-5555-4555-8555-555555555555',
            productName: 'Hamburguesa',
            unitPrice: '18000.00',
            quantity: 2,
            lineTotal: '36000.00',
            notes: null,
        },
    ],
    payment: {
        paymentId: '99999999-9999-4999-8999-999999999999',
        status: PaymentStatus.Paid,
        method: PaymentMethod.Cash,
        amount: '36000.00',
        amountReceived: '40000.00',
        changeGiven: '4000.00',
        reference: null,
        cashSessionId: '44444444-4444-4444-8444-444444444444',
        paidBy: '22222222-2222-4222-8222-222222222222',
        paidAt: new Date('2026-10-20T15:00:00Z'),
    },
    createdBy: '22222222-2222-4222-8222-222222222222',
    createdAt: new Date('2026-10-20T15:00:00Z'),
    readyBy: null,
    readyAt: null,
    deliveredBy: null,
    deliveredAt: null,
    cancelledBy: null,
    cancelledAt: null,
    cancelReason: null,
    updatedAt: new Date('2026-10-20T15:00:00Z'),
};


const setup = (order: OrderPrimitives | null) => {
    const findById = jest.fn().mockResolvedValue(order ? OrderAggregate.fromPrimitives(order) : null);
    const useCase = new FindOrderUseCase({ findById } as never);

    return { useCase, findById };
};


describe('FindOrderUseCase', () => {
    it('busca la orden dentro del negocio y la devuelve pagada con su pago', async () => {
        const { useCase, findById } = setup(ORDER);

        const result = await useCase.execute({ orderId: ORDER_ID, tenantId: TENANT_ID });

        expect(findById).toHaveBeenCalledWith(ORDER_ID, TENANT_ID);
        expect(result).toEqual(ORDER);
    });


    it('una orden por cobrar sale sin pago', async () => {
        const { useCase } = setup({ ...ORDER, fulfillmentStatus: OrderFulfillmentStatus.Pending, payment: null });

        const result = await useCase.execute({ orderId: ORDER_ID, tenantId: TENANT_ID });

        expect(result).toMatchObject({ payment: null });
    });


    it('responde que no existe cuando el repositorio no la encuentra', async () => {
        const { useCase } = setup(null);

        await expect(useCase.execute({ orderId: ORDER_ID, tenantId: TENANT_ID }))
            .rejects.toBeInstanceOf(OrderNotFoundException);
    });
});
