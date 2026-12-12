import { DomainException } from "@/shared";

export class RolNotFoundException extends DomainException {
  constructor(id: string) {
    super({
      code: "1210",
      detail: `No existe un rol con el id ${id}.`,
    });
  }
}

