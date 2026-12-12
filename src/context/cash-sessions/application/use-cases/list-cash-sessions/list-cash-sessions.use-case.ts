import { Paginated } from "@/interfaces";
import { BranchChecker, BranchNotFoundException, TenantChecker, TenantNotFoundException } from "@/shared";

import { CashSessionDetail, CashSessionRepository, SearchCashSessionsFilters } from "../../../domain";


export class ListCashSessionsUseCase {
    private readonly repository: CashSessionRepository;
    private readonly tenantChecker: TenantChecker;
    private readonly branchChecker: BranchChecker;


    constructor(repository: CashSessionRepository, tenantChecker: TenantChecker, branchChecker: BranchChecker) {
        this.repository = repository;
        this.tenantChecker = tenantChecker;
        this.branchChecker = branchChecker;
    }


    public async execute(params: SearchCashSessionsFilters): Promise<Paginated<CashSessionDetail>> {
        await this.validateTenantAndBranch(params.tenantId, params.branchId);

        return this.repository.list(params);
    }


    private async validateTenantAndBranch(tenantId: string, branchId?: string): Promise<void> {
        if (!(await this.tenantChecker.exists(tenantId))) {
            throw new TenantNotFoundException(tenantId);
        }

        if (branchId !== undefined && !(await this.branchChecker.existsInTenant(branchId, tenantId))) {
            throw new BranchNotFoundException(branchId);
        }
    }
}