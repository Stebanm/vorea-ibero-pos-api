import { InvalidUserBirthDateException } from "../exceptions/user-exceptions";

/** Fecha de nacimiento como día de calendario (AAAA-MM-DD), sin hora ni zona horaria. */
export class UserBirthDate {
  private static readonly FORMAT = /^\d{4}-\d{2}-\d{2}$/;

  private constructor(public readonly value: string) {}

  public static create(raw: Date | string): UserBirthDate {
    const value = this.toCalendarDay(raw);

    if (!this.FORMAT.test(value) || !this.existsInCalendar(value)) {
      throw new InvalidUserBirthDateException(
        "la fecha de nacimiento no es válida",
      );
    }

    if (value > this.toCalendarDay(new Date())) {
      throw new InvalidUserBirthDateException(
        "la fecha de nacimiento no puede ser futura",
      );
    }

    return new UserBirthDate(value);
  }

  public equals(other: UserBirthDate): boolean {
    return this.value === other.value;
  }

  /** Se queda solo con el día. Una fecha se lee en UTC para que no se corra al día anterior. */
  private static toCalendarDay(raw: Date | string): string {
    if (typeof raw === "string") {
      return raw.trim().slice(0, 10);
    }

    return Number.isNaN(raw.getTime()) ? "" : raw.toISOString().slice(0, 10);
  }

  /** Descarta días que no existen, como el 30 de febrero. */
  private static existsInCalendar(day: string): boolean {
    const date = new Date(`${day}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day;
  }
}
