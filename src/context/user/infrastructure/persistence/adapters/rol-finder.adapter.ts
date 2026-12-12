import { Injectable } from "@nestjs/common";

import { RolRepository } from "@/context/rol/domain/rol.repository";

import { RolFinder } from "../../../application/ports/rol-finder";
import { RolFinderResponse } from "../../../application/interfaces/user.params";


@Injectable()
export class RolFinderAdapter implements RolFinder {
  constructor(private readonly roles: RolRepository) {}

  public async findById(rolId: string): Promise<RolFinderResponse | null> {
    return this.roles.findRolById(rolId);
  }
}
