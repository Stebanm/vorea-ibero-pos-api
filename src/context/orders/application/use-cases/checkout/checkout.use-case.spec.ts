import { BranchNotFoundException, PaymentMethod } from '@/shared';

import { OrderAggregate } from '../../../domain/order.aggregate';
import { OrderFulfillmentStatus, OrderPaymentStatus } from '../../../domain/interfaces/order.enum';
import { PaymentStatus } from '../../../domain/interfaces/payment.enum';
import {
    InsufficientCashReceivedException,
    InvalidPaymentDetailsException,
} from '../../../domain/exceptions/payment.exceptions';
import {
    BuzzerNumberInUseException,
    CashSessionBranchMismatchException,
    EmptyOrderException,
    NoOpenCashSessionForUserException,
    ProductNotAvailableException,
} from '../../../domain/exceptions/order.exceptions';
import { CheckoutApplicationParams, ProductFinderResponseAdapter } from '../../interfaces/order.params';

import { CheckoutUseCase } from './checkout.use-case';


/**
 * Pruebas del cobro en caja con dobles de prueba.
 *
 * Usan dobles de sucursales, caja y productos, así
 * cubren el camino completo: armar la orden con el nombre y el precio del momento,
 * pagarla y entregarla al repositorio ya pagada. El repositorio de prueba le pone
 * el número 1, como haría el real al guardarla.
 */

const TENANT_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '22222222-2222-4222-8222-222222222222';
const BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const CASH_SESSION_ID = '44444444-4444-4444-8444-444444444444';
const BURGER_ID = '55555555-5555-4555-8555-555555555555';
const SODA_ID = '66666666-6666-4666-8666-666666666666';
/** Otra sucursal del mismo negocio, para el caso de una caja abierta en un lugar distinto al de la orden. */
const OTHER_BRANCH_ID = '77777777-7777-4777-8777-777777777777';

const PRODUCTS: Record<string, ProductFinderResponseAdapter> = {
    [BURGER_ID]: { productId: BURGER_ID, productName: 'Hamburguesa', unitPrice: '18000', currency: 'COP' },
    [SODA_ID]: { productId: SODA_ID, productName: 'Gaseosa', unitPrice: '4500', currency: 'COP' },
};

/** Total de la orden: 2 × 18000 + 1 × 4500 = 40500. */
const PARAMS: CheckoutApplicationParams = {
    tenantId: TENANT_ID,
    userId: USER_ID,
    branchId: BRANCH_ID,
    customerName: '  Camila  ',
    items: [
        { productId: BURGER_ID, quantity: 2, notes: 'sin cebolla' },
        { productId: SODA_ID, quantity: 1 },
    ],
    method: PaymentMethod.Cash,
    amountReceived: '50000',
};


/** Arma el caso de uso con dobles que por defecto dejan pasar todo. */
const setup = () => {
    const doubles = {
        create: jest.fn(async (order: OrderAggregate) => order.assignNumber(1)),
        isBuzzerNumberInUse: jest.fn().mockResolvedValue(false),
        existsInTenant: jest.fn().mockResolvedValue(true),
        // Por defecto, quien cobra tiene su caja abierta en la misma sucursal de la orden.
        findOpenByUser: jest.fn().mockResolvedValue({ cashSessionId: CASH_SESSION_ID, branchId: BRANCH_ID }),
        findById: jest.fn(async (productId: string): Promise<ProductFinderResponseAdapter | null> =>
            PRODUCTS[productId] ?? null,
        ),
    };

    const repository = { create: doubles.create, isBuzzerNumberInUse: doubles.isBuzzerNumberInUse } as never;

    const useCase = new CheckoutUseCase(
        { existsInTenant: doubles.existsInTenant } as never,
        { findOpenByUser: doubles.findOpenByUser } as never,
        { findById: doubles.findById } as never,
        repository,
    );

    /** La orden que recibió el repositorio, ya numerada. */
    const savedOrder = () => (doubles.create.mock.calls[0]![0] as OrderAggregate).toPrimitives();

    return { useCase, doubles, savedOrder };
};


