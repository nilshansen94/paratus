import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { UserEntity } from '../auth/auth.entities';
import { HouseholdEntity, InviteEntity, MemberEntity } from '../households/household.entities';
import { ProductEntity } from '../products/product.entity';
import { ProductCategoryAssignmentEntity, ProductCategoryEntity } from '../product-categories/product-category.entities';
import { StockBatchEntity } from '../stock/stock-batch.entity';
import { StorageLocationEntity } from '../storage-locations/storage-location.entity';
import { InitialSchema1764000000000 } from './1764000000000-initial-schema';
import { BetterAuth1764100000000 } from './1764100000000-better-auth';
import { OpenFoodFactsDetails1764200000000 } from './1764200000000-open-food-facts-details';
import { ProductImageUrl1764300000000 } from './1764300000000-product-image-url';
import { ReminderPreferences1764400000000 } from './1764400000000-reminder-preferences';
import { ProductCategories1764500000000 } from './1764500000000-product-categories';
import { ProductAmount1764600000000 } from './1764600000000-product-amount';
import { ProductOverride1764700000000 } from './1764700000000-product-override';

/** Schema changes only via migrations; `synchronize` stays off. */
export function databaseOptions(url: string): TypeOrmModuleOptions {
  return {
    type: 'postgres',
    url,
    entities: [
      UserEntity,
      HouseholdEntity,
      MemberEntity,
      InviteEntity,
      StorageLocationEntity,
      ProductEntity,
      StockBatchEntity,
      ProductCategoryEntity,
      ProductCategoryAssignmentEntity,
    ],
    migrations: [
      InitialSchema1764000000000,
      BetterAuth1764100000000,
      OpenFoodFactsDetails1764200000000,
      ProductImageUrl1764300000000,
      ReminderPreferences1764400000000,
      ProductCategories1764500000000,
      ProductAmount1764600000000,
      ProductOverride1764700000000,
    ],
    migrationsRun: true,
    synchronize: false,
    logging: ['error', 'warn', 'migration'],
  };
}
