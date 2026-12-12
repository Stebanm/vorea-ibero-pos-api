import { Injectable } from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { DataSource, Not, Repository } from "typeorm";
import { Paginated, Pagination } from "@/interfaces";
import { EntityStatus, VISIBLE_ENTITY_STATUSES } from "@/shared";
import { ProductEntity } from "../models/product.entity";
import { SearchProductsFilters } from "../../../domain/interfaces/product-application";
import { ProductResponse } from "../../../domain/interfaces/product.response";
import { ProductName } from "../../../domain/value-object/product-name.value-object";
import { ProductId } from "../../../domain/value-object/product-id.value-object";
import { ProductMapper } from "../mappers/products-mapper";

import {
  Product,
  ProductRepository,
  SkuSequenceNotGeneratedException,
} from "../../../domain";


@Injectable()
export class ProductRepositoryImpl extends ProductRepository {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly productRepository: Repository<ProductEntity>,

    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {
    super();
  }

  public async save(product: Product): Promise<void> {
    const row = this.productRepository.create(
      ProductMapper.toEntity(product),
    );

    await this.productRepository.save(row);
  }

  public async update(product: Product): Promise<void> {
    const primitives = product.toPrimitives();

    await this.productRepository.update(
      product.id.value,
      {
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
      },
    );
  }

  public async search(
    filters: SearchProductsFilters,
    pagination: Pagination,
  ): Promise<Paginated<ProductResponse>> {
    const query = this.productRepository
      .createQueryBuilder("product")
      .where(
        "product.tenantId = :tenantId",
        {
          tenantId: filters.tenantId,
        },
      );

    // Buscar un producto específico por id
    if (filters.productId) {
      query.andWhere(
        "product.id = :productId",
        {
          productId: filters.productId,
        },
      );
    }

    const text = filters.text?.trim();

    // Nombre o SKU
    if (text) {
      query.andWhere(
        `(LOWER(product.name) LIKE LOWER(:text)
          OR LOWER(product.sku) LIKE LOWER(:text))`,
        {
          text: `%${ProductRepositoryImpl.escapeLike(text)}%`,
        },
      );
    }

    if (filters.productCategoryId) {
      query.andWhere(
        "product.productCategoryId = :categoryId",
        {
          categoryId: filters.productCategoryId,
        },
      );
    }

    // Sin filtro de estado salen los activos y los pausados; los eliminados
    // nunca aparecen en un listado.
    if (filters.status !== undefined) {
      query.andWhere("product.status = :status", { status: filters.status });
    } else {
      query.andWhere("product.status IN (:...visibleStatuses)", {
        visibleStatuses: [...VISIBLE_ENTITY_STATUSES],
      });
    }

    // El orden explícito es lo que hace que paginar sea estable: sin ORDER BY,
    // Postgres puede devolver las filas en otro orden en cada página y un mismo
    // producto sale repetido en una y se pierde en la otra. El id desempata
    // porque varios productos comparten createdAt (el seed los crea de golpe).
    query
      .orderBy("product.createdAt", "DESC")
      .addOrderBy("product.id", "DESC")
      .skip((pagination.pageNumber - 1) * pagination.pageSize)
      .take(pagination.pageSize);

    const [rows, total] = await query.getManyAndCount();

    return {
      rows: rows.map((row) => ProductMapper.toResponse(row)),
      pageNumber: pagination.pageNumber,
      pageSize: pagination.pageSize,
      total,
    };
  }

  /**
   * Neutraliza los comodines del LIKE dentro del texto que escribe el usuario.
   *
   * Sin esto, buscar "50%" trae todo lo que empiece por "50" y un "_" cualquiera
   * hace de comodín de un carácter: el filtro devuelve de más y el usuario no
   * entiende por qué. La barra invertida es el escape por defecto del LIKE en
   * Postgres, así que no hace falta cláusula ESCAPE.
   */
  private static escapeLike(text: string): string {
    return text.replace(/[\\%_]/g, (character) => `\\${character}`);
  }

  public async existsByName(
    name: ProductName,
    tenantId: string,
  ): Promise<boolean> {
    const count = await this.productRepository
      .createQueryBuilder("product")
      .where("LOWER(product.name) = LOWER(:name)", {
        name: name.value,
      })
      .andWhere("product.tenantId = :tenantId", {
        tenantId,
      })
      // El nombre de un producto eliminado queda libre para uno nuevo.
      .andWhere("product.status <> :deleted", {
        deleted: EntityStatus.Deleted,
      })
      .getCount();

    return count > 0;
  }

  public async findById(
    id: ProductId,
    tenantId: string,
  ): Promise<Product | null> {
    const row = await this.productRepository.findOne({
      // Un producto eliminado se trata como inexistente.
      where: {
        id: id.value,
        tenantId,
        status: Not(EntityStatus.Deleted),
      },
    });

    if (!row) {
      return null;
    }

    return ProductMapper.toDomain(row);
  }

  public async nextSkuSequence(): Promise<number> {
    const rows: Array<{ n: string }> = await this.dataSource.query(
      "SELECT nextval('product_sku_seq') AS n",
    );

    const first = rows[0];

    if (first === undefined) {
      throw new SkuSequenceNotGeneratedException();
    }

    return Number(first.n);
  }
}