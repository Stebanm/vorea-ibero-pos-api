import { Body, Controller, Get, ParseUUIDPipe, Post, Query } from "@nestjs/common";

import { Paginated } from "@/interfaces";
import { EmptyResponseMessage, ResponseMessage } from "@/infrastructure";
import { type AuthenticatedUser, CurrentUser } from "@/auth";

import { CashSessionDetail, CashSessionPrimitives } from "../../domain";
import {
    CashSessionSummaryResponse,
    CloseCashSessionResponse,
    CloseCashSessionUseCase,
    FindCurrentCashSessionUseCase,
    FindUserOpenCashSessionUseCase,
    GetCashSessionSummaryUseCase,
    ListCashSessionsUseCase,
    OpenCashSessionUseCase
} from "../../application";

import { OpenCashSessionDto } from "./dtos/open-cash-session.dto";
import { CloseCashSessionDto } from "./dtos/close-cash-session.dto";
import { FindCurrentCashSessionDto } from "./dtos/find-current-cash-session.dto";
import { ListCashSessionsDto } from "./dtos/list-cash-sessions.dto";


@Controller("cash-sessions")
export class CashSessionController {
    private readonly openCashSession: OpenCashSessionUseCase;
    private readonly closeCashSession: CloseCashSessionUseCase;
    private readonly findCurrentCashSession: FindCurrentCashSessionUseCase;
    private readonly listCashSessions: ListCashSessionsUseCase;
    private readonly findUserOpenCashSession: FindUserOpenCashSessionUseCase;
    private readonly getCashSessionSummary: GetCashSessionSummaryUseCase;


    constructor(
        openCashSession: OpenCashSessionUseCase,
        closeCashSession: CloseCashSessionUseCase,
        findCurrentCashSession: FindCurrentCashSessionUseCase,
        listCashSessions: ListCashSessionsUseCase,
        findUserOpenCashSession: FindUserOpenCashSessionUseCase,
        getCashSessionSummary: GetCashSessionSummaryUseCase,
    ) {
        this.openCashSession = openCashSession;
        this.closeCashSession = closeCashSession;
        this.findCurrentCashSession = findCurrentCashSession;
        this.listCashSessions = listCashSessions;
        this.findUserOpenCashSession = findUserOpenCashSession;
        this.getCashSessionSummary = getCashSessionSummary;
    }


    @Post("open")
    @ResponseMessage("Caja abierta exitosamente.")
    public async open(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: OpenCashSessionDto,
    ): Promise<CashSessionPrimitives> {
        return this.openCashSession.execute({
            ...dto,
            tenantId: user.tenantId,
            userId: user.userId,
            // La sucursal del usuario sale del token, nunca del cuerpo, para que nadie pueda hacerse pasar por otra.
            userBranchId: user.branchId,
        });
    }


    @Post("close")
    @ResponseMessage("Caja cerrada exitosamente.")
    public async close(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: CloseCashSessionDto,
    ): Promise<CloseCashSessionResponse> {
        return this.closeCashSession.execute({ 
            ...dto, 
            tenantId: user.tenantId, 
            userId: user.userId 
        });
    }


    /** Sin caja abierta en la sucursal responde INFO 0001 con content en null. */
    @Get("current")
    @EmptyResponseMessage("La sucursal no tiene una caja abierta.")
    public async current(
        @CurrentUser() user: AuthenticatedUser,
        @Query() query: FindCurrentCashSessionDto,
    ): Promise<CashSessionDetail | null> {
        return this.findCurrentCashSession.execute({ ...query, tenantId: user.tenantId });
    }


    /** Sin caja abierta del usuario responde INFO 0001 con content en null. */
    @Get("current/me")
    @EmptyResponseMessage("No tienes una caja abierta.")
    public async currentOfUser(@CurrentUser() user: AuthenticatedUser): Promise<CashSessionDetail | null> {
        return this.findUserOpenCashSession.execute({ tenantId: user.tenantId, userId: user.userId });
    }


    @Get()
    public async list(
        @CurrentUser() user: AuthenticatedUser,
        @Query() query: ListCashSessionsDto,
    ): Promise<Paginated<CashSessionDetail>> {
        return this.listCashSessions.execute({ ...query, tenantId: user.tenantId });
    }


    /**
     * El cuadre del turno: ventas por medio de pago, efectivo esperado y órdenes por cobrar.
     * Solo lo ve quien abrió la caja (1508). Funciona con la caja abierta o cerrada.
     */
    @Get("summary")
    public async summary(
        @CurrentUser() user: AuthenticatedUser,
        @Query("cashSessionId", ParseUUIDPipe) cashSessionId: string,
    ): Promise<CashSessionSummaryResponse> {
        return this.getCashSessionSummary.execute({
            cashSessionId,
            tenantId: user.tenantId,
            userId: user.userId
        });
    }
}