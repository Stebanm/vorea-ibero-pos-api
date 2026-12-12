/**
 * Puerto compartido: los módulos que trabajan dentro de un negocio necesitan saber
 * si ese negocio existe, sin conocer el módulo de negocios. La implementación vive
 * en TenantModule, que la exporta, así que basta con importar ese módulo.
 */
export abstract class TenantChecker {
    abstract exists(tenantId: string): Promise<boolean>;
}
