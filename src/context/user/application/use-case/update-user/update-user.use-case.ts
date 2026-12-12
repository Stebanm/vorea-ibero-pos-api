import {
  UserBirthDate,
  UserEmail,
  UserEmailAlreadyExistsException,
  UserName,
  UserNameAlreadyExistsException,
  UserNotFoundException,
  UserPhone,
  UserRepository,
  UserSex,
  UserAggregate,
  UserPersonName,
  UserUpdatedDomainParams,
} from "../../../domain";

import { UserUpdateApplicationParams } from "../../interfaces/user.params";


export class UpdateUserUseCase {
  private readonly repository: UserRepository


  constructor(repository: UserRepository) {
    this.repository = repository;
  }


  /** Busca el usuario, le aplica los cambios, valida que no haya duplicados y lo guarda. */
  public async execute(params: UserUpdateApplicationParams): Promise<void> {
    const user = await this.findUser(params.userId, params.tenantId);

    user.update(this.buildUpdateParams(params));

    // Se valida después de aplicar el cambio para comparar con los valores nuevos.
    if (params.userName !== undefined) {
      await this.ensureUserNameIsAvailable(user, params.tenantId);
    };

    if (params.email !== undefined) {
      await this.ensureEmailIsAvailable(user, params.tenantId);
    }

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


  /** Verifica que ningún otro usuario del negocio tenga el nombre de usuario nuevo. */
  private async ensureUserNameIsAvailable(user: UserAggregate, tenantId: string): Promise<void> {
    const userName = user.getUserName().value;
    const existing = await this.repository.findByUserName(userName, tenantId);

    if (existing && !existing.equals(user)) {
      throw new UserNameAlreadyExistsException(userName);
    }
  }


  /** Verifica que ningún otro usuario del negocio tenga el correo nuevo. Si el correo se quitó, no valida nada. */
  private async ensureEmailIsAvailable(user: UserAggregate, tenantId: string): Promise<void> {
    const email = user.getEmail();

    if (!email) return;

    const existing = await this.repository.findByEmail(email.value, tenantId);

    if (existing && !existing.equals(user)) {
      throw new UserEmailAlreadyExistsException(email.value);
    }
  }


  /** Convierte los campos que llegaron en los objetos de valor que recibe el agregado. Los que no llegaron no se incluyen. */
  private buildUpdateParams(params: UserUpdateApplicationParams): UserUpdatedDomainParams {
    return {
      ...(params.userName !== undefined ? { userName: UserName.create(params.userName) } : {}),
      ...(params.email !== undefined ? { email: params.email === null ? null : UserEmail.create(params.email) } : {}),
      ...(params.firstName !== undefined ? { firstName: UserPersonName.create(params.firstName) } : {}),
      ...(params.secondName !== undefined ? { secondName: UserPersonName.createOptional(params.secondName) } : {}),
      ...(params.firstLastName !== undefined ? { firstLastName: UserPersonName.create(params.firstLastName) } : {}),
      ...(params.secondLastName !== undefined ? { secondLastName: UserPersonName.createOptional(params.secondLastName) } : {}),
      ...(params.birthDate !== undefined ? { birthDate: UserBirthDate.create(params.birthDate) } : {}),
      ...(params.sex !== undefined ? { sex: UserSex.create(params.sex) } : {}),
      ...(params.phone !== undefined ? { phone: params.phone === null ? null : UserPhone.create(params.phone) } : {}),
    };
  }
}