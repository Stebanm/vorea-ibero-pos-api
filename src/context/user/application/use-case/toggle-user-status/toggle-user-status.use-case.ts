import { UserNotFoundException, UserRepository } from "../../../domain";

export class ToggleUserStatusUseCase {
  private readonly repository: UserRepository;

  constructor(repository: UserRepository) {
    this.repository = repository;
  }

  public async execute(userId: string, tenantId: string): Promise<void> {
    const user = await this.repository.findById(userId, tenantId);

    if (!user) {
      throw new UserNotFoundException(userId);
    }

    if (user.toPrimitives().isActive) {
      user.deactivate();
    } else {
      user.activate();
    }

    await this.repository.update(user);
  }
}