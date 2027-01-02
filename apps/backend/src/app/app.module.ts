import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { databaseOptions } from '../database/database';
import { HouseholdsModule } from '../households/households.module';
import { InvitesModule } from '../invites/invites.module';
import { MembersModule } from '../members/members.module';
import {ProductCategoriesModule} from '../product-categories/product-categories.module';
import { ProductsModule } from '../products/products.module';
import { RemindersModule } from '../reminders/reminders.module';
import { StockModule } from '../stock/stock.module';
import { StorageLocationsModule } from '../storage-locations/storage-locations.module';
import { HealthController } from './health.controller';

function databaseUrl(): string {
  const url = process.env['DATABASE_URL'];
  if (!url) throw new Error('DATABASE_URL is not set');
  return url;
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => databaseOptions(databaseUrl()),
    }),
    AuthModule,
    HouseholdsModule,
    MembersModule,
    InvitesModule,
    StorageLocationsModule,
    ProductsModule,
    ProductCategoriesModule,
    StockModule,
    RemindersModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
