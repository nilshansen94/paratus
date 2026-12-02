import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { SessionEntity, UserEntity } from '../auth/auth.entities';
import { HouseholdEntity, InviteEntity, MemberEntity } from '../households/household.entities';
import { ProductEntity } from '../products/product.entity';
import { StockBatchEntity } from '../stock/stock-batch.entity';
import { StorageLocationEntity } from '../storage-locations/storage-location.entity';
import { InitialSchema1764000000000 } from './1764000000000-initial-schema';

/** Schema changes only via migrations; `synchronize` stays off. */
export function databaseOptions(url: string): TypeOrmModuleOptions {
  return {
    type: 'postgres',
    url,
    entities: [
      UserEntity,
      SessionEntity,
      HouseholdEntity,
      MemberEntity,
      InviteEntity,
      StorageLocationEntity,
      ProductEntity,
      StockBatchEntity,
    ],
    migrations: [InitialSchema1764000000000],
    migrationsRun: true,
    synchronize: false,
    logging: ['error', 'warn', 'migration'],
  };
}
