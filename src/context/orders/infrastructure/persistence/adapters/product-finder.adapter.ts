import { Injectable } from "@nestjs/common";
import { ProductId, ProductRepository } from "../../../../products";

import { ProductFinder, ProductFinderResponseAdapter } from "../../../application";
import { EntityStatus } from "@/shared";


@Injectable()
export class ProductFinderAdapter implements ProductFinder {
    private readonly productRepository: ProductRepository;


    constructor(productRepository: ProductRepository) {
        this.productRepository = productRepository;
    }


    public async findById(productId: string, tenantId: string): Promise<ProductFinderResponseAdapter | null> {
        const product = await this.productRepository.findById(ProductId.create(productId), tenantId);

        if (!product || product.getStatus() !== EntityStatus.Active) {
            return null;
        }

        const { id, productName, productBasePrice, costCurrency } = product.toPrimitives();

        return {
            productId: id,
            productName,
            unitPrice: productBasePrice,
            currency: costCurrency
        };
    }
}