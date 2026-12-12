import { VALIDATION_DEFAULTS } from "@/shared";
import { BuzzerNumberOutOfRangeException } from "../exceptions/order.exceptions";


/**
 * Número del aparato que se le entrega al cliente para avisarle que su pedido está listo.
 * Es opcional porque no todos los locales usan localizador.
 */
export class BuzzerNumber {
    public readonly value: number;
    public static readonly MAX = VALIDATION_DEFAULTS.ORDER.MAX_BUZZER_NUMBER;


    private constructor(value: number) {
        this.value = value;
    }


    public static from(value: number | undefined): BuzzerNumber | undefined {
        if (value === undefined) {
            return undefined;
        }

        if (!Number.isInteger(value) || value < 1 || value > BuzzerNumber.MAX) {
            throw new BuzzerNumberOutOfRangeException(value, BuzzerNumber.MAX);
        }

        return new BuzzerNumber(value);
    }
}