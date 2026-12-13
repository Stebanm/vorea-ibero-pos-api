import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { EventEmitterPublisher } from "@/infrastructure";
import { EventPublisher } from "@/shared";

import { TenantModule } from "../tenants/tenant.module";
import { BranchModule } from "../branch/branch.module";
import { RolModule } from "../rol/rol.module";

import {
  BranchChecker,
  ChangeUserPasswordUseCase,
  CreateUserUseCase,
  DeleteUserUseCase,
  ListUsersUseCase,
  PasswordHasher,
  ReassignUserUseCase,
  RolFinder,
  TenantChecker,
  ToggleUserStatusUseCase,
  UpdateUserUseCase,
  UserHistoryChecker,
} from "./application";
import { UserRepository } from "./domain";
import { Argon2PasswordHasher, BranchCheckerAdapter, RolFinderAdapter, TenantCheckerAdapter, UserController, UserHistoryCheckerAdapter, UserModel, TypeOrmUserRepository } from "./infrastructure";


@Module({
  imports: [
    TypeOrmModule.forFeature([UserModel]),
    TenantModule,
    BranchModule,
    RolModule,
  ],

  controllers: [UserController],

  providers: [
    {
      provide: UserRepository,
      useClass: TypeOrmUserRepository,
    },

    {
      provide: PasswordHasher,
      useClass: Argon2PasswordHasher,
    },

    {
      provide: TenantChecker,
      useClass: TenantCheckerAdapter,
    },

    {
      provide: BranchChecker,
      useClass: BranchCheckerAdapter,
    },

    {
      provide: RolFinder,
      useClass: RolFinderAdapter,
    },

    {
      provide: UserHistoryChecker,
      useClass: UserHistoryCheckerAdapter,
    },

    {
      provide: EventPublisher,
      useClass: EventEmitterPublisher,
    },

    {
      provide: CreateUserUseCase,
      useFactory: (
        repository: UserRepository,
        tenantChecker: TenantChecker,
        branchChecker: BranchChecker,
        rolFinder: RolFinder,
        passwordHasher: PasswordHasher,
        eventPublisher: EventPublisher,
      ) =>
        new CreateUserUseCase(
          repository,
          tenantChecker,
          branchChecker,
          rolFinder,
          passwordHasher,
          eventPublisher,
        ),
      inject: [
        UserRepository,
        TenantChecker,
        BranchChecker,
        RolFinder,
        PasswordHasher,
        EventPublisher,
      ],
    },

    {
      provide: UpdateUserUseCase,
      useFactory: (repository: UserRepository) =>
        new UpdateUserUseCase(repository),
      inject: [UserRepository],
    },

    {
      provide: ChangeUserPasswordUseCase,
      useFactory: (
        repository: UserRepository,
        passwordHasher: PasswordHasher,
      ) => new ChangeUserPasswordUseCase(repository, passwordHasher),
      inject: [UserRepository, PasswordHasher],
    },

    {
      provide: ToggleUserStatusUseCase,
      useFactory: (repository: UserRepository) =>
        new ToggleUserStatusUseCase(repository),
      inject: [UserRepository],
    },

    {
      provide: ReassignUserUseCase,
      useFactory: (
        repository: UserRepository,
        rolFinder: RolFinder,
        branchChecker: BranchChecker,
      ) => new ReassignUserUseCase(repository, rolFinder, branchChecker),
      inject: [UserRepository, RolFinder, BranchChecker],
    },

    {
      provide: DeleteUserUseCase,
      useFactory: (
        repository: UserRepository,
        historyChecker: UserHistoryChecker,
      ) => new DeleteUserUseCase(repository, historyChecker),
      inject: [UserRepository, UserHistoryChecker],
    },

    {
      provide: ListUsersUseCase,
      useFactory: (repository: UserRepository) =>
        new ListUsersUseCase(repository),
      inject: [UserRepository],
    },
  ],

  exports: [UserRepository, PasswordHasher],
})

export class UserModule { }
