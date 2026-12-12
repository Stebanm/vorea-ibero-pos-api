import { Money } from "@/shared";

import { TenantNotFoundException } from "@/context/products/domain/exceptions/product-exception";
import { ProfitabilityCalculator } from "@/context/products/domain/services/profitability-calculator";
import { ProfitabilityResult } from "@/context/products/domain/interfaces/profitability";
import { TenantChecker } from "../../ports/tenant-checker";

export interface CalculateProfitabilityParams {
    tenantId: string;
    /** Costo del producto, lo escribe el usuario. */
    cost: string;
    price?: string;
    targetMargin?: string;
}

/**
 * Simula la rentabilidad de un producto a partir de su costo, sin que tenga
 * que existir todavía.
 */
export class CalculateProfitabilityUseCase {
    constructor(
        private readonly tenantChecker: TenantChecker,
    ) { }

    /**
     * Revisa el negocio, normaliza el costo y el precio a dos decimales y le
     * pasa todo a la calculadora junto con el margen que haya llegado.
     */
    public async execute(params: CalculateProfitabilityParams): Promise<ProfitabilityResult> {
        await this.ensureTenantExists(params.tenantId);

        return ProfitabilityCalculator.calculate({
            cost: Money.of(params.cost).getAmount(),
            ...(params.price !== undefined ? { price: Money.of(params.price).getAmount() } : {}),
            ...(params.targetMargin !== undefined ? { targetMargin: params.targetMargin } : {}),
        });
    }

    private async ensureTenantExists(tenantId: string): Promise<void> {
        if (!(await this.tenantChecker.exists(tenantId))) {
            throw new TenantNotFoundException(tenantId);
        }
    }

}
