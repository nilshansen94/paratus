import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Pool } from 'pg';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService, BETTER_AUTH } from './auth.service';
import { authConfigFromEnv, createAuth } from './better-auth';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    { provide: APP_GUARD, useClass: AuthGuard },
    {
      provide: BETTER_AUTH,
      inject: [getDataSourceToken()],
      // Reuses the connection pool of TypeORM, whose migrations have already run.
      useFactory: (dataSource: DataSource) =>
        createAuth(
          authConfigFromEnv(process.env),
          (dataSource.driver as unknown as { master: Pool }).master,
        ),
    },
  ],
  exports: [BETTER_AUTH],
})
export class AuthModule {}
