import { EntityStatus } from "@/shared";
import { ProfitMargin } from "../value-object/profit-margin.value-object";

export interface CreateProductApplicationParams {
    tenantId: string;
    productCategoryId: string;
    productName: string;
    productDescription: string | undefined;
    productImgUrl: string | undefined;
    productBasePrice: string;
    productCost: string;
    profitMargin: ProfitMargin;
}

export interface UpdateProductApplicationParams {
    id: string;
    tenantId: string;
    productCategoryId?: string | undefined;
    productName?: string | undefined;
    productDescription?: string | undefined;
    productImgUrl?: string | undefined;
    productBasePrice?: string | undefined;
    productCost?: string | undefined;
    profitMargin?: ProfitMargin;
    status?: EntityStatus | undefined;
}


export interface DeleteProductApplicationParams {
    id: string;
    tenantId: string;
    deletedBy: string;
}


export interface SearchProductsFilters {
    tenantId: string;
    productId?: string | undefined;
    /** Coincidencia parcial contra el nombre o el SKU del producto. */
    text?: string | undefined;
    productCategoryId?: string | undefined;
    status?: EntityStatus | undefined;
}