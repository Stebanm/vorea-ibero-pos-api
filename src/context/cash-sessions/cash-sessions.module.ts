import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { BranchChecker, TenantChecker } from "@/shared";
import { BranchModule } from "../branch/branch.module";
import { TenantModule } from "../tenants/tenant.module";

import { CashSessionRepository } from "./domain";
import {
    CashSessionTotalsReader,
    CloseCashSessionUseCase,
    FindCurrentCashSessionUseCase,
    FindUserOpenCashSessionUseCase,
    GetCashSessionSummaryUseCase,
    ListCashSessionsUseCase,
    OpenCashSessionUseCase,
} from "./application";
import {
    CashSessionController,
    CashSessionModel,
    CashSessionTotalsReaderAdapter,
    TypeOrmCashSessionRepository,
} from "./infrastructure";


@Module({
    // TenantModule y BranchModule exportan TenantChecker y BranchChecker, así que
    // basta con importarlos para que las factories los reciban.
    imports: [
        TypeOrmModule.forFeature([CashSessionModel]),
        TenantModule,
        BranchModule,
    ],

    controllers: [
        CashSessionController,
    ],

    providers: [
        {
            provide: CashSessionRepository,
            useClass: TypeOrmCashSessionRepository,
        },

        {
            provide: CashSessionTotalsReader,
            useClass: CashSessionTotalsReaderAdapter,
        },

        {
            provide: OpenCashSessionUseCase,
            useFactory: (
                repository: CashSessionRepository,
                tenantChecker: TenantChecker,
                branchChecker: BranchChecker,
            ) => new OpenCashSessionUseCase(repository, tenantChecker, branchChecker),
            inject: [CashSessionRepository, TenantChecker, BranchChecker],
        },

        {
            provide: CloseCashSessionUseCase,
            useFactory: (
                repository: CashSessionRepository,
                tenantChecker: TenantChecker,
                totalsReader: CashSessionTotalsReader,
            ) => new CloseCashSessionUseCase(repository, tenantChecker, totalsReader),
            inject: [CashSessionRepository, TenantChecker, CashSessionTotalsReader],
        },

        {
            provide: FindCurrentCashSessionUseCase,
            useFactory: (
                repository: CashSessionRepository,
                tenantChecker: TenantChecker,
                branchChecker: BranchChecker,
            ) => new FindCurrentCashSessionUseCase(repository, tenantChecker, branchChecker),
            inject: [CashSessionRepository, TenantChecker, BranchChecker],
        },

        {
            provide: FindUserOpenCashSessionUseCase,
            useFactory: (
                repository: CashSessionRepository,
                tenantChecker: TenantChecker,
            ) => new FindUserOpenCashSessionUseCase(repository, tenantChecker),
            inject: [CashSessionRepository, TenantChecker],
        },

        {
            provide: ListCashSessionsUseCase,
            useFactory: (
                repository: CashSessionRepository,
                tenantChecker: TenantChecker,
                branchChecker: BranchChecker,
            ) => new ListCashSessionsUseCase(repository, tenantChecker, branchChecker),
            inject: [CashSessionRepository, TenantChecker, BranchChecker],
        },

        {
            provide: GetCashSessionSummaryUseCase,
            useFactory: (
                repository: CashSessionRepository,
                tenantChecker: TenantChecker,
                totalsReader: CashSessionTotalsReader,
            ) => new GetCashSessionSummaryUseCase(repository, tenantChecker, totalsReader),
            inject: [CashSessionRepository, TenantChecker, CashSessionTotalsReader],
        },
    ],

    exports: [
        CashSessionRepository,
    ],
})
export class CashSessionsModule { }
