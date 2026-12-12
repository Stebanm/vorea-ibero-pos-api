import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProductController } from "./infrastructure/http/product.controller";
import { ProductEntity } from "./infrastructure/persistence/models/product.entity";
import { ProductRepositoryImpl } from "./infrastructure/persistence/repositories/product.repository.impl";
import { ProductRepository } from "./domain";
import { UpdateProductUseCase } from "./application/use-cases/update-item/update-product.use-case";
import { SearchProductsUseCase } from "./application/use-cases/search-items/search-product.use-case";
import { CalculateProfitabilityUseCase, CreateProductUseCase, DeleteProductUseCase } from "./application";
import { CategoriesModule } from "../product-categories/categories.module";
import { TenantModule } from "../tenants/tenant.module";
import { TenantChecker } from "@/context/products/application/ports/tenant-checker";
import { TenantCheckerAdapter } from "@/context/products/infrastructure/persistence/adapters/tenant-checker.adapter"; import { ProductCategoryChecker } from "./application/ports/product-category-checker";
import { ProductCategoryCheckerAdapter } from "./infrastructure/persistence/adapters/product-category-checker.adapter";
import { EventPublisher } from "@/shared";
import { EventEmitterPublisher } from "@/infrastructure";
import { ProductCategoryProvider } from "./application/ports/ProductCategoryProvider";
import { ProductCategoryProviderAdapter } from "./infrastructure/persistence/adapters/ProductCategoryProviderAdapter";
import { ProductCategoryModel } from "../product-categories";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductEntity,
      ProductCategoryModel,
    ]),
    CategoriesModule,
    TenantModule,
  ],

  controllers: [
    ProductController,
  ],

  providers: [

    {
      provide: ProductRepository,
      useClass: ProductRepositoryImpl,
    },
    {
      provide: TenantChecker,
      useExisting: TenantCheckerAdapter,
    },
    {
      provide: ProductCategoryProvider,
      useExisting: ProductCategoryProviderAdapter,
    },
    {
      provide: ProductCategoryChecker,
      useClass: ProductCategoryCheckerAdapter,
    },

    {
      provide: EventPublisher,
      useClass: EventEmitterPublisher
    },

    TenantCheckerAdapter,
    ProductCategoryProviderAdapter,

    {
      provide: CreateProductUseCase,
      useFactory: (
        repository: ProductRepository,
        tenantChecker: TenantChecker,
        categoryChecker: ProductCategoryChecker,
        eventPublisher: EventPublisher,
      ) => {
        return new CreateProductUseCase(
          repository,
          tenantChecker,
          categoryChecker,
          eventPublisher,
        );
      },

      inject: [
        ProductRepository,
        TenantChecker,
        ProductCategoryChecker,
        EventPublisher,
      ],
    },

    {
      provide: UpdateProductUseCase,
      useFactory: (
        repository: ProductRepository,
        tenantChecker: TenantChecker,
        categoryChecker: ProductCategoryChecker,
      ) => {
        return new UpdateProductUseCase(
          repository,
          tenantChecker,
          categoryChecker,
        );
      },

      inject: [
        ProductRepository,
        TenantChecker,
        ProductCategoryChecker,
      ],
    },

    {
      provide: DeleteProductUseCase,
      useFactory: (
        repository: ProductRepository,
        tenantChecker: TenantChecker,
        eventPublisher: EventPublisher,
      ) => {
        return new DeleteProductUseCase(
          repository,
          tenantChecker,
          eventPublisher,
        );
      },

      inject: [
        ProductRepository,
        TenantChecker,
        EventPublisher,
      ],
    },

    {
      provide: SearchProductsUseCase,
      useFactory: (
        repository: ProductRepository,
        tenantChecker: TenantChecker,
        productCategoryProvider: ProductCategoryProvider,
      ) => {
        return new SearchProductsUseCase(
          repository,
          tenantChecker,
          productCategoryProvider,
        );
      },

      inject: [
        ProductRepository,
        TenantChecker,
        ProductCategoryProvider,
      ],
    },

    {
      provide: CalculateProfitabilityUseCase,
      useFactory: (
        tenantChecker: TenantChecker,
      ) => {
        return new CalculateProfitabilityUseCase(
          tenantChecker,
        );
      },

      inject: [
        TenantChecker,
      ],
    },
  ],

  exports: [
    ProductRepository,
  ],
})
export class ProductsModule { }