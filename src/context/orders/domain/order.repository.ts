import { Paginated } from "@/interfaces";

import { ListOrdersFilters, OrderPrimitives } from "./interfaces/order.domain";
import { OrderFulfillmentStatus } from "./interfaces/order.enum";
import { OrderAggregate } from "./order.aggregate";


export abstract class OrderRepository {
    /**
     * Guarda una orden nueva con sus productos y su pago en una sola transacción y le asigna
     * el siguiente número del negocio.
     */
    abstract create(order: OrderAggregate): Promise<void>;
    /** Si alguna orden activa de la sucursal ya lleva ese localizador. */
    abstract isBuzzerNumberInUse(buzzerNumber: number, branchId: string, tenantId: string): Promise<boolean>;
    abstract changeStatus(order: OrderAggregate, previousStatus: OrderFulfillmentStatus): Promise<boolean>;
    abstract findById(orderId: string, tenantId: string): Promise<OrderAggregate | null>;
    abstract list(filters: ListOrdersFilters): Promise<Paginated<OrderPrimitives>>;
}