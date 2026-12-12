import { Controller, Get, Query } from "@nestjs/common";

import { Paginated } from "@/interfaces";
import { type AuthenticatedUser, CurrentUser } from "@/auth";

import { ListPaymentsUseCase, PaymentListItem } from "../../application";
import { ListPaymentsDto } from "./dto/list-payments.dto";


/** Consulta de pagos para revisar y cuadrar la caja. Los pagos solo se crean cobrando una orden. */
@Controller("payments")
export class PaymentController {
    private readonly listPayments: ListPaymentsUseCase;


    constructor(listPayments: ListPaymentsUseCase) {
        this.listPayments = listPayments;
    }


    @Get("list")
    public async list(
        @CurrentUser() user: AuthenticatedUser,
        @Query() query: ListPaymentsDto
    ): Promise<Paginated<PaymentListItem>> {
        return this.listPayments.execute({ ...query, tenantId: user.tenantId });
    }
}
