import { BranchChecker, BranchNotFoundException } from "@/shared";
import { Paginated } from "@/interfaces";

import { ListOrdersFilters, OrderPrimitives, OrderRepository } from "../../../domain";


export class ListOrdersUseCase {
    private readonly repository: OrderRepository;
    private readonly branchChecker: BranchChecker;


    constructor(repository: OrderRepository, branchChecker: BranchChecker) {
        this.repository = repository;
        this.branchChecker = branchChecker;
    }


    public async execute(params: ListOrdersFilters): Promise<Paginated<OrderPrimitives>> {
        await this.ensureBranchInTenant(params.tenantId, params.branchId);

        return this.repository.list(params);
    }


    private async ensureBranchInTenant(tenantId: string, branchId: string | undefined): Promise<void> {
        if (
            branchId !== undefined &&
            !(await this.branchChecker.existsInTenant(branchId, tenantId))
        ) {
            throw new BranchNotFoundException(branchId);
        }
    }
}
