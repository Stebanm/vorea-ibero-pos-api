import { Paginated } from "@/interfaces";

import { UserAggregate } from "./user.aggregate";
import { UserListFilters, UserListResponse } from "./interfaces/user.domain";


export abstract class UserRepository {
  abstract save(user: UserAggregate): Promise<void>;
  abstract findById(userId: string, tenantId: string): Promise<UserAggregate | null>;
  abstract findByUserName(username: string, tenantId: string): Promise<UserAggregate | null>;
  abstract findByEmail(email: string, tenantId: string): Promise<UserAggregate | null>;
  abstract list(params: UserListFilters): Promise<Paginated<UserListResponse>>
  abstract update(user: UserAggregate): Promise<void>;
  abstract delete(userId: string, tenantId: string): Promise<void>;
}
