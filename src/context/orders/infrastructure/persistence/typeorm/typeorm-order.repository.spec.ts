import { OrderFulfillmentStatus, OrderPaymentStatus } from '../../../domain/interfaces/order.enum';
import { OrderAggregate } from '../../../domain/order.aggregate';

import { TypeOrmOrderRepository } from './typeorm-order.repository';


/**
 * Pruebas de las condiciones con las que se guarda un cambio de estado. Si alguien cobra la
 * orden mientras otra persona la entrega o la cancela, el segundo cambio no se debe guardar.
 */

const setup = (affected: number) => {
    const update = jest.fn().mockResolvedValue({ affected });
    const repository = new TypeOrmOrderRepository({} as never, { update } as never, {} as never, {} as never);

    return { repository, update };
};

/** Una orden entregada que se leyó cuando todavía no la habían pagado. */
const deliveredUnpaidOrder = (): OrderAggregate => ({
    toPrimitives: () => ({
        orderId: 'orden',
        tenantId: 'negocio',
        fulfillmentStatus: OrderFulfillmentStatus.Delivered,
        paymentStatus: OrderPaymentStatus.Unpaid,
    }),
}) as never;


describe('TypeOrmOrderRepository.changeStatus', () => {
    it('solo guarda si la preparación y el pago siguen como se leyeron', async () => {
        const { repository, update } = setup(1);

        await repository.changeStatus(deliveredUnpaidOrder(), OrderFulfillmentStatus.Ready);

        expect(update).toHaveBeenCalledWith(
            {
                orderId: 'orden',
                tenantId: 'negocio',
                fulfillmentStatus: OrderFulfillmentStatus.Ready,
                paymentStatus: OrderPaymentStatus.Unpaid,
            },
            expect.objectContaining({ fulfillmentStatus: OrderFulfillmentStatus.Delivered }),
        );
    });


    it('responde falso cuando la orden cambió y no se actualizó ninguna fila', async () => {
        const { repository } = setup(0);

        const saved = await repository.changeStatus(deliveredUnpaidOrder(), OrderFulfillmentStatus.Ready);

        expect(saved).toBe(false);
    });
});
