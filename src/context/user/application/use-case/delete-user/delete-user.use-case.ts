import {
  CannotDeleteOwnUserException,
  UserHasHistoryException,
  UserNotFoundException,
  UserRepository,
} from "../../../domain";
import { UserDeleteApplicationParams } from "../../interfaces/user.params";
import { UserHistoryChecker } from "../../ports/user-history-checker";


/**
 * Borra a un usuario que nunca llegó a operar. Si ya tiene cajas, órdenes o pagos a su
 * nombre se rechaza, y lo que corresponde es desactivarlo para que conserve su historial.
 * Las sesiones abiertas del usuario se borran con él.
 */
export class DeleteUserUseCase {
  private readonly repository: UserRepository;
  private readonly historyChecker: UserHistoryChecker;


  constructor(repository: UserRepository, historyChecker: UserHistoryChecker) {
    this.repository = repository;
    this.historyChecker = historyChecker;
  }


  public async execute(params: UserDeleteApplicationParams): Promise<void> {
    const { tenantId, requesterId, userId } = params;

    // Se comparan en minúsculas porque el DTO acepta un UUID en mayúsculas y el token lo trae en minúsculas.
    if (requesterId.toLowerCase() === userId.toLowerCase()) {
      throw new CannotDeleteOwnUserException();
    }

    const user = await this.repository.findById(userId, tenantId);

    if (!user) {
      throw new UserNotFoundException(userId);
    }

    if (await this.historyChecker.hasHistory(user.id.value, tenantId)) {
      throw new UserHasHistoryException(user.id.value);
    }

    await this.repository.delete(user.id.value, tenantId);
  }
}
