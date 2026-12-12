import { EntityStatus } from "@/shared";


export interface CategoryPrimitives {
    categoryId: string;
    tenantId: string;
    name: string;
    description: string | undefined;
    status: EntityStatus;
    createdAt: Date;
    updatedAt: Date;
}
