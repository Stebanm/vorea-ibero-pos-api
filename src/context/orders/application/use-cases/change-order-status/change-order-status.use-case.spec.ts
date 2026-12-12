import { OrderAggregate } from '../../../domain/order.aggregate';
import { OrderPrimitives } from '../../../domain/interfaces/order.domain';
import { OrderFulfillmentStatus, OrderPaymentStatus } from '../../../domain/interfaces/order.enum';
import { OrderPaymentPrimitives } from '../../../domain/interfaces/order-payment.interfaces';
import { PaymentStatus } from '../../../domain/interfaces/payment.enum';
import {
    InvalidCancelReasonException,
    InvalidOrderTransitionException,
    OrderNotFoundException,
    OrderStatusChangedException,
    PaidOrderCannotBeCancelledException,
} from '../../../domain/exceptions/order.exceptions';
import { ChangeOrderStatusApplicationParams } from '../../interfaces/order.params';

import { ChangeOrderStatusUseCase } from './change-order-status.use-case';
import { PaymentMethod } from '@/shared';


/**
 * Pruebas del cambio de estado de una orden con dobles de prueba.
 *
 * Las reglas de qué estado lleva a cuál las pone el agregado, incluida la de que
 * una orden pagada no se cancela; aquí se revisa que el caso de uso llame al paso
 * correcto, que guarde quién hizo el cambio y que al repositorio le llegue el
 * estado anterior, que es con lo que el real detecta si otro cajero cambió la
 * orden al mismo tiempo.
 */

const TENANT_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '22222222-2222-4222-8222-222222222222';
const ORDER_ID = '77777777-7777-4777-8777-777777777777';

const PAYMENT: OrderPaymentPrimitives = {
    paymentId: '99999999-9999-4999-8999-999999999999',
    status: PaymentStatus.Paid,
    method: PaymentMethod.DebitCard,
    amount: '18000.00',
    amountReceived: null,
    changeGiven: null,
    reference: null,
    cashSessionId: '44444444-4444-4444-8444-444444444444',
    paidBy: USER_ID,
    paidAt: new Date('2026-10-20T15:00:00Z'),
};

const PENDING_ORDER: OrderPrimitives = {
    orderId: ORDER_ID,
    tenantId: TENANT_ID,
    branchId: '33333333-3333-4333-8333-333333333333',
    cashSessionId: '44444444-4444-4444-8444-444444444444',
    orderNumber: 7,
    buzzerNumber: 12,
    customerName: 'Camila',
    notes: null,
    fulfillmentStatus: OrderFulfillmentStatus.Pending,
    paymentStatus: OrderPaymentStatus.Paid,
    total: '18000.00',
    items: [
        {
            orderItemId: '88888888-8888-4888-8888-888888888888',
            productId: '55555555-5555-4555-8555-555555555555',
            productName: 'Hamburguesa',
            unitPrice: '18000.00',
            quantity: 1,
            lineTotal: '18000.00',
            notes: null,
        },
    ],
    payment: PAYMENT,
    createdBy: USER_ID,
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


/**
 * Arma el caso de uso sobre una orden en el estado indicado. Por defecto está pagada;
 * con unpaid queda sin pago, como una orden de pago anticipado que aún no se cobra.
 */
const setup = (fulfillmentStatus: OrderFulfillmentStatus = OrderFulfillmentStatus.Pending, unpaid = false) => {
    const payment = unpaid ? null : PAYMENT;

    const doubles = {
        findById: jest.fn().mockResolvedValue(
            OrderAggregate.fromPrimitives({
                ...PENDING_ORDER,
                fulfillmentStatus,
                payment,
                paymentStatus: unpaid ? OrderPaymentStatus.Unpaid : OrderPaymentStatus.Paid,
            })
        ),
        changeStatus: jest.fn().mockResolvedValue(true),
    };

    const useCase = new ChangeOrderStatusUseCase(
        { findById: doubles.findById, changeStatus: doubles.changeStatus } as never,
    );

    /** La orden que recibió el repositorio y el estado anterior con el que pidió guardarla. */
    const saved = () => {
        const [order, previousStatus] = doubles.changeStatus.mock.calls[0]! as [OrderAggregate, OrderFulfillmentStatus];

        return { order: order.toPrimitives(), previousStatus };
    };

    return { useCase, doubles, saved };
};


/** Los parámetros que manda el controlador, con el estado y el motivo de cada prueba. */
const paramsFor = (status: OrderFulfillmentStatus, reason?: string): ChangeOrderStatusApplicationParams => ({
    tenantId: TENANT_ID,
    userId: USER_ID,
    orderId: ORDER_ID,
    status,
    ...(reason !== undefined ? { reason } : {}),
});


describe('ChangeOrderStatusUseCase', () => {
    it('busca la orden dentro del negocio del token', async () => {
        const { useCase, doubles } = setup();

        await useCase.execute(paramsFor(OrderFulfillmentStatus.Ready));

        expect(doubles.findById).toHaveBeenCalledWith(ORDER_ID, TENANT_ID);
    });


    it('marca como lista una orden pendiente y guarda quién lo hizo', async () => {
        const { useCase, saved } = setup();

        await useCase.execute(paramsFor(OrderFulfillmentStatus.Ready));

        const { order, previousStatus } = saved();
        expect(previousStatus).toBe(OrderFulfillmentStatus.Pending);
        expect(order).toMatchObject({ fulfillmentStatus: OrderFulfillmentStatus.Ready, readyBy: USER_ID });
        expect(order.readyAt).toBeInstanceOf(Date);
    });


    it('entrega una orden lista', async () => {
        const { useCase, saved } = setup(OrderFulfillmentStatus.Ready);

        await useCase.execute(paramsFor(OrderFulfillmentStatus.Delivered));

        const { order, previousStatus } = saved();
        expect(previousStatus).toBe(OrderFulfillmentStatus.Ready);
        expect(order).toMatchObject({ fulfillmentStatus: OrderFulfillmentStatus.Delivered, deliveredBy: USER_ID });
        expect(order.deliveredAt).toBeInstanceOf(Date);
    });


    it('entrega directo una orden pendiente, sin pasar por lista', async () => {
        const { useCase, saved } = setup(OrderFulfillmentStatus.Pending);

        await useCase.execute(paramsFor(OrderFulfillmentStatus.Delivered));

        const { order, previousStatus } = saved();
        expect(previousStatus).toBe(OrderFulfillmentStatus.Pending);
        expect(order).toMatchObject({
            fulfillmentStatus: OrderFulfillmentStatus.Delivered,
            readyBy: null,
            readyAt: null,
            deliveredBy: USER_ID,
        });
    });


    it('cancela una orden sin pagar y guarda el motivo sin espacios sobrantes', async () => {
        const { useCase, saved } = setup(OrderFulfillmentStatus.Pending, true);

        await useCase.execute(paramsFor(OrderFulfillmentStatus.Cancelled, '  El cliente se fue  '));

        const { order, previousStatus } = saved();
        expect(previousStatus).toBe(OrderFulfillmentStatus.Pending);
        expect(order).toMatchObject({
            fulfillmentStatus: OrderFulfillmentStatus.Cancelled,
            cancelledBy: USER_ID,
            cancelReason: 'El cliente se fue',
        });
        expect(order.cancelledAt).toBeInstanceOf(Date);
    });


    it.each([
        ['pendiente', OrderFulfillmentStatus.Pending],
        ['lista', OrderFulfillmentStatus.Ready],
    ])('no cancela una orden %s, porque ya está pagada: 1526', async (_, status) => {
        const { useCase, doubles } = setup(status);

        await expect(useCase.execute(paramsFor(OrderFulfillmentStatus.Cancelled, 'El cliente se fue')))
            .rejects.toBeInstanceOf(PaidOrderCannotBeCancelledException);
        expect(doubles.changeStatus).not.toHaveBeenCalled();
    });


    it.each([
        ['sin motivo', undefined],
        ['con un motivo en blanco', '   '],
    ])('no cancela %s: 1528', async (_, reason) => {
        const { useCase, doubles } = setup(OrderFulfillmentStatus.Pending, true);

        await expect(useCase.execute(paramsFor(OrderFulfillmentStatus.Cancelled, reason)))
            .rejects.toBeInstanceOf(InvalidCancelReasonException);
        expect(doubles.changeStatus).not.toHaveBeenCalled();
    });


    it.each([
        ['entregar una orden cancelada', OrderFulfillmentStatus.Cancelled, OrderFulfillmentStatus.Delivered],
        ['entregar otra vez una orden entregada', OrderFulfillmentStatus.Delivered, OrderFulfillmentStatus.Delivered],
        ['marcar lista una orden entregada', OrderFulfillmentStatus.Delivered, OrderFulfillmentStatus.Ready],
        ['marcar lista una orden cancelada', OrderFulfillmentStatus.Cancelled, OrderFulfillmentStatus.Ready],
        ['poner pendiente una orden que ya está pendiente', OrderFulfillmentStatus.Pending, OrderFulfillmentStatus.Pending],
        ['devolver una orden a pendiente', OrderFulfillmentStatus.Ready, OrderFulfillmentStatus.Pending],
    ])('no deja %s: 1524', async (_, from, to) => {
        const { useCase, doubles } = setup(from);

        await expect(useCase.execute(paramsFor(to, 'Motivo')))
            .rejects.toBeInstanceOf(InvalidOrderTransitionException);
        expect(doubles.changeStatus).not.toHaveBeenCalled();
    });


    it.each([
        ['marcar lista', OrderFulfillmentStatus.Ready],
        ['entregar', OrderFulfillmentStatus.Delivered],
    ])('no deja %s una orden de pago anticipado sin pagar: 1524', async (_, to) => {
        const { useCase, doubles } = setup(OrderFulfillmentStatus.Pending, true);

        await expect(useCase.execute(paramsFor(to, 'Motivo')))
            .rejects.toBeInstanceOf(InvalidOrderTransitionException);
        expect(doubles.changeStatus).not.toHaveBeenCalled();
    });


    it('responde que no existe cuando el repositorio no la encuentra', async () => {
        const { useCase, doubles } = setup();
        doubles.findById.mockResolvedValue(null);

        await expect(useCase.execute(paramsFor(OrderFulfillmentStatus.Ready)))
            .rejects.toBeInstanceOf(OrderNotFoundException);
        expect(doubles.changeStatus).not.toHaveBeenCalled();
    });


    it('avisa cuando otro cajero cambió la orden antes de guardarla', async () => {
        const { useCase, doubles } = setup();
        doubles.changeStatus.mockResolvedValue(false);

        await expect(useCase.execute(paramsFor(OrderFulfillmentStatus.Ready)))
            .rejects.toBeInstanceOf(OrderStatusChangedException);
    });
});
