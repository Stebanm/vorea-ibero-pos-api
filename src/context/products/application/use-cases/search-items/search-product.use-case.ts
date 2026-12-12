import { Paginated, Pagination } from "@/interfaces";

import { SearchProductsFilters } from "@/context/products/domain/interfaces/product-application";
import {
    ProductRepository,
    TenantIdRequiredForSearchException,
    TenantNotFoundException,
} from "../../../domain";
import { ProductResponse } from "@/context/products/domain/interfaces/product.response";
import { TenantChecker } from "../../ports/tenant-checker";
import { ProductCategoryProvider } from "../../ports/ProductCategoryProvider";

export class SearchProductsUseCase {
    constructor(
        private readonly repository: ProductRepository,
        private readonly tenantChecker: TenantChecker,
        private readonly productCategoryProvider: ProductCategoryProvider,
    ) { }

    /**
     * Valida el negocio, busca la página y le agrega a cada producto el nombre
     * de su categoría.
     */
    public async execute(filters: SearchProductsFilters, pagination: Pagination): Promise<Paginated<ProductResponse>> {
        if (!filters.tenantId) {
            throw new TenantIdRequiredForSearchException();
        }

        const tenantExists = await this.tenantChecker.exists(
            filters.tenantId,
        );

        if (!tenantExists) {
            throw new TenantNotFoundException(filters.tenantId);
        }

        const { rows, pageNumber, pageSize, total } =
            await this.repository.search(filters, pagination);

        const products = await Promise.all(
            rows.map(async (product) => {
                const category = await this.productCategoryProvider.get(
                    filters.tenantId,
                    product.categoryId,
                );

                return { ...product, categoryName: category?.name ?? "" };
            }),
        );

        return {
            rows: products,
            pageNumber,
            pageSize,
            total,
        };
    }

}
