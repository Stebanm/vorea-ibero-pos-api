import Decimal from "decimal.js";

import { EventPublisher, Money, RolCode } from "@/shared";

import { TenantAggregate, TenantDescription, TenantName, TenantNit, TenantRepository, TenantSlug } from "@/context/tenants/domain";
import { BranchAddress, BranchAggregate, BranchCity, BranchDepartment, BranchName, BranchPhone, BranchRepository } from "@/context/branch/domain";
import { RolRepository } from "@/context/rol/domain/rol.repository";
import {
    UserAggregate,
    UserBirthDate,
    UserEmail,
    UserHashedPassword,
    UserName,
    UserPersonName,
    UserPhone,
    UserPlainPassword,
    UserRepository,
    UserRolNotFoundException,
    UserSex,
} from "@/context/user/domain";
import { PasswordHasher } from "@/context/user/application/ports/password-hasher";
import { CategoryDescription, CategoryName, ProductCategory, ProductCategoryRepository } from "@/context/product-categories/domain";
import { Product, ProductRepository } from "@/context/products/domain";
import { ProductName } from "@/context/products/domain/value-object/product-name.value-object";
import { ProductSku } from "@/context/products/domain/value-object/product-sku.value-object";
import { ProfitMargin } from "@/context/products/domain/value-object/profit-margin.value-object";
import {
    SEED_PASSWORD,
    SEED_TENANTS,
    SeedCategory,
    SeedTenant,
    SeedUser,
} from "../../data/seed.data";
import { SeedDataCleaner } from "../../ports/seed-data-cleaner";


export interface SeedTenantSummary {
    name: string;
    slug: string;
    branches: string[];
    users: string[];
    products: number;
}


interface SeedRol {
    rolId: string;
    rolCode: RolCode;
}


/**
 * Siembra los negocios de prueba definidos en `seed.data.ts`.
 *
 * Arma cada cosa con la fábrica de su agregado y la guarda con su repositorio.
 * No pasa por los casos de uso de creación porque esos no devuelven el id de lo
 * que crean, y aquí cada paso necesita el id del anterior: el usuario el de su
 * sucursal, el producto el de su categoría.
 */
export class RunSeedUseCase {
    constructor(
        private readonly cleaner: SeedDataCleaner,
        private readonly tenants: TenantRepository,
        private readonly branches: BranchRepository,
        private readonly roles: RolRepository,
        private readonly users: UserRepository,
        private readonly passwordHasher: PasswordHasher,
        private readonly categories: ProductCategoryRepository,
        private readonly products: ProductRepository,
        private readonly eventPublisher: EventPublisher,
    ) { }


    public async execute(): Promise<SeedTenantSummary[]> {
        // Se borra primero para que el endpoint se pueda llamar las veces que haga
        // falta sin chocar con los nombres, slugs y NIT que ya existen.
        await this.cleaner.removeTenantsBySlug(SEED_TENANTS.map((tenant) => tenant.slug));

        const roles = await this.loadRoles();

        // Un solo hash para todos los usuarios. Argon2 es lento a propósito, y
        // repetirlo por cada usuario solo alarga la espera sin aportar nada en
        // datos de desarrollo.
        const passwordHash = UserHashedPassword.fromHash(
            await this.passwordHasher.hash(UserPlainPassword.create(SEED_PASSWORD)),
        );

        const summary: SeedTenantSummary[] = [];

        for (const data of SEED_TENANTS) {
            summary.push(await this.seedTenant(data, roles, passwordHash));
        }

        return summary;
    }


    private async seedTenant(
        data: SeedTenant,
        roles: Map<string, SeedRol>,
        passwordHash: UserHashedPassword,
    ): Promise<SeedTenantSummary> {
        const tenant = TenantAggregate.create({
            name: TenantName.create(data.name),
            description: TenantDescription.create(data.description),
            slug: TenantSlug.create(data.slug),
            nit: TenantNit.create(data.nit),
        });

        await this.tenants.save(tenant);

        const tenantId = tenant.id.value;
        const branchIds = await this.seedBranches(tenantId, data);

        const userNames: string[] = [];

        for (const user of data.administrators) {
            await this.seedUser(tenantId, null, user, roles, passwordHash);
            userNames.push(user.userName);
        }

        for (const branch of data.branches) {
            const branchId = this.requireId(branchIds, branch.name, `la sucursal "${branch.name}"`);

            for (const user of branch.staff) {
                await this.seedUser(tenantId, branchId, user, roles, passwordHash);
                userNames.push(user.userName);
            }
        }

        let productCount = 0;

        for (const category of data.categories) {
            productCount += await this.seedCategory(tenantId, category);
        }

        return {
            name: data.name,
            slug: data.slug,
            branches: data.branches.map((branch) => branch.name),
            users: userNames,
            products: productCount,
        };
    }


    private async seedBranches(tenantId: string, data: SeedTenant): Promise<Map<string, string>> {
        const branchIds = new Map<string, string>();

        for (const branch of data.branches) {
            const aggregate = BranchAggregate.create({
                tenantId,
                name: BranchName.create(branch.name),
                address: BranchAddress.create(branch.address),
                phone: BranchPhone.create(branch.phone),
                city: BranchCity.create(branch.city),
                department: BranchDepartment.create(branch.department),
            });

            await this.branches.save(aggregate);
            branchIds.set(branch.name, aggregate.id.value);
        }

        return branchIds;
    }


    private async seedUser(
        tenantId: string,
        branchId: string | null,
        data: SeedUser,
        roles: Map<string, SeedRol>,
        passwordHash: UserHashedPassword,
    ): Promise<string> {
        const rol = roles.get(data.rol);

        if (!rol) {
            throw new UserRolNotFoundException(data.rol);
        }

        // El agregado valida que los roles administrativos no lleven sucursal y
        // los operativos sí, así que un error en los datos se detecta aquí.
        const user = UserAggregate.create({
            tenantId,
            branchId,
            rolId: rol.rolId,
            rolCode: rol.rolCode,
            userName: UserName.create(data.userName),
            email: UserEmail.create(data.email),
            password: passwordHash,
            firstName: UserPersonName.create(data.firstName),
            secondName: UserPersonName.createOptional(data.secondName),
            firstLastName: UserPersonName.create(data.firstLastName),
            secondLastName: UserPersonName.createOptional(data.secondLastName),
            birthDate: UserBirthDate.create(data.birthDate),
            sex: UserSex.create(data.sex),
            phone: UserPhone.create(data.phone),
        });

        await this.users.save(user);

        return user.id.value;
    }


    private async seedCategory(
        tenantId: string,
        data: SeedCategory,
    ): Promise<number> {
        const category = ProductCategory.create({
            tenantId,
            name: CategoryName.create(data.name),
            description: CategoryDescription.create(data.description),
        });

        await this.categories.save(category);

        for (const productData of data.products) {
            const product = Product.create({
                tenantId,
                productCategoryId: category.id.value,
                productName: ProductName.create(productData.name),
                productDescription: productData.description,
                productSku: ProductSku.fromNumber(await this.products.nextSkuSequence()),
                productImgUrl: undefined,
                productBasePrice: Money.of(productData.basePrice),
                productCost: this.costForMargin(productData.basePrice, productData.profitMargin),
                profitMargin: ProfitMargin.create(productData.profitMargin),
            });

            await this.products.save(product);

            await this.eventPublisher.publish(product.getDomainEvents());
            product.clearDomainEvents();
        }

        return data.products.length;
    }


    /**
     * Los datos traen precio y margen, no costo. El costo se deriva para que
     * los tres cuadren: precio × (1 − margen / 100). Es la misma fórmula del
     * ALTER que rellena product_cost en una base existente.
     */
    private costForMargin(basePrice: string, profitMargin: string): Money {
        const factor = new Decimal(100).minus(profitMargin).div(100);

        return Money.of(Money.of(basePrice).multiply(factor.toString()).getAmount());
    }


    /** Los roles son los mismos para todos los negocios, así que se leen una sola vez de la tabla. */
    private async loadRoles(): Promise<Map<string, SeedRol>> {
        const roles = await this.roles.listRoles();

        return new Map(roles.map((rol) => [
            rol.code,
            { rolId: rol.rolId, rolCode: RolCode.create(rol.code) },
        ]));
    }


    /**
     * Resuelve una referencia por nombre dentro de los datos del seed. Si falla es
     * un error de escritura en `seed.data.ts`, y el mensaje dice cuál.
     */
    private requireId(ids: Map<string, string>, name: string, description: string): string {
        const id = ids.get(name);

        if (id === undefined) {
            throw new Error(`No se encontró ${description} en los datos del seed.`);
        }

        return id;
    }
}
