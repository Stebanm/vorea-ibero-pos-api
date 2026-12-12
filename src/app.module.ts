import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ConditionalModule } from '@nestjs/config';

import { AllExceptionsFilter, AppConfigModule, DatabaseModule, LoggingModule, ResponseInterceptor } from './infrastructure';
import { TenantModule } from './context/tenants/tenant.module';
import { ProductsModule } from './context/products/products.module';
import { CategoriesModule } from './context/product-categories/categories.module';
import { RolModule } from './context/rol/rol.module';
import { UserModule } from './context/user/user.module';
import { CashSessionsModule } from './context/cash-sessions/cash-sessions.module';
import { AuthModule } from './auth';
import { SeedModule } from './context/seed/seed.module';
import { Enviroment } from './infrastructure/config/env.validation';
import { OrdersModule } from './context/orders';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    AppConfigModule,
    LoggingModule,
    DatabaseModule,
    AuthModule,
    TenantModule,
    ProductsModule,
    CategoriesModule,
    RolModule,
    UserModule,
    CashSessionsModule,
    OrdersModule,

    // El seed borra y recrea datos, así que solo se carga en desarrollo. En
    // producción y en pruebas el módulo no existe y POST /seed responde 404.
    ConditionalModule.registerWhen(SeedModule, (env) => env['NODE_ENV'] === Enviroment.Development),
  ],

  /**
   * El filtro y el interceptor son globales, no de cada controlador.
   *
   * Colgados uno a uno solo cubrían sus rutas, así que una ruta que no existe,
   * un error en un middleware o un controlador nuevo al que se le olvidara el
   * decorador respondían con el error crudo de Nest, sin código de catálogo ni
   * `traceId`. Aquí no hay nada que acordarse de poner.
   */
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})

export class AppModule { };