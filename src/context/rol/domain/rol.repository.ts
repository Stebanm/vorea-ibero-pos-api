import { RolResponse } from "./interfaces/rol-response";


export abstract class RolRepository {
  abstract findRolById(rolId: string): Promise<RolResponse | null>;
  abstract listRoles(): Promise<RolResponse[]>;
}
