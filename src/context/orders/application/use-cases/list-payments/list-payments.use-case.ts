import { Paginated } from "@/interfaces";
import { BranchChecker, BranchNotFoundException } from "@/shared";

import { PaymentRepository } from "../../../domain";
import { ListPaymentsFilters, PaymentListItem } from "../../interfaces/payment.params";


/** El listado de pagos con el que se revisa y cuadra la caja. */
export class ListPaymentsUseCase {
    private readonly repository: PaymentRepository;
    private readonly branchChecker: BranchChecker;


    constructor(repository: PaymentRepository, branchChecker: BranchChecker) {
        this.repository = repository;
        this.branchChecker = branchChecker;
    }


    public async execute(params: ListPaymentsFilters): Promise<Paginated<PaymentListItem>> {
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
