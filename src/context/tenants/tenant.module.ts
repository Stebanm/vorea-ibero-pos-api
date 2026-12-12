import { Module } from "@nestjs/common";
import { TenantController, TenantEntity } from "./infrastructure";
import { TypeOrmModule } from "@nestjs/typeorm";
import {
  CreateTenantUseCase,
  DeleteTenantUseCases,
  SearchAllTenantsUseCase,
  SearchTenantUseCase,
  ToggleTenantStatusUseCase,
  UpdateTenantUseCase,
} from "./application";
import { TenantRepository } from "./domain";
import { TenantService } from "./infrastructure/persistence/repositories/tenant.repository";
import { TenantCheckerAdapter } from "./infrastructure/persistence/adapters/tenant-checker.adapter";
import { TenantChecker } from "@/shared";

@Module({
  imports: [TypeOrmModule.forFeature([TenantEntity])],
  controllers: [TenantController],
  providers: [
    {
      provide: TenantRepository,
      useClass: TenantService,
    },
    // Los demás módulos lo reciben importando TenantModule, sin copiar el adaptador.
    {
      provide: TenantChecker,
      useClass: TenantCheckerAdapter,
    },
    {
      provide: CreateTenantUseCase,
      useFactory: (repository: TenantRepository) =>
        new CreateTenantUseCase(repository),
      inject: [TenantRepository],
    },
    {
      provide: SearchTenantUseCase,
      useFactory: (repository: TenantRepository) =>
        new SearchTenantUseCase(repository),
      inject: [TenantRepository],
    },
    {
      provide: SearchAllTenantsUseCase,
      useFactory: (repository: TenantRepository) =>
        new SearchAllTenantsUseCase(repository),
      inject: [TenantRepository],
    },
    {
      provide: UpdateTenantUseCase,
      useFactory: (repository: TenantRepository) =>
        new UpdateTenantUseCase(repository),
      inject: [TenantRepository],
    },
    {
      provide: ToggleTenantStatusUseCase,
      useFactory: (repository: TenantRepository) =>
        new ToggleTenantStatusUseCase(repository),
      inject: [TenantRepository],
    },
    {
      provide: DeleteTenantUseCases,
      useFactory: (repository: TenantRepository) =>
        new DeleteTenantUseCases(repository),
      inject: [TenantRepository],
    },
  ],
  exports: [TenantRepository, TenantChecker],
})
export class TenantModule {}
