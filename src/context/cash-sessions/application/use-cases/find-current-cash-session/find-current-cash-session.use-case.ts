import { BranchChecker, BranchNotFoundException, TenantChecker, TenantNotFoundException } from "@/shared";
import { CashSessionDetail, CashSessionRepository } from "../../../domain";

import { FindCurrentCashSessionApplicationParams } from "../../interfaces/cash-session.params";


export class FindCurrentCashSessionUseCase {
    private readonly repository: CashSessionRepository;
    private readonly tenantChecker: TenantChecker;
    private readonly branchChecker: BranchChecker;


    constructor(repository: CashSessionRepository, tenantChecker: TenantChecker, branchChecker: BranchChecker) {
        this.repository = repository;
        this.tenantChecker = tenantChecker;
        this.branchChecker = branchChecker;
    }


    public async execute(params: FindCurrentCashSessionApplicationParams): Promise<CashSessionDetail | null> {
        const { tenantId, branchId } = params;

        await this.validateTenantAndBranch(tenantId, branchId);

        return this.repository.findOpenDetailByBranch(branchId, tenantId);
    }


    private async validateTenantAndBranch(tenantId: string, branchId: string): Promise<void> {
        if (!(await this.tenantChecker.exists(tenantId))) {
            throw new TenantNotFoundException(tenantId);
        }

        if (!(await this.branchChecker.existsInTenant(branchId, tenantId))) {
            throw new BranchNotFoundException(branchId);
        }
    }
}