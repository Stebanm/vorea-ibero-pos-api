import { BranchNotFoundException, RolCode } from "@/shared";

import { UserAggregate, UserNotFoundException, UserRepository, UserRolNotFoundException } from "../../../domain";
import { UserReassignApplicationParams } from "../../interfaces/user.params";
import { BranchChecker } from "../../ports/branch-checker";
import { RolFinder } from "../../ports/rol-finder";


export class ReassignUserUseCase {
  private readonly repository: UserRepository;
  private readonly rolFinder: RolFinder;
  private readonly branchChecker: BranchChecker;


  constructor(repository: UserRepository, rolFinder: RolFinder, branchChecker: BranchChecker) {
    this.repository = repository;
    this.rolFinder = rolFinder;
    this.branchChecker = branchChecker;
  }


  public async execute(params: UserReassignApplicationParams): Promise<void> {
    const user = await this.findUser(params.userId, params.tenantId);
    const rolCode = await this.findRolCode(params.rolId);

    await this.ensureBranchBelongsToTenant(params.branchId, params.tenantId);

    user.reassign(params.rolId, rolCode, params.branchId);

    await this.repository.update(user);
  }


  /** Busca el usuario dentro del negocio. Lanza un error si no existe. */
  private async findUser(userId: string, tenantId: string): Promise<UserAggregate> {
    const user = await this.repository.findById(userId, tenantId);

    if (!user) {
      throw new UserNotFoundException(userId);
    }

    return user;
  }


  /** Busca el rol por su id y devuelve su código. Lanza un error si el rol no existe. */
  private async findRolCode(rolId: string): Promise<RolCode> {
    const rol = await this.rolFinder.findById(rolId);

    if (!rol) {
      throw new UserRolNotFoundException(rolId);
    }

    return RolCode.create(rol.code);
  }


  /** Si viene una sucursal, verifica que pertenezca al negocio. Si no viene, no valida nada. */
  private async ensureBranchBelongsToTenant(branchId: string | null, tenantId: string): Promise<void> {
    if (branchId === null) return;

    const exists = await this.branchChecker.existsInTenant(branchId, tenantId);

    if (!exists) {
      throw new BranchNotFoundException(branchId);
    }
  }
}
