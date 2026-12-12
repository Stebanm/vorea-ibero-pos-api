import { BranchNotFoundException, EventPublisher, RolCode, TenantNotFoundException } from "@/shared";

import {
  UserBirthDate,
  UserAggregate,
  UserEmail,
  UserEmailAlreadyExistsException,
  UserHashedPassword,
  UserName,
  UserNameAlreadyExistsException,
  UserPhone,
  UserPlainPassword,
  UserRepository,
  UserSex,
  UserRolNotFoundException,
  UserCreatedDomainParams,
  CreateUserDomainParams,
  UserPersonName,
} from "../../../domain";

import { PasswordHasher } from "../../ports/password-hasher";
import { TenantChecker } from "../../ports/tenant-checker";
import { BranchChecker } from "../../ports/branch-checker";
import { RolFinder } from "../../ports/rol-finder";


export class CreateUserUseCase {
  private readonly repository: UserRepository;
  private readonly tenantChecker: TenantChecker;
  private readonly branchChecker: BranchChecker;
  private readonly rolFinder: RolFinder;
  private readonly passwordHasher: PasswordHasher;
  private readonly eventPublisher: EventPublisher;


  constructor(
    repository: UserRepository,
    tenantChecker: TenantChecker,
    branchChecker: BranchChecker,
    rolFinder: RolFinder,
    passwordHasher: PasswordHasher,
    eventPublisher: EventPublisher,
  ) {
    this.repository = repository;
    this.tenantChecker = tenantChecker;
    this.branchChecker = branchChecker;
    this.rolFinder = rolFinder;
    this.passwordHasher = passwordHasher;
    this.eventPublisher = eventPublisher;
  }


  public async execute(params: UserCreatedDomainParams): Promise<void> {
    if (!(await this.tenantChecker.exists(params.tenantId))) {
      throw new TenantNotFoundException(params.tenantId);
    }

    await this.ensureBranchBelongsToTenant(params.branchId, params.tenantId);

    const rolCode = await this.findRolCode(params.rolId);

    await this.ensureEmailIsAvailable(params.email, params.tenantId);
    await this.ensureUserNameIsAvailable(params.userName, params.tenantId);

    const password = await this.hashPassword(params.password);

    const user = UserAggregate.create(this.buildCreateParams(params, rolCode, password));

    await this.repository.save(user);

    await this.eventPublisher.publish(user.getDomainEvents());
    user.clearDomainEvents();
  }


  /** Si viene una sucursal, verifica que pertenezca al negocio. Si no viene, no valida nada. */
  private async ensureBranchBelongsToTenant(branchId: string | null, tenantId: string): Promise<void> {
    if (!branchId) return;

    const exists = await this.branchChecker.existsInTenant(branchId, tenantId);

    if (!exists) {
      throw new BranchNotFoundException(branchId);
    }
  }


  /** Busca el rol por su id y devuelve su código. Lanza un error si el rol no existe. */
  private async findRolCode(rolId: string): Promise<RolCode> {
    const rol = await this.rolFinder.findById(rolId);

    if (!rol) {
      throw new UserRolNotFoundException(rolId);
    }

    return RolCode.create(rol.code);
  }


  /** Si viene un correo, verifica que ningún otro usuario del negocio lo tenga. */
  private async ensureEmailIsAvailable(rawEmail: string | null, tenantId: string): Promise<void> {
    if (!rawEmail) return;

    const email = UserEmail.create(rawEmail);
    const existing = await this.repository.findByEmail(email.value, tenantId);

    if (existing) {
      throw new UserEmailAlreadyExistsException(email.value);
    }
  }


  /** Verifica que ningún otro usuario del negocio tenga ese nombre de usuario. */
  private async ensureUserNameIsAvailable(rawUserName: string, tenantId: string): Promise<void> {
    const userName = UserName.create(rawUserName);
    const existing = await this.repository.findByUserName(userName.value, tenantId);

    if (existing) {
      throw new UserNameAlreadyExistsException(userName.value);
    }
  }


  /** Valida la contraseña en texto plano y devuelve su hash. */
  private async hashPassword(rawPassword: string): Promise<UserHashedPassword> {
    const plainPassword = UserPlainPassword.create(rawPassword);
    const hash = await this.passwordHasher.hash(plainPassword);

    return UserHashedPassword.fromHash(hash);
  }


  /** Convierte los datos de entrada en los objetos de valor que recibe el agregado para crear el usuario. */
  private buildCreateParams(
    params: UserCreatedDomainParams,
    rolCode: RolCode,
    password: UserHashedPassword,
  ): CreateUserDomainParams {
    return {
      tenantId: params.tenantId,
      branchId: params.branchId,
      rolId: params.rolId,
      rolCode,
      userName: UserName.create(params.userName),
      email: params.email ? UserEmail.create(params.email) : null,
      password,
      firstName: UserPersonName.create(params.firstName),
      secondName: UserPersonName.createOptional(params.secondName),
      firstLastName: UserPersonName.create(params.firstLastName),
      secondLastName: UserPersonName.createOptional(params.secondLastName),
      birthDate: UserBirthDate.create(params.birthDate),
      sex: UserSex.create(params.sex),
      phone: params.phone ? UserPhone.create(params.phone) : null,
    };
  }
}
