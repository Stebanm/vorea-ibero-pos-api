import { Paginated } from "@/interfaces";
import { UserListFilters, UserListResponse, UserRepository } from "../../../domain";


export class ListUsersUseCase {
  constructor(private readonly repository: UserRepository) { }

  public async execute(params: UserListFilters): Promise<Paginated<UserListResponse>> {
    return this.repository.list(params);
  }
}