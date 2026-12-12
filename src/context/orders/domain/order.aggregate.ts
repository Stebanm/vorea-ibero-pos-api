import { AggregateRoot, Money } from "@/shared";

import { OrderItem } from "./order-item.entity";
import { OrderPayment } from "./order-payment.entity";
import { OrderAlreadyPaidException } from "./exceptions/payment.exceptions";
import { OrderFulfillmentStatus, OrderPaymentStatus } from "./interfaces/order.enum";
import {
    OrderCancelParams,
    OrderConstructorParams,
    OrderCreateParams,
    OrderPayParams,
    OrderPrimitives
} from "./interfaces/order.domain";
import {
    CancelledOrderCannotBePaidException,
    EmptyOrderException,
    InvalidOrderTransitionException,
    OrderNumberInvariantException,
    PaidOrderCannotBeCancelledException
} from "./exceptions/order.exceptions";
import { OrderId } from "./value-objects/order-id.value-object";
import { CustomerName } from "./value-objects/customer-name.value-object";
import { OrderNotes } from "./value-objects/order-notes.value-object";
import { BuzzerNumber } from "./value-objects/buzzer-number.value-object";
import { CancelReason } from "./value-objects/cancel-reason.value-object";


/**
 * El pedido de un cliente con sus productos y su pago. Es la frontera de consistencia de la venta:
 * la orden y su pago cambian juntos y se guardan en la misma transacción.
 */
export class OrderAggregate extends AggregateRoot<OrderId> {
    private readonly tenantId: string;
    private readonly branchId: string;
    private cashSessionId: string | undefined;
    private orderNumber: number | undefined;
    private readonly buzzerNumber: BuzzerNumber | undefined;
    private readonly customerName: CustomerName | undefined;
    private readonly notes: OrderNotes | undefined;
    private fulfillmentStatus: OrderFulfillmentStatus;
    private readonly items: OrderItem[];
    private payment: OrderPayment | undefined;
    private readonly createdBy: string;
    private readonly createdAt: Date;
    private readyBy: string | undefined;
    private readyAt: Date | undefined;
    private deliveredBy: string | undefined;
    private deliveredAt: Date | undefined;
    private cancelledBy: string | undefined;
    private cancelledAt: Date | undefined;
    private cancelReason: CancelReason | undefined;
    private updatedAt: Date;


    private constructor(params: OrderConstructorParams) {
        super(params.orderId);

        this.tenantId = params.tenantId;
        this.branchId = params.branchId;
        this.cashSessionId = params.cashSessionId;
        this.orderNumber = params.orderNumber;
        this.buzzerNumber = params.buzzerNumber;
        this.customerName = params.customerName;
        this.notes = params.notes;
        this.fulfillmentStatus = params.fulfillmentStatus;
        this.items = params.items;
        this.payment = params.payment;
        this.createdBy = params.createdBy;
        this.createdAt = params.createdAt;
        this.readyBy = params.readyBy;
        this.readyAt = params.readyAt;
        this.deliveredBy = params.deliveredBy;
        this.deliveredAt = params.deliveredAt;
        this.cancelledBy = params.cancelledBy;
        this.cancelledAt = params.cancelledAt;
        this.cancelReason = params.cancelReason;
        this.updatedAt = params.updatedAt;
    }


    /** Toda orden nace pendiente, sin pagar y sin caja: la caja la pone el cobro. */
    public static place(params: OrderCreateParams): OrderAggregate {
        if (params.items.length === 0) {
            throw new EmptyOrderException();
        }

        const now = new Date();

        return new OrderAggregate({
            ...params,
            orderId: OrderId.generate(),
            cashSessionId: undefined,
            orderNumber: undefined,
            fulfillmentStatus: OrderFulfillmentStatus.Pending,
            payment: undefined,
            createdAt: now,
            readyBy: undefined,
            readyAt: undefined,
            deliveredBy: undefined,
            deliveredAt: undefined,
            cancelledBy: undefined,
            cancelledAt: undefined,
            cancelReason: undefined,
            updatedAt: now
        });
    }


    /**
     * Cobra la orden por su total en la caja de quien cobra. La orden queda en la misma
     * caja que su pago y su preparación no cambia. El pago se arma antes de tocar la orden,
     * así un cobro rechazado no la deja a medias.
     */
    public pay({ details, cashSessionId, paidBy }: OrderPayParams): void {
        if (this.payment !== undefined) {
            throw new OrderAlreadyPaidException(this.id.value);
        }

        if (this.fulfillmentStatus === OrderFulfillmentStatus.Cancelled) {
            throw new CancelledOrderCannotBePaidException(this.id.value);
        }

        const payment = OrderPayment.create({ amount: this.total(), details, cashSessionId, paidBy });

        this.payment = payment;
        this.cashSessionId = cashSessionId;
        this.updatedAt = new Date();
    }


    public markReady(readyBy: string): void {
        this.ensureCanBePrepared(OrderFulfillmentStatus.Ready);
        this.moveTo(OrderFulfillmentStatus.Ready, [OrderFulfillmentStatus.Pending]);

        this.readyBy = readyBy;
        this.readyAt = this.updatedAt;
    }


    /**
     * Se entrega una orden pagada, esté pendiente o lista. Mientras no haya cocina, la cajera
     * la entrega directo desde pendiente y la orden queda sin readyBy ni readyAt.
     */
    public deliver(deliveredBy: string): void {
        this.ensureCanBePrepared(OrderFulfillmentStatus.Delivered);
        this.moveTo(OrderFulfillmentStatus.Delivered, [OrderFulfillmentStatus.Pending, OrderFulfillmentStatus.Ready]);

        this.deliveredBy = deliveredBy;
        this.deliveredAt = this.updatedAt;
    }


