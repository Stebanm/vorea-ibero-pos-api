import { BranchChecker, BranchNotFoundException, Money } from "@/shared";

import {
    BuzzerNumber,
    BuzzerNumberInUseException,
    CashSessionBranchMismatchException,
    CustomerName,
    NoOpenCashSessionForUserException,
    OrderAggregate,
    OrderItem,
    OrderItemQuantity,
    OrderNotes,
    OrderRepository,
    PaymentDetails,
    PaymentReference,
    ProductNotAvailableException
} from "../../../domain";

import {
    CashSessionFinderResponseAdapter,
    CheckoutApplicationParams,
    CheckoutResponse,
    CreateOrderItemApplicationParams
} from "../../interfaces/order.params";
import { CashSessionFinder } from "../../ports/cash-session-finder.ports";
import { ProductFinder } from "../../ports/product-finder.ports";


/**
 * La venta de caja: arma la orden, la cobra y la guarda con su pago. Las órdenes son
 * de pago anticipado: nacen pagadas y solo entonces pasan a cocina.
 */
export class CheckoutUseCase {
    private readonly branchChecker: BranchChecker;
    private readonly cashSessionFinder: CashSessionFinder;
    private readonly productFinder: ProductFinder;
    private readonly repository: OrderRepository;


    constructor(
        branchChecker: BranchChecker,
        cashSessionFinder: CashSessionFinder,
        productFinder: ProductFinder,
        repository: OrderRepository,
    ) {
        this.branchChecker = branchChecker;
        this.cashSessionFinder = cashSessionFinder;
        this.productFinder = productFinder;
        this.repository = repository;
    }


    /**
     * Confirma la sucursal y la caja de quien cobra, arma la orden, revisa el localizador,
     * la cobra en esa caja y la guarda con su pago en una sola transacción.
     */
    public async execute(params: CheckoutApplicationParams): Promise<CheckoutResponse> {
        const { tenantId, branchId, userId } = params;

        await this.ensureBranchInTenant(branchId, tenantId);

        const cashSession = await this.findOwnCashSession(userId, tenantId, branchId);
        const order = await this.buildOrder(params);

        await this.ensureBuzzerNumberAvailable(order);

        order.pay({ details: this.toPaymentDetails(params), cashSessionId: cashSession.cashSessionId, paidBy: userId });

        await this.repository.create(order);

        return this.toResponse(order);
    }


    /**
     * Reglas R4 y R5. El cobro usa la caja que abrió quien cobra, y esa caja tiene que estar
     * en la sucursal de la orden. Así el dinero siempre queda en la caja de quien lo recibió.
     */
    private async findOwnCashSession(userId: string, tenantId: string, branchId: string): Promise<CashSessionFinderResponseAdapter> {
        const cashSession = await this.cashSessionFinder.findOpenByUser(userId, tenantId);

        // Un mesero, el dueño o alguien que ya cerró su caja no tiene dónde dejar el dinero.
        if (!cashSession) {
            throw new NoOpenCashSessionForUserException(userId);
        }

        // Se comparan en minúsculas porque el DTO acepta un UUID en mayúsculas y la base lo guarda en minúsculas.
        if (cashSession.branchId.toLowerCase() !== branchId.toLowerCase()) {
            throw new CashSessionBranchMismatchException(branchId, cashSession.branchId);
        }

        return cashSession;
    }


    private toPaymentDetails({ method, amountReceived, reference }: CheckoutApplicationParams): PaymentDetails {
        return PaymentDetails.of({
            method,
            amountReceived: amountReceived === undefined ? undefined : Money.of(amountReceived),
            reference: PaymentReference.fromText(reference),
        });
    }


    /**
     * Arma la orden copiando el nombre y el precio actual de cada producto. La orden nace
     * sin caja y sin pago. No guarda nada.
     */
    private async buildOrder(params: CheckoutApplicationParams): Promise<OrderAggregate> {
        const { tenantId, branchId, userId } = params;

        const items = await Promise.all(
            params.items.map((item) => this.buildItem(item, branchId, tenantId))
        );

        return OrderAggregate.place({
            tenantId,
            branchId,
            createdBy: userId,
            items,
            buzzerNumber: BuzzerNumber.from(params.buzzerNumber),
            customerName: CustomerName.fromText(params.customerName),
            notes: OrderNotes.forOrder(params.notes)
        });
    }


    private async buildItem(item: CreateOrderItemApplicationParams, branchId: string, tenantId: string): Promise<OrderItem> {
        const product = await this.productFinder.findById(item.productId, tenantId);

        if (!product) {
            throw new ProductNotAvailableException(item.productId, branchId);
        }

        return OrderItem.create({
            productId: product.productId,
            productName: product.productName,
            unitPrice: Money.of(product.unitPrice, product.currency),
            quantity: OrderItemQuantity.of(item.quantity),
            notes: OrderNotes.forItem(item.notes)
        });
    }


    /** Se revisa con la orden ya armada, así el localizador llega validado. Sin localizador no hay nada que revisar. */
    private async ensureBuzzerNumberAvailable(order: OrderAggregate): Promise<void> {
        const buzzerNumber = order.getBuzzerNumber();

        if (buzzerNumber === undefined) {
            return;
        }

        if (await this.repository.isBuzzerNumberInUse(buzzerNumber, order.getBranchId(), order.getTenantId())) {
            throw new BuzzerNumberInUseException(buzzerNumber, order.getBranchId());
        }
    }


    private async ensureBranchInTenant(branchId: string, tenantId: string): Promise<void> {
        if (!(await this.branchChecker.existsInTenant(branchId, tenantId))) {
            throw new BranchNotFoundException(branchId);
        }
    }


    /** Se llama después de guardar, cuando la orden ya tiene número. */
    private toResponse(order: OrderAggregate): CheckoutResponse {
        const { orderId, orderNumber, total, payment } = order.toPrimitives();

        return { orderId, orderNumber, total, changeGiven: payment?.changeGiven ?? null };
    }
}
