import { EntityStatus } from "@/shared";

/** Respuesta del producto. */
export interface ProductResponse {
    id: string;
    sku: string;
    name: string;
    categoryId: string;
    /** La completa SearchProductsUseCase; el repositorio no la conoce. */
    categoryName?: string;
    description: string | undefined;
    imageUrl: string | undefined;
    price: string;
    cost: string;
    currency: string;
    targetMargin: string;
    status: EntityStatus;
    createdAt: Date;
    updatedAt: Date;
}
