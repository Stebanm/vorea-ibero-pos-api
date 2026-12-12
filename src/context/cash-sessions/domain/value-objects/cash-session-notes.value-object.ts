import { VALIDATION_DEFAULTS } from "@/shared";

import { CashSessionNotesTooLongException } from "../exceptions/cash-session.exceptions";



/** Comentario libre del cajero al cerrar, por ejemplo para explicar un faltante. */
export class CashSessionNotes {
    public static readonly MAX_LENGTH = VALIDATION_DEFAULTS.CASH_SESSION.MAX_LENGTH_NOTES;

    private constructor(public readonly value: string) { }

    /** Un texto vacío o solo con espacios cuenta como que no dejó notas. */
    public static fromText(raw: string | undefined): CashSessionNotes | undefined {
        const value = raw?.trim();

        if (!value) {
            return undefined;
        }

        if (value.length > CashSessionNotes.MAX_LENGTH) {
            throw new CashSessionNotesTooLongException(CashSessionNotes.MAX_LENGTH);
        }

        return new CashSessionNotes(value);
    }
}