import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { BranchChecker } from "@/shared";

import { BranchModule } from "../branch/branch.module";
import { CashSessionsModule } from "../cash-sessions/cash-sessions.module";
import { ProductsModule } from "../products";

import { OrderRepository, PaymentRepository } from "./domain";
import {
    CashSessionFinder,
    ChangeOrderStatusUseCase,
    CheckoutUseCase,
    FindOrderUseCase,
    ListOrdersUseCase,
    ListPaymentsUseCase,
    ProductFinder
} from "./application";
import {
    CashSessionFinderAdapter,
    OrderController,
    OrderItemModel,
    OrderModel,
    PaymentController,
    PaymentModel,
    ProductFinderAdapter,
    TypeOrmOrderRepository,
    TypeOrmPaymentRepository
} from "./infrastructure";


/**
 * Órdenes es dueño de la venta completa: el pedido, sus productos y su pago.
 * Ningún otro módulo escribe estas tablas, por eso no exporta nada.
 */
@Module({
    imports: [
        TypeOrmModule.forFeature([OrderModel, OrderItemModel, PaymentModel]),
        BranchModule,
        CashSessionsModule,
        ProductsModule,
    ],

    controllers: [OrderController, PaymentController],

    providers: [
        {
            provide: OrderRepository,
            useClass: TypeOrmOrderRepository,
        },

        {
            provide: PaymentRepository,
            useClass: TypeOrmPaymentRepository,
        },

        {
            provide: CashSessionFinder,
            useClass: CashSessionFinderAdapter
        },

        {
            provide: ProductFinder,
            useClass: ProductFinderAdapter
        },

        {
            provide: CheckoutUseCase,
            useFactory: (
                branchChecker: BranchChecker,
                cashSessionFinder: CashSessionFinder,
                productFinder: ProductFinder,
                repository: OrderRepository,
            ) => new CheckoutUseCase(branchChecker, cashSessionFinder, productFinder, repository),
            inject: [BranchChecker, CashSessionFinder, ProductFinder, OrderRepository],
        },

        {
            provide: FindOrderUseCase,
            useFactory: (repository: OrderRepository) => new FindOrderUseCase(repository),
            inject: [OrderRepository],
        },

        {
            provide: ListOrdersUseCase,
            useFactory: (
                repository: OrderRepository,
                branchChecker: BranchChecker,
            ) => new ListOrdersUseCase(repository, branchChecker),
            inject: [OrderRepository, BranchChecker],
        },

        {
            provide: ChangeOrderStatusUseCase,
            useFactory: (repository: OrderRepository) => new ChangeOrderStatusUseCase(repository),
            inject: [OrderRepository],
        },

        {
            provide: ListPaymentsUseCase,
            useFactory: (
                repository: PaymentRepository,
                branchChecker: BranchChecker,
            ) => new ListPaymentsUseCase(repository, branchChecker),
            inject: [PaymentRepository, BranchChecker],
        },
    ],
})

export class OrdersModule { }
