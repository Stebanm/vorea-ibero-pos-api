import { RolCodeEnum } from "./rol-code.enum";
import { InvalidRolCodeException } from "./rol-code.exception";
import { ADMINISTRATIVE_ROLES } from "./rol-groups";


export class RolCode {
    private constructor(public readonly value: RolCodeEnum) { }

    public static create(rolValue: string): RolCode {
        const formatValue = rolValue.trim().toUpperCase();

        if (!Object.values(RolCodeEnum).includes(formatValue as RolCodeEnum)) {
            throw new InvalidRolCodeException(`"${rolValue}" no es un código de rol conocido`);
        }

        return new RolCode(formatValue as RolCodeEnum);
    }

    public isAdministrative(): boolean {
        return ADMINISTRATIVE_ROLES.includes(this.value);
    }

    /** Los roles operativos trabajan en una sucursal; los administrativos, en todo el negocio. */
    public requiresBranch(): boolean {
        return !this.isAdministrative();
    }
}