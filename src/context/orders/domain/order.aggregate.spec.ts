import { Money, PaymentMethod } from '@/shared';

import { OrderAggregate } from './order.aggregate';
import { OrderItem } from './order-item.entity';
import { OrderFulfillmentStatus, OrderPaymentStatus } from './interfaces/order.enum';
import { OrderItemQuantity } from './value-objects/order-item-quantity.value-object';
import { CancelReason } from './value-objects/cancel-reason.value-object';
import { PaymentDetails } from './value-objects/payment-details.value-object';
import { PaymentReference } from './value-objects/payment-reference.value-object';
import { InsufficientCashReceivedException, OrderAlreadyPaidException } from './exceptions/payment.exceptions';
import {
    CancelledOrderCannotBePaidException,
    InvalidOrderTransitionException,
    PaidOrderCannotBeCancelledException,
} from './exceptions/order.exceptions';


/**
 * Reglas del agregado Orden con su pago.
 *
 * La regla central es que una orden solo llega a pendiente pagando: nace por cobrar,
 * el pago la pasa a pendiente y una orden pagada ya no se cancela.
 */

const USER_ID = '22222222-2222-4222-8222-222222222222';
const CASH_SESSION_ID = '44444444-4444-4444-8444-444444444444';

/** Una orden de 2 × 15000 = 30000, ya numerada para poder leerla. */
const placeOrder = (): OrderAggregate => {
    const order = OrderAggregate.place({
        tenantId: '11111111-1111-4111-8111-111111111111',
        branchId: '33333333-3333-4333-8333-333333333333',
        createdBy: USER_ID,
        buzzerNumber: undefined,
        customerName: undefined,
        notes: undefined,
        items: [
            OrderItem.create({
                productId: '55555555-5555-4555-8555-555555555555',
                productName: 'Crepe de pollo',
                unitPrice: Money.of('15000'),
                quantity: OrderItemQuantity.of(2),
                notes: undefined,
            }),
        ],
    });

    order.assignNumber(1);

    return order;
};

const cash = (received: string): PaymentDetails =>
    PaymentDetails.of({ method: PaymentMethod.Cash, amountReceived: Money.of(received), reference: undefined });

const card = (): PaymentDetails =>
    PaymentDetails.of({ method: PaymentMethod.CreditCard, amountReceived: undefined, reference: PaymentReference.fromText('A1B2') });


describe('OrderAggregate', () => {
    it('nace pendiente y sin pago', () => {
        const order = placeOrder();

        expect(order.getFulfillmentStatus()).toBe(OrderFulfillmentStatus.Pending);
        expect(order.isPaid()).toBe(false);
        expect(order.toPrimitives().payment).toBeNull();
    });


    it('al pagar en efectivo queda pendiente y calcula las vueltas', () => {
        const order = placeOrder();

        order.pay({ details: cash('50000'), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID });

        expect(order.getFulfillmentStatus()).toBe(OrderFulfillmentStatus.Pending);
        expect(order.isPaid()).toBe(true);
        expect(order.toPrimitives().payment).toMatchObject({
            method: PaymentMethod.Cash,
            amount: '30000.00',
            amountReceived: '50000.00',
            changeGiven: '20000.00',
            paidBy: USER_ID,
        });
    });


    it('el monto del pago es siempre el total de la orden', () => {
        const order = placeOrder();

        order.pay({ details: card(), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID });

        expect(order.toPrimitives().payment).toMatchObject({ amount: '30000.00', changeGiven: null, reference: 'A1B2' });
    });


    it('si el efectivo no alcanza sigue por cobrar y sin pago', () => {
        const order = placeOrder();

        expect(() => order.pay({ details: cash('10000'), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID }))
            .toThrow(InsufficientCashReceivedException);

        expect(order.getFulfillmentStatus()).toBe(OrderFulfillmentStatus.Pending);
        expect(order.isPaid()).toBe(false);
    });


    it('no se paga dos veces', () => {
        const order = placeOrder();
        order.pay({ details: cash('30000'), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID });

        expect(() => order.pay({ details: cash('30000'), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID }))
            .toThrow(OrderAlreadyPaidException);
    });


    it('una orden por cobrar no se puede marcar lista', () => {
        expect(() => placeOrder().markReady(USER_ID)).toThrow(InvalidOrderTransitionException);
    });


    it('una orden pagada sigue el camino de cocina hasta entregarse', () => {
        const order = placeOrder();

        order.pay({ details: card(), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID });
        order.markReady(USER_ID);
        order.deliver(USER_ID);

        expect(order.getFulfillmentStatus()).toBe(OrderFulfillmentStatus.Delivered);
    });


    it('una orden pagada se entrega directo desde pendiente, sin pasar por lista', () => {
        const order = placeOrder();
        order.pay({ details: cash('30000'), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID });

        order.deliver(USER_ID);

        expect(order.toPrimitives()).toMatchObject({
            fulfillmentStatus: OrderFulfillmentStatus.Delivered,
            readyBy: null,
            readyAt: null,
            deliveredBy: USER_ID,
        });
    });


    it('una orden sin pagar no se entrega', () => {
        const order = placeOrder();

        expect(() => order.deliver(USER_ID)).toThrow(InvalidOrderTransitionException);
        expect(order.getFulfillmentStatus()).toBe(OrderFulfillmentStatus.Pending);
    });


    it('una orden por cobrar se puede cancelar', () => {
        const order = placeOrder();

        order.cancel({ cancelledBy: USER_ID, reason: CancelReason.fromText('El cliente se fue') });

        expect(order.getFulfillmentStatus()).toBe(OrderFulfillmentStatus.Cancelled);
    });


    it('una orden pagada no se cancela', () => {
        const order = placeOrder();
        order.pay({ details: cash('30000'), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID });

        expect(() => order.cancel({ cancelledBy: USER_ID, reason: CancelReason.fromText('El cliente se fue') }))
            .toThrow(PaidOrderCannotBeCancelledException);
        expect(order.getFulfillmentStatus()).toBe(OrderFulfillmentStatus.Pending);
    });


    it('una orden cancelada no se puede pagar', () => {
        const order = placeOrder();
        order.cancel({ cancelledBy: USER_ID, reason: CancelReason.fromText('El cliente se fue') });

        expect(() => order.pay({ details: card(), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID })).toThrow(CancelledOrderCannotBePaidException);
        expect(order.isPaid()).toBe(false);
    });


    it('se reconstruye desde primitivos con su pago tal como se guardó', () => {
        const order = placeOrder();
        order.pay({ details: cash('50000'), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID });

        const copy = OrderAggregate.fromPrimitives(order.toPrimitives());

        expect(copy.toPrimitives()).toEqual(order.toPrimitives());
    });


    describe('caja', () => {
        it('nace sin caja, y sin pagar', () => {
            const primitives = placeOrder().toPrimitives();

            expect(primitives).toMatchObject({
                cashSessionId: null,
                paymentStatus: OrderPaymentStatus.Unpaid,
            });
        });

        it('al cobrar, la orden y su pago quedan en la caja de quien cobra', () => {
            const order = placeOrder();

            order.pay({ details: card(), cashSessionId: CASH_SESSION_ID, paidBy: USER_ID });

            expect(order.toPrimitives()).toMatchObject({
                cashSessionId: CASH_SESSION_ID,
                paymentStatus: OrderPaymentStatus.Paid,
                payment: { cashSessionId: CASH_SESSION_ID },
            });
        });

        // El estado de pago se calcula del pago; así nunca contradice al pago guardado.
        it('el estado de pago sale del pago y no del valor leído', () => {
            const primitives = { ...placeOrder().toPrimitives(), paymentStatus: OrderPaymentStatus.Paid };

            expect(OrderAggregate.fromPrimitives(primitives).toPrimitives().paymentStatus).toBe(OrderPaymentStatus.Unpaid);
        });
    });
});
