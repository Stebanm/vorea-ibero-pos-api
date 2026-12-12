import { Injectable } from "@nestjs/common";

import { BranchChecker } from "@/shared";
import { BranchId, BranchRepository } from "../../../domain";

@Injectable()
export class BranchCheckerAdapter implements BranchChecker {
    constructor(
        private readonly branches: BranchRepository,
    ) { }

    public async existsInTenant(branchId: string, tenantId: string): Promise<boolean> {
        return this.branches.existsInTenant(BranchId.create(branchId), tenantId);
    }
}