    /**
     * Solo se cancela una orden sin pagar. Cancelar una pagada dejaría el dinero en la caja
     * sin una venta que lo respalde; para eso hará falta anular el pago, que todavía no existe.
     */
    public cancel(params: OrderCancelParams): void {
        if (this.isPaid()) {
            throw new PaidOrderCannotBeCancelledException(this.id.value);
        }

        this.moveTo(OrderFulfillmentStatus.Cancelled, [OrderFulfillmentStatus.Pending]);

        this.cancelledBy = params.cancelledBy;
        this.cancelledAt = this.updatedAt;
        this.cancelReason = params.reason;
    }


    public isPaid(): boolean {
        return this.payment !== undefined;
    }


    /** Sale del pago, no se guarda aparte en la orden: así nunca se contradicen. */
    public paymentStatus(): OrderPaymentStatus {
        return this.isPaid() ? OrderPaymentStatus.Paid : OrderPaymentStatus.Unpaid;
    }


    public assignNumber(orderNumber: number): void {
        if (this.orderNumber !== undefined) {
            throw new OrderNumberInvariantException(`La orden ${this.id.value} ya tiene el número ${this.orderNumber}.`);
        }

        this.orderNumber = orderNumber;
    }


    public getOrderNumber(): number | undefined {
        return this.orderNumber;
    }


    public getTenantId(): string {
        return this.tenantId;
    }


    public getBranchId(): string {
        return this.branchId;
    }


    public getCashSessionId(): string | undefined {
        return this.cashSessionId;
    }


    public getBuzzerNumber(): number | undefined {
        return this.buzzerNumber?.value;
    }


    public getFulfillmentStatus(): OrderFulfillmentStatus {
        return this.fulfillmentStatus;
    }


    public total(): Money {
        return this.items.reduce((sum, item) => sum.add(item.lineTotal()), Money.zero());
    }


    /** Solo se puede llamar después de guardar, cuando la orden ya tiene número. */
    public toPrimitives(): OrderPrimitives {
        if (this.orderNumber === undefined) {
            throw new OrderNumberInvariantException(`La orden ${this.id.value} todavía no tiene número.`);
        }

        return {
            orderId: this.id.value,
            tenantId: this.tenantId,
            branchId: this.branchId,
            cashSessionId: this.cashSessionId ?? null,
            orderNumber: this.orderNumber,
            buzzerNumber: this.buzzerNumber?.value ?? null,
            customerName: this.customerName?.value ?? null,
            notes: this.notes?.value ?? null,
            fulfillmentStatus: this.fulfillmentStatus,
            paymentStatus: this.paymentStatus(),
            total: this.total().getAmount(),
            items: this.items.map((item) => item.toPrimitives()),
            payment: this.payment?.toPrimitives() ?? null,
            createdBy: this.createdBy,
            createdAt: this.createdAt,
            readyBy: this.readyBy ?? null,
            readyAt: this.readyAt ?? null,
            deliveredBy: this.deliveredBy ?? null,
            deliveredAt: this.deliveredAt ?? null,
            cancelledBy: this.cancelledBy ?? null,
            cancelledAt: this.cancelledAt ?? null,
            cancelReason: this.cancelReason?.value ?? null,
            updatedAt: this.updatedAt,
        };
    }


    public static fromPrimitives(primitives: OrderPrimitives): OrderAggregate {
        return new OrderAggregate({
            orderId: OrderId.create(primitives.orderId),
            tenantId: primitives.tenantId,
            branchId: primitives.branchId,
            cashSessionId: primitives.cashSessionId ?? undefined,
            orderNumber: primitives.orderNumber,
            buzzerNumber: BuzzerNumber.from(primitives.buzzerNumber ?? undefined),
            customerName: CustomerName.fromText(primitives.customerName ?? undefined),
            notes: OrderNotes.forOrder(primitives.notes ?? undefined),
            fulfillmentStatus: primitives.fulfillmentStatus,
            items: primitives.items.map((item) => OrderItem.fromPrimitives(item)),
            payment: primitives.payment === null ? undefined : OrderPayment.fromPrimitives(primitives.payment),
            createdBy: primitives.createdBy,
            createdAt: primitives.createdAt,
            readyBy: primitives.readyBy ?? undefined,
            readyAt: primitives.readyAt ?? undefined,
            deliveredBy: primitives.deliveredBy ?? undefined,
            deliveredAt: primitives.deliveredAt ?? undefined,
            cancelledBy: primitives.cancelledBy ?? undefined,
            cancelledAt: primitives.cancelledAt ?? undefined,
            cancelReason: primitives.cancelReason === null ? undefined : CancelReason.fromText(primitives.cancelReason),
            updatedAt: primitives.updatedAt,
        });
    }


    /** La preparación solo avanza después del cobro (RP-1). */
    private ensureCanBePrepared(next: OrderFulfillmentStatus): void {
        if (!this.isPaid()) {
            throw new InvalidOrderTransitionException(this.id.value, this.fulfillmentStatus, next);
        }
    }


    private moveTo(next: OrderFulfillmentStatus, allowedFrom: readonly OrderFulfillmentStatus[]): void {
        if (!allowedFrom.includes(this.fulfillmentStatus)) {
            throw new InvalidOrderTransitionException(this.id.value, this.fulfillmentStatus, next);
        }

        this.fulfillmentStatus = next;
        this.updatedAt = new Date();
    }
}
