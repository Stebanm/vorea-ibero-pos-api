import Decimal from "decimal.js";

import { Money } from "@/shared";


/**
 * Diferencia del arqueo: lo contado menos lo esperado. Negativo es faltante y
 * positivo es sobrante.
 *
 * No es un Money porque Money no admite negativos, y un faltante lo es.
 */
export class CashDifference {
    private constructor(
        /** Texto con 2 decimales, por ejemplo "-5000.00". */
        public readonly value: string,
    ) { }

    public static between(counted: Money, expected: Money): CashDifference {
        const difference = new Decimal(counted.getAmount()).minus(expected.getAmount());

        return new CashDifference(difference.toFixed(2));
    }

    public static fromPrimitive(value: string): CashDifference {
        return new CashDifference(new Decimal(value).toFixed(2));
    }
}