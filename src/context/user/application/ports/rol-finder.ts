import { RolFinderResponse } from "../interfaces/user.params";


export abstract class RolFinder {
  abstract findById(rolId: string): Promise<RolFinderResponse | null>;
}