import { DataSource, EntityManager, FindOptionsWhere, In, Not, Raw, Repository } from "typeorm";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";

import { Paginated } from "@/interfaces";

import {
    ACTIVE_FULFILLMENT_STATUSES,
    ListOrdersFilters,
    OrderAggregate,
    OrderFulfillmentStatus,
    OrderPaymentStatus,
    OrderPrimitives,
    OrderRepository,
    PaymentStatus
} from "../../../domain";
import { OrderModel } from "../model/order.model";
import { OrderItemModel } from "../model/order-item.model";
import { PaymentModel } from "../model/payment.model";
import { OrderMapper } from "../mappers/order.mapper";


export class TypeOrmOrderRepository extends OrderRepository {
    private readonly dataSource: DataSource;
    private readonly orderRepository: Repository<OrderModel>;
    private readonly orderItemRepository: Repository<OrderItemModel>;
    private readonly paymentRepository: Repository<PaymentModel>;


    constructor(
        @InjectDataSource()
        dataSource: DataSource,
        @InjectRepository(OrderModel)
        orderRepository: Repository<OrderModel>,
        @InjectRepository(OrderItemModel)
        orderItemRepository: Repository<OrderItemModel>,
        @InjectRepository(PaymentModel)
        paymentRepository: Repository<PaymentModel>,
    ) {
        super()
        this.dataSource = dataSource;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.paymentRepository = paymentRepository;
    }


    /**
     * Un agregado, una transacción: numera la orden y guarda orden, productos y pago.
     * Si algo falla se deshace todo, incluido el número que se tomó del contador.
     */
    public async create(order: OrderAggregate): Promise<void> {
        await this.dataSource.transaction(async (manager) => {
            order.assignNumber(await nextOrderNumber(manager, order.getTenantId()));

            await manager.getRepository(OrderModel).insert(OrderMapper.toModel(order));
            await manager.getRepository(OrderItemModel).insert(OrderMapper.toItemModels(order));
            await this.insertPayment(manager, order);
        });
    }


    public async isBuzzerNumberInUse(buzzerNumber: number, branchId: string, tenantId: string): Promise<boolean> {
        return this.orderRepository.exists({
            where: {
                tenantId,
                branchId,
                buzzerNumber,
                fulfillmentStatus: In([...ACTIVE_FULFILLMENT_STATUSES])
            }
        });
    }


    /**
     * Guarda el nuevo estado de la orden solo si nadie la cambió ni la cobró mientras
     * tanto. Así se evita que un cobro y una entrega hechos al mismo tiempo dejen la
     * orden con datos equivocados. Devuelve falso cuando no se pudo guardar.
     */
    public async changeStatus(order: OrderAggregate, previousStatus: OrderFulfillmentStatus): Promise<boolean> {
        const { orderId, tenantId, ...primitives } = order.toPrimitives();

        const result = await this.orderRepository.update(
            { orderId, tenantId, fulfillmentStatus: previousStatus, paymentStatus: primitives.paymentStatus },
            {
                fulfillmentStatus: primitives.fulfillmentStatus,
                readyBy: primitives.readyBy,
                readyAt: primitives.readyAt,
                deliveredBy: primitives.deliveredBy,
                deliveredAt: primitives.deliveredAt,
                cancelledBy: primitives.cancelledBy,
                cancelledAt: primitives.cancelledAt,
                cancelReason: primitives.cancelReason,
                updatedAt: primitives.updatedAt,
            }
        );

        return result.affected === 1;
    }


    public async findById(orderId: string, tenantId: string): Promise<OrderAggregate | null> {
        const order = await this.orderRepository.findOne({
            where: {
                orderId,
                tenantId
            }
        });

        if (!order) {
            return null;
        }

        const [items, payment] = await Promise.all([
            this.orderItemRepository.find({ where: { orderId } }),
            this.paymentRepository.findOne({ where: { orderId, tenantId, status: PaymentStatus.Paid } }),
        ]);

        return OrderMapper.toDomain(order, items, payment);
    }


    public async list(filters: ListOrdersFilters): Promise<Paginated<OrderPrimitives>> {
        const { tenantId, branchId, paymentStatus, search, pageNumber, pageSize } = filters;
        const fulfillmentStatus = fulfillmentCondition(filters);

        const where: FindOptionsWhere<OrderModel> = {
            tenantId,
            ...(branchId !== undefined ? { branchId } : {}),
            ...(fulfillmentStatus !== undefined ? { fulfillmentStatus } : {}),
            ...(paymentStatus !== undefined ? { paymentStatus } : {}),
        };

        const [orders, total] = await this.orderRepository.findAndCount({
            // Con una lista de condiciones basta con que la orden cumpla una de ellas
            where: search ? searchConditions(search).map((condition) => ({ ...where, ...condition })) : where,
            order: { createdAt: "DESC", orderNumber: "DESC" },
            skip: (pageNumber - 1) * pageSize,
            take: pageSize
        });

        const orderIds = orders.map((order) => order.orderId);

        const [itemsByOrder, paymentByOrder] = await Promise.all([
            this.findItemsGroupedByOrder(orderIds),
            this.findPaymentsByOrder(orderIds),
        ]);

        const rows = orders.map((order) =>
            OrderMapper.toPrimitives(
                order,
                itemsByOrder.get(order.orderId) ?? [],
                paymentByOrder.get(order.orderId) ?? null
            )
        );

        return { rows, pageNumber, pageSize, total }
    }


    private async insertPayment(manager: EntityManager, order: OrderAggregate): Promise<void> {
        const payment = OrderMapper.toPaymentModel(order);

        if (payment !== null) {
            await manager.getRepository(PaymentModel).insert(payment);
        }
    }


    private async findItemsGroupedByOrder(orderIds: string[]): Promise<Map<string, OrderItemModel[]>> {
        const itemsByOrder = new Map<string, OrderItemModel[]>();

        if (orderIds.length === 0) {
            return itemsByOrder;
        }

        const items = await this.orderItemRepository.find({
            where: { orderId: In(orderIds) }
        });

        for (const item of items) {
            const group = itemsByOrder.get(item.orderId) ?? [];

            group.push(item);
            itemsByOrder.set(item.orderId, group);
        }

        return itemsByOrder;
    }


    /** Una sola consulta por página, no una por orden. Solo cuenta el pago vigente. */
    private async findPaymentsByOrder(orderIds: string[]): Promise<Map<string, PaymentModel>> {
        if (orderIds.length === 0) {
            return new Map();
        }

        const payments = await this.paymentRepository.find({
            where: { orderId: In(orderIds), status: PaymentStatus.Paid }
        });

        return new Map(payments.map((payment) => [payment.orderId, payment]));
    }
}


/**
 * Por cobrar son las órdenes sin pagar que no se cancelaron: una cancelada sigue sin pago,
 * pero ya no hay nada que cobrar. Si se pide un estado de preparación, manda ese.
 */
function fulfillmentCondition({ fulfillmentStatus, paymentStatus }: ListOrdersFilters): FindOptionsWhere<OrderModel>["fulfillmentStatus"] {
    if (fulfillmentStatus !== undefined) {
        return fulfillmentStatus;
    }

    return paymentStatus === OrderPaymentStatus.Unpaid ? Not(OrderFulfillmentStatus.Cancelled) : undefined;
}


/**
 * Arma las formas en que una orden puede coincidir con lo que se escribió en el buscador.
 * El nombre del cliente se busca por una parte, sin importar tildes ni mayúsculas.
 * Si se escribe un número, también se busca en el número de la orden. El localizador
 * debe ser igual y no se tiene en cuenta cuando el texto empieza con #.
 */
function searchConditions(search: string): FindOptionsWhere<OrderModel>[] {
    const name = withoutAccents(search).replace(/[\\%_]/g, "\\$&");

    const conditions: FindOptionsWhere<OrderModel>[] = [{
        customerName: Raw(
            (column) => `translate(lower(${column}), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun') LIKE :name`,
            { name: `%${name}%` },
        ),
    }];

    // Quita el # y los ceros del comienzo, así #0012 se busca como 12
    const digits = search.replace(/^#/, "").replace(/^0+(?=\d)/, "");

    if (!/^\d+$/.test(digits)) {
        return conditions;
    }

    conditions.push({
        orderNumber: Raw((column) => `CAST(${column} AS TEXT) LIKE :number`, { number: `%${digits}%` }),
    });

    if (!search.startsWith("#")) {
        conditions.push({
            buzzerNumber: Raw((column) => `CAST(${column} AS TEXT) = :buzzer`, { buzzer: digits }),
        });
    }

    return conditions;
}


/** Deja el texto en minúsculas y sin tildes para compararlo. */
function withoutAccents(text: string): string {
    return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}


/** El consecutivo es por negocio. Se toma dentro de la transacción de la orden, así un fallo no deja huecos. */
async function nextOrderNumber(manager: EntityManager, tenantId: string): Promise<number> {
    const [counter]: Array<{ last_number: number }> = await manager.query(
        `INSERT INTO tenant_order_counters AS counter (tenant_id, last_number)
         VALUES ($1, 1)
         ON CONFLICT (tenant_id) DO UPDATE SET last_number = counter.last_number + 1
         RETURNING last_number`,
        [tenantId]
    );

    // Un upsert con RETURNING siempre devuelve una fila.
    return counter!.last_number;
}
