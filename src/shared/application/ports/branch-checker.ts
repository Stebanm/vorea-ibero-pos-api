/**
 * Puerto compartido: la sucursal tiene que existir dentro del negocio con el que se
 * trabaja. El tenantId es obligatorio a propósito, porque preguntar solo por el id
 * dejaría pasar la sucursal de otro negocio. La implementación vive en BranchModule.
 */
export abstract class BranchChecker {
    abstract existsInTenant(branchId: string, tenantId: string): Promise<boolean>;
}
