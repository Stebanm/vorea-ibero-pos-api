import { RESPONSE_CATALOG } from "@/shared/response-catalog";
import { ErrorCategory } from "@/utils";

import { RolCodeEnum } from "./rol-code.enum";
import { RolNotAllowedException } from "./rol-code.exception";
import { ADMINISTRATIVE_ROLES, ensureRolAllowed } from "./rol-groups";


describe("ensureRolAllowed", () => {
    it.each([RolCodeEnum.Owner, RolCodeEnum.Admin])("deja pasar a %s entre los administrativos", (rolCode) => {
        expect(() => ensureRolAllowed(rolCode, ADMINISTRATIVE_ROLES)).not.toThrow();
    });

    it.each([RolCodeEnum.Supervisor, RolCodeEnum.Cashier, RolCodeEnum.Waiter, RolCodeEnum.Kitchen])(
        "corta a %s con 1110",
        (rolCode) => {
            expect(() => ensureRolAllowed(rolCode, ADMINISTRATIVE_ROLES)).toThrow(RolNotAllowedException);
        }
    );

    it("el 1110 está en el catálogo y sale como 403", () => {
        const exception = new RolNotAllowedException(RolCodeEnum.Cashier);

        expect(exception.code).toBe("1110");
        expect(RESPONSE_CATALOG["1110"]?.category).toBe(ErrorCategory.Forbidden);
    });
});
