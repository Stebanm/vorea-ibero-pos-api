import { ProductResponse } from "@/context/products/domain/interfaces/product.response";
import { ProductEntity } from "../models/product.entity";

import { Product } from "@/context/products/domain";

export class ProductMapper {

    /** Respuesta del producto. */
    static toResponse(row: ProductEntity): ProductResponse {
        return {
            id: row.id,
            sku: row.sku,
            name: row.name,
            categoryId: row.productCategoryId,
            description: row.description ?? undefined,
            imageUrl: row.imageUrl ?? undefined,
            price: row.basePrice,
            cost: row.cost,
            currency: "COP",
            targetMargin: row.profitMargin,
            status: row.status,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
        };
    }

    static toDomain(row: ProductEntity): Product {

        return Product.fromPrimitives({
            id: row.id,
            tenantId: row.tenantId,
            productCategoryId: row.productCategoryId,
            productName: row.name,
            productDescription: row.description ?? undefined,
            productSku: row.sku,
            productImgUrl: row.imageUrl ?? undefined,
            productBasePrice: row.basePrice,
            costCurrency: "COP",
            productCost: row.cost,
            profitMargin: row.profitMargin,
            status: row.status,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
        });

    }

    static toEntity(product: Product): Partial<ProductEntity> {

        const primitives = product.toPrimitives();

        return {
            id: primitives.id,
            tenantId: primitives.tenantId,
            productCategoryId: primitives.productCategoryId,
            name: primitives.productName,
            description: primitives.productDescription ?? null,
            sku: primitives.productSku,
            imageUrl: primitives.productImgUrl ?? null,
            basePrice: primitives.productBasePrice,
            cost: primitives.productCost,
            profitMargin: primitives.profitMargin.toString(),
            status: primitives.status,
        };
    }
}
