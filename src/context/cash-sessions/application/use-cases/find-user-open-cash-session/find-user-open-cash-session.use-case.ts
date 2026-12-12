import { TenantChecker, TenantNotFoundException } from "@/shared";
import { CashSessionDetail, CashSessionRepository } from "../../../domain";

import { FindUserOpenCashSessionApplicationParams } from "../../interfaces/cash-session.params";


export class FindUserOpenCashSessionUseCase {
    private readonly repository: CashSessionRepository;
    private readonly tenantChecker: TenantChecker;


    constructor(repository: CashSessionRepository, tenantChecker: TenantChecker) {
        this.repository = repository;
        this.tenantChecker = tenantChecker;
    }


    /** Valida el negocio y busca la caja que el usuario dejó abierta. */
    public async execute(params: FindUserOpenCashSessionApplicationParams): Promise<CashSessionDetail | null> {
        const { tenantId, userId } = params;

        if (!(await this.tenantChecker.exists(tenantId))) {
            throw new TenantNotFoundException(tenantId);
        }

        return this.repository.findOpenDetailByUser(userId, tenantId);
    }
}
