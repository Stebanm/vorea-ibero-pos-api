import { VALIDATION_DEFAULTS } from "@/shared";
import { InvalidUserPersonNameException } from "../exceptions/user-exceptions";


export class UserPersonName {
    private static readonly MIN_LENGTH = VALIDATION_DEFAULTS.USER.MIN_LENGTH_NAME;
    private static readonly MAX_LENGTH = VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME;
    public readonly value: string;

    private constructor(value: string) {
        this.value = value;
    }

    public static create(nameValue: string): UserPersonName {
        const valueFormat = nameValue.trim();

        if (valueFormat.length < this.MIN_LENGTH) {
            throw new InvalidUserPersonNameException(
                `mínimo ${this.MIN_LENGTH} caracteres`,
            );
        }

        if (valueFormat.length > this.MAX_LENGTH) {
            throw new InvalidUserPersonNameException(
                `máximo ${this.MAX_LENGTH} caracteres`,
            );
        }

        return new UserPersonName(valueFormat);
    }

    /** Para los campos opcionales (segundo nombre y segundo apellido). */
    public static createOptional(raw: string | null | undefined): UserPersonName | null {
        return raw ? UserPersonName.create(raw) : null;
    }
}