import { EntityStatus } from "@/shared";

export interface ProductPrimitives {
    id: string;
    tenantId: string;
    productCategoryId: string;
    productName: string;
    productDescription: string | undefined;
    productSku: string;
    productImgUrl: string | undefined;
    productBasePrice: string;
    costCurrency: string;
    productCost: string;
    profitMargin: string;
    status: EntityStatus;
    createdAt: Date;
    updatedAt: Date;
}