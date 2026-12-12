import { RESPONSE_CATALOG } from "@/shared/response-catalog";
import { ErrorCategory } from "@/utils";

import {
    CashSessionBranchNotAllowedException,
    CashSessionExpectedAmountChangedException,
    CashSessionNotesRequiredException,
    CashSessionNotOwnedException,
    CashSessionUserWithoutBranchException,
} from "./cash-session.exceptions";
import {
    CashSessionBranchMismatchException,
    NoOpenCashSessionForUserException,
} from "../../../orders/domain/exceptions/order.exceptions";


describe("Excepciones nuevas de caja", () => {
    // Cada fila arma una excepción con datos de ejemplo y dice qué código y qué categoría
    // debería tener. Agregar un caso nuevo es agregar una fila.
    const cases = [
        { exception: new CashSessionExpectedAmountChangedException("caja-1", "116000.00", "121000.00"), code: "1504", category: ErrorCategory.Conflict },
        { exception: new CashSessionNotesRequiredException("caja-1", "-3500.00"), code: "1505", category: ErrorCategory.Validation },
        { exception: new NoOpenCashSessionForUserException("usuario-1"), code: "1506", category: ErrorCategory.Conflict },
        { exception: new CashSessionBranchMismatchException("centro", "laureles"), code: "1507", category: ErrorCategory.Conflict },
        { exception: new CashSessionNotOwnedException("caja-1", "usuario-2"), code: "1508", category: ErrorCategory.Forbidden },
        { exception: new CashSessionBranchNotAllowedException("laureles", "centro"), code: "1509", category: ErrorCategory.Forbidden },
        { exception: new CashSessionUserWithoutBranchException("usuario-1"), code: "1510", category: ErrorCategory.Forbidden },
    ];


    // test.each corre la misma prueba una vez por fila y pone el código en el nombre,
    // así un fallo dice de inmediato cuál excepción quedó mal.
    test.each(cases)("$code tiene el código correcto y está en el catálogo", ({ exception, code, category }) => {
        // La excepción lleva el código que se espera.
        expect(exception.code).toBe(code);

        // El catálogo tiene una entrada para ese código, con la categoría que define el estado HTTP.
        expect(RESPONSE_CATALOG[code]).toBeDefined();
        expect(RESPONSE_CATALOG[code]!.category).toBe(category);
    });
});
