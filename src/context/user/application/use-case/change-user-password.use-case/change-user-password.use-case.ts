import {
  IncorrectCurrentPasswordException,
  UnauthorizedPasswordChangeException,
  UserAggregate,
  UserHashedPassword,
  UserNotFoundException,
  UserPlainPassword,
  UserRepository
} from "../../../domain";
import { UserChangePasswordApplicationParams } from "../../interfaces/user.params";
import { PasswordHasher } from "../../ports/password-hasher";


export class ChangeUserPasswordUseCase {
  private readonly repository: UserRepository;
  private readonly passwordHasher: PasswordHasher;


  constructor(repository: UserRepository, passwordHasher: PasswordHasher) {
    this.repository = repository;
    this.passwordHasher = passwordHasher;
  }


  public async execute(params: UserChangePasswordApplicationParams): Promise<void> {
    const user = await this.findUser(params.userId, params.tenantId);

    if (params.requesterId === params.userId) {
      await this.ensureCurrentPasswordIsCorrect(user, params.currentPassword);
    } else {
      await this.ensureRequesterIsAdministrative(params.requesterId, params.tenantId);
    }

    const password = await this.hashPassword(params.newPassword);

    user.changePassword(password);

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


  /** Cuando el usuario cambia su propia contraseña, verifica que la actual coincida con la guardada. */
  private async ensureCurrentPasswordIsCorrect(user: UserAggregate, currentPassword: string | undefined): Promise<void> {
    if (currentPassword === undefined) {
      throw new IncorrectCurrentPasswordException();
    }

    const isValid = await this.passwordHasher.verify(currentPassword, user.getPassword().value);

    if (!isValid) {
      throw new IncorrectCurrentPasswordException();
    }
  }


  /** Cuando se cambia la contraseña de otro usuario, verifica que quien lo pide tenga un rol administrativo. */
  private async ensureRequesterIsAdministrative(requesterId: string, tenantId: string): Promise<void> {
    const requester = await this.repository.findById(requesterId, tenantId);

    if (!requester || !requester.getRolCode().isAdministrative()) {
      throw new UnauthorizedPasswordChangeException();
    }
  }


  /** Valida la contraseña en texto plano y devuelve su hash. */
  private async hashPassword(rawPassword: string): Promise<UserHashedPassword> {
    const plainPassword = UserPlainPassword.create(rawPassword);
    const hash = await this.passwordHasher.hash(plainPassword);

    return UserHashedPassword.fromHash(hash);
  }

}
