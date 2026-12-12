import { Body, Controller, Get, Patch, Post, Query } from "@nestjs/common";

import { Paginated } from "@/interfaces";
import { type AuthenticatedUser, CurrentUser } from "@/auth";
import { ResponseMessage } from "@/infrastructure";

import { OrderPrimitives } from "../../domain";
import {
    ChangeOrderStatusUseCase,
    CheckoutResponse,
    CheckoutUseCase,
    FindOrderUseCase,
    ListOrdersUseCase
} from "../../application";
import { CheckoutDto } from "./dto/checkout.dto";
import { ListOrdersDto } from "./dto/list-orders.dto";
import { ChangeOrderStatusDto } from "./dto/change-order-status.dto";


@Controller("orders")
export class OrderController {
    private readonly checkout: CheckoutUseCase;
    private readonly findOrder: FindOrderUseCase;
    private readonly listOrders: ListOrdersUseCase;
    private readonly changeOrderStatus: ChangeOrderStatusUseCase;


    constructor(
        checkout: CheckoutUseCase,
        findOrder: FindOrderUseCase,
        listOrders: ListOrdersUseCase,
        changeOrderStatus: ChangeOrderStatusUseCase,
    ) {
        this.checkout = checkout;
        this.findOrder = findOrder;
        this.listOrders = listOrders;
        this.changeOrderStatus = changeOrderStatus;
    }


    /** El cobro de la caja: la orden y su pago se guardan juntos o no se guarda nada. */
    @Post("checkout")
    @ResponseMessage("Venta registrada exitosamente.")
    public async checkoutSale(
        @CurrentUser() user: AuthenticatedUser,
        @Body() body: CheckoutDto
    ): Promise<CheckoutResponse> {
        const { tenantId, userId } = user;

        return this.checkout.execute({ ...body, tenantId, userId });
    }


    /** Con orderId en el query responde esa orden sola; sin él, la página de órdenes del negocio. */
    @Get("list")
    public async list(
        @CurrentUser() user: AuthenticatedUser,
        @Query() query: ListOrdersDto,
    ): Promise<OrderPrimitives | Paginated<OrderPrimitives>> {
        const { orderId, ...filters } = query;

        if (orderId !== undefined) {
            return this.findOrder.execute({ orderId, tenantId: user.tenantId });
        }

        return this.listOrders.execute({ ...filters, tenantId: user.tenantId });
    }


    @Patch("status")
    @ResponseMessage("Estado de la orden actualizado exitosamente.")
    public async status(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: ChangeOrderStatusDto
    ): Promise<void> {
        const { tenantId, userId } = user;

        return this.changeOrderStatus.execute({ ...dto, tenantId, userId });
    }
}
