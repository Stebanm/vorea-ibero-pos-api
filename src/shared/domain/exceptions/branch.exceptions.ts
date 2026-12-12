import { DomainException } from "../domain.exception";

/**
 * La sucursal no existe, está eliminada o pertenece a otro negocio. Los tres casos
 * responden igual para no revelar sucursales ajenas. Código 1207.
 */
export class BranchNotFoundException extends DomainException {
    constructor(branchId: string) {
        super({
            code: '1207',
            detail: `La sucursal ${branchId} no existe o no está disponible.`
        });
    }
}