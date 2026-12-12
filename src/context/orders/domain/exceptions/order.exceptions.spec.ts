import { RESPONSE_CATALOG } from '@/shared/response-catalog';
import { ErrorCategory } from '@/utils';

import { CancelledOrderCannotBePaidException } from './order.exceptions';


describe('Excepciones de órdenes', () => {
    // Cada fila arma una excepción y dice qué código y qué categoría debería tener.
    const cases = [
        { exception: new CancelledOrderCannotBePaidException('orden-1'), code: '1538', category: ErrorCategory.Conflict },
    ];


    test.each(cases)('$code tiene el código correcto y está en el catálogo', ({ exception, code, category }) => {
        expect(exception.code).toBe(code);

        expect(RESPONSE_CATALOG[code]).toBeDefined();
        expect(RESPONSE_CATALOG[code]!.category).toBe(category);
    });
});