describe('CheckoutUseCase', () => {
    it('guarda la orden pendiente con su pago y responde el número y las vueltas', async () => {
        const { useCase, savedOrder } = setup();

        const result = await useCase.execute(PARAMS);

        expect(result).toEqual({
            orderId: savedOrder().orderId,
            orderNumber: 1,
            total: '40500.00',
            changeGiven: '9500.00',
        });

        expect(savedOrder()).toMatchObject({
            tenantId: TENANT_ID,
            branchId: BRANCH_ID,
            cashSessionId: CASH_SESSION_ID,
            createdBy: USER_ID,
            customerName: 'Camila',
            fulfillmentStatus: OrderFulfillmentStatus.Pending,
            total: '40500.00',
            items: [
                { productId: BURGER_ID, productName: 'Hamburguesa', unitPrice: '18000.00', quantity: 2, lineTotal: '36000.00', notes: 'sin cebolla' },
                { productId: SODA_ID, productName: 'Gaseosa', unitPrice: '4500.00', quantity: 1, lineTotal: '4500.00', notes: null },
            ],
            payment: {
                status: PaymentStatus.Paid,
                method: PaymentMethod.Cash,
                amount: '40500.00',
                amountReceived: '50000.00',
                changeGiven: '9500.00',
                reference: null,
                paidBy: USER_ID,
            },
        });
    });


    it('con tarjeta guarda la referencia y no hay vueltas', async () => {
        const { useCase, savedOrder } = setup();

        const result = await useCase.execute({
            ...PARAMS,
            method: PaymentMethod.DebitCard,
            amountReceived: undefined,
            reference: '  123456  ',
        });

        expect(result.changeGiven).toBeNull();
        expect(savedOrder().payment).toMatchObject({
            method: PaymentMethod.DebitCard,
            amount: '40500.00',
            amountReceived: null,
            changeGiven: null,
            reference: '123456',
        });
    });


    it('consulta la sucursal, la caja y los productos con el negocio del token', async () => {
        const { useCase, doubles } = setup();

        await useCase.execute(PARAMS);

        expect(doubles.existsInTenant).toHaveBeenCalledWith(BRANCH_ID, TENANT_ID);
        expect(doubles.findOpenByUser).toHaveBeenCalledWith(USER_ID, TENANT_ID);
        expect(doubles.findById).toHaveBeenCalledWith(BURGER_ID, TENANT_ID);
        expect(doubles.findById).toHaveBeenCalledWith(SODA_ID, TENANT_ID);
    });


    it('no guarda nada si el efectivo no alcanza: 1555', async () => {
        const { useCase, doubles } = setup();

        await expect(useCase.execute({ ...PARAMS, amountReceived: '20000' }))
            .rejects.toBeInstanceOf(InsufficientCashReceivedException);

        expect(doubles.create).not.toHaveBeenCalled();
    });


    it('no guarda nada si en efectivo no se indica lo recibido: 1555', async () => {
        const { useCase, doubles } = setup();

        await expect(useCase.execute({ ...PARAMS, amountReceived: undefined }))
            .rejects.toBeInstanceOf(InsufficientCashReceivedException);

        expect(doubles.create).not.toHaveBeenCalled();
    });


    it.each([
        ['lo recibido con transferencia', { method: PaymentMethod.Transfer, amountReceived: '50000' }],
        ['una referencia con efectivo', { method: PaymentMethod.Cash, reference: '123456' }],
    ])('no guarda nada si llega %s: 1556', async (_, details) => {
        const { useCase, doubles } = setup();

        await expect(useCase.execute({ ...PARAMS, ...details }))
            .rejects.toBeInstanceOf(InvalidPaymentDetailsException);

        expect(doubles.create).not.toHaveBeenCalled();
    });


    it('rechaza una sucursal que no es del negocio sin buscar la caja', async () => {
        const { useCase, doubles } = setup();
        doubles.existsInTenant.mockResolvedValue(false);

        await expect(useCase.execute(PARAMS)).rejects.toBeInstanceOf(BranchNotFoundException);

        expect(doubles.findOpenByUser).not.toHaveBeenCalled();
        expect(doubles.create).not.toHaveBeenCalled();
    });


    it('rechaza el cobro de quien no tiene una caja abierta: 1506', async () => {
        const { useCase, doubles } = setup();
        doubles.findOpenByUser.mockResolvedValue(null);

        await expect(useCase.execute(PARAMS)).rejects.toBeInstanceOf(NoOpenCashSessionForUserException);

        // Se corta antes de buscar productos, así que no se guarda nada.
        expect(doubles.findById).not.toHaveBeenCalled();
        expect(doubles.create).not.toHaveBeenCalled();
    });


    it('rechaza el cobro si la caja de quien cobra está en otra sucursal: 1507', async () => {
        const { useCase, doubles } = setup();
        doubles.findOpenByUser.mockResolvedValue({ cashSessionId: CASH_SESSION_ID, branchId: OTHER_BRANCH_ID });

        await expect(useCase.execute(PARAMS)).rejects.toBeInstanceOf(CashSessionBranchMismatchException);

        expect(doubles.create).not.toHaveBeenCalled();
    });


    it('acepta la sucursal en mayúsculas y guarda la orden en la caja de quien cobra', async () => {
        const { useCase, savedOrder } = setup();

        await useCase.execute({ ...PARAMS, branchId: BRANCH_ID.toUpperCase() });

        // No responde 1507 por una diferencia de mayúsculas, y la orden queda en la caja de quien cobra.
        expect(savedOrder()).toMatchObject({ cashSessionId: CASH_SESSION_ID });
    });


    it('rechaza el cobro si uno de los productos no se encuentra', async () => {
        const { useCase, doubles } = setup();
        doubles.findById.mockImplementation(async (productId: string) =>
            productId === SODA_ID ? null : PRODUCTS[BURGER_ID] ?? null,
        );

        await expect(useCase.execute(PARAMS)).rejects.toBeInstanceOf(ProductNotAvailableException);

        expect(doubles.create).not.toHaveBeenCalled();
    });


    it('rechaza un localizador que ya lleva otra orden activa de la sucursal: 1523', async () => {
        const { useCase, doubles } = setup();
        doubles.isBuzzerNumberInUse.mockResolvedValue(true);

        await expect(useCase.execute({ ...PARAMS, buzzerNumber: 7 }))
            .rejects.toBeInstanceOf(BuzzerNumberInUseException);

        expect(doubles.isBuzzerNumberInUse).toHaveBeenCalledWith(7, BRANCH_ID, TENANT_ID);
        expect(doubles.create).not.toHaveBeenCalled();
    });


    it('sin localizador no consulta si está en uso', async () => {
        const { useCase, doubles } = setup();

        await useCase.execute(PARAMS);

        expect(doubles.isBuzzerNumberInUse).not.toHaveBeenCalled();
    });


    it('rechaza una orden sin productos', async () => {
        const { useCase, doubles } = setup();

        await expect(useCase.execute({ ...PARAMS, items: [] })).rejects.toBeInstanceOf(EmptyOrderException);

        expect(doubles.create).not.toHaveBeenCalled();
    });


    it('la venta de un paso nace en pago anticipado, pagada y con el pago en la caja de quien cobra', async () => {
        const { useCase, savedOrder } = setup();

        await useCase.execute(PARAMS);

        expect(savedOrder()).toMatchObject({
            paymentStatus: OrderPaymentStatus.Paid,
            cashSessionId: CASH_SESSION_ID,
            payment: { cashSessionId: CASH_SESSION_ID },
        });
    });

    it('rechaza una sucursal que no es del negocio y no guarda nada', async () => {
        const { useCase, doubles } = setup();
        doubles.existsInTenant.mockResolvedValue(false);

        await expect(useCase.execute(PARAMS)).rejects.toBeInstanceOf(BranchNotFoundException);
        expect(doubles.create).not.toHaveBeenCalled();
    });
});
