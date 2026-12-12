import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { RolRepository } from "./domain";
import { RolController, RolMapper, RolModel, TypeOrmRolRepository } from "./infrastructure";
import { FindRolByIdUseCase, ListRolesUseCase } from "./application";


@Module({
  imports: [
    TypeOrmModule.forFeature([RolModel]),
  ],

  controllers: [RolController],

  providers: [
    RolMapper,

    {
      provide: RolRepository,
      useClass: TypeOrmRolRepository,
    },

    {
      provide: FindRolByIdUseCase,
      useFactory: (repository: RolRepository) => new FindRolByIdUseCase(repository),
      inject: [RolRepository],
    },

    {
      provide: ListRolesUseCase,
      useFactory: (repository: RolRepository) => new ListRolesUseCase(repository),
      inject: [RolRepository],
    },
  ],

  exports: [
    RolRepository,
  ],
})

export class RolModule { }