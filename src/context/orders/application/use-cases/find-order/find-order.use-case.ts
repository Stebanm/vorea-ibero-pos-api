import { OrderNotFoundException, OrderPrimitives, OrderRepository } from "../../../domain";

import { FindOrderApplicationParams } from "../../interfaces/order.params";


export class FindOrderUseCase {
    private readonly repository: OrderRepository;


    constructor(repository: OrderRepository) {
        this.repository = repository;
    }


    public async execute({ orderId, tenantId }: FindOrderApplicationParams): Promise<OrderPrimitives> {
        const order = await this.repository.findById(orderId, tenantId);

        if (!order) {
            throw new OrderNotFoundException(orderId);
        }

        return order.toPrimitives();
    }
}
