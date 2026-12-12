import {
    CancelReason,
    InvalidOrderTransitionException,
    OrderAggregate,
    OrderFulfillmentStatus,
    OrderNotFoundException,
    OrderRepository,
    OrderStatusChangedException
} from "../../../domain";
import { ChangeOrderStatusApplicationParams } from "../../interfaces/order.params";


export class ChangeOrderStatusUseCase {
    private readonly repository: OrderRepository;


    constructor(repository: OrderRepository) {
        this.repository = repository;
    }


    public async execute(params: ChangeOrderStatusApplicationParams): Promise<void> {
        const { tenantId, orderId } = params;

        const order = await this.findOrder(orderId, tenantId);
        const previousStatus = order.getFulfillmentStatus();

        this.applyTransition(order, params);

        if (!(await this.repository.changeStatus(order, previousStatus))) {
            throw new OrderStatusChangedException(orderId);
        }
    }


    private applyTransition(order: OrderAggregate, params: ChangeOrderStatusApplicationParams): void {
        switch (params.status) {
            case OrderFulfillmentStatus.Ready:
                order.markReady(params.userId);
                break;

            case OrderFulfillmentStatus.Delivered:
                order.deliver(params.userId);
                break;

            case OrderFulfillmentStatus.Cancelled:
                order.cancel({ cancelledBy: params.userId, reason: CancelReason.fromText(params.reason) });
                break;

            default:
                throw new InvalidOrderTransitionException(order.id.value, order.getFulfillmentStatus(), params.status);
        }
    }


    private async findOrder(orderId: string, tenantId: string): Promise<OrderAggregate> {
        const order = await this.repository.findById(orderId, tenantId);

        if (!order) {
            throw new OrderNotFoundException(orderId);
        }

        return order;
    }
}
