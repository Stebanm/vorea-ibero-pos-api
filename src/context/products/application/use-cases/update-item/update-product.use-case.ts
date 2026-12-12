import { Money } from "@/shared";
import { UpdateProductApplicationParams } from "@/context/products/domain/interfaces/product-application";
import { ProductId } from "@/context/products/domain/value-object/product-id.value-object";
import { ProductName } from "@/context/products/domain/value-object/product-name.value-object";
import { ProfitMargin } from "@/context/products/domain/value-object/profit-margin.value-object";
import { ProductCategoryChecker } from "../../ports/product-category-checker";

import {
    Product,
    ProductNotFoundException,
    ProductNotModifiedException,
    ProductRepository,
    TenantNotFoundException,
} from "../../../domain";
import { ProductCategoryNotFoundException } from "@/context/product-categories";
import { TenantChecker } from "../../ports/tenant-checker";

export class UpdateProductUseCase {
    constructor(
        private readonly repository: ProductRepository,
        private readonly tenantChecker: TenantChecker,
        private readonly categoryChecker: ProductCategoryChecker,
    ) { }

    public async execute(params: UpdateProductApplicationParams): Promise<Product> {
        const tenantExists = await this.tenantChecker.exists(params.tenantId);

        if (!tenantExists) {
            throw new TenantNotFoundException(
                params.tenantId,
            );
        }

        const product = await this.repository.findById(
            ProductId.create(params.id),
            params.tenantId,

        );

        if (!product) {
            throw new ProductNotFoundException(params.id);
        }

        if (params.productCategoryId) {
            const categoryExists =
                await this.categoryChecker.existsForTenant(
                    params.tenantId,
                    params.productCategoryId,
                );

            if (!categoryExists) {
                throw new ProductCategoryNotFoundException(
                    params.productCategoryId,
                );
            }
        }

        const current = product.toPrimitives();

        const hasChanges =
            (params.productCategoryId !== undefined &&
                params.productCategoryId !== current.productCategoryId) ||

            (params.productName !== undefined &&
                params.productName !== current.productName) ||

            (params.productDescription !== undefined &&
                params.productDescription !== current.productDescription) ||

            (params.productImgUrl !== undefined &&
                params.productImgUrl !== current.productImgUrl) ||

            (params.productBasePrice !== undefined &&
                params.productBasePrice !== current.productBasePrice) ||

            (params.productCost !== undefined &&
                params.productCost !== current.productCost) ||

            (params.profitMargin !== undefined &&
                params.profitMargin.toPrimitives() !== current.profitMargin) ||

            (params.status !== undefined &&
                params.status !== current.status);

        if (!hasChanges) {
            throw new ProductNotModifiedException();
        }

        product.update({
            productCategoryId:
                params.productCategoryId ?? current.productCategoryId,

            productName:
                params.productName
                    ? ProductName.create(params.productName)
                    : ProductName.create(current.productName),

            productDescription:
                params.productDescription ?? current.productDescription,

            productImgUrl:
                params.productImgUrl ?? current.productImgUrl,

            productBasePrice:
                params.productBasePrice !== undefined
                    ? Money.of(params.productBasePrice)
                    : Money.of(current.productBasePrice),

            // Lo que no llega se toma de lo guardado, y el agregado comprueba
            // que el costo, el precio y el margen resultantes cuadren.
            productCost:
                params.productCost !== undefined
                    ? Money.of(params.productCost)
                    : Money.of(current.productCost),

            profitMargin:
                params.profitMargin ?? ProfitMargin.create(current.profitMargin),
        });

        if (params.status !== undefined && params.status !== current.status) {
            product.changeStatus(params.status);
        }

        await this.repository.update(product);

        return product;
    }
}
