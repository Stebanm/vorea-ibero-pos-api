import { TenantNotFoundException } from "@/shared";

import {
    CategoryDescription,
    CategoryName,
    ProductCategory,
    ProductCategoryAlreadyExistsException,
    ProductCategoryRepository,
} from "../../../domain";

import { CreateCategoryApplicationParams } from "../../interfaces/category.params"
import { TenantChecker } from "../../ports/tenant-checker";


export class CreateCategoryUseCase {
    private readonly repository: ProductCategoryRepository;
    private readonly tenantChecker: TenantChecker;


    constructor(repository: ProductCategoryRepository, tenantChecker: TenantChecker) {
        this.repository = repository;
        this.tenantChecker = tenantChecker;
    }


    public async execute(params: CreateCategoryApplicationParams): Promise<void> {
        if (!(await this.tenantChecker.exists(params.tenantId))) {
            throw new TenantNotFoundException(params.tenantId);
        }

        // CategoryName limpia los espacios, así "  Bebidas " se compara como "Bebidas"
        // Si la descripción no llega o llega en null, la categoría queda sin descripción
        const category = ProductCategory.create({
            tenantId: params.tenantId,
            name: CategoryName.create(params.name),
            description: typeof params.description === "string" ? CategoryDescription.create(params.description) : undefined
        });

        // El categoryId es nuevo y no está en la tabla, así que solo compara contra las demás
        if (await this.repository.isNameTaken(category)) {
            throw new ProductCategoryAlreadyExistsException(category.getName());
        }

        await this.repository.save(category);
    }
}
