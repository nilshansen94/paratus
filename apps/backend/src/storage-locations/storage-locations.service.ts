import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { StorageLocation } from '@paratus/shared';
import { MemberContext } from '../auth/auth-context';
import { isUniqueViolation } from '../common/db-errors';
import { lockHousehold } from '../households/household-locking';
import { moveBatch } from '../stock/batch-merge';
import { StockBatchEntity } from '../stock/stock-batch.entity';
import { StorageLocationEntity } from './storage-location.entity';

const toLocation = (entity: StorageLocationEntity): StorageLocation => ({
  id: entity.id,
  name: entity.name,
});

@Injectable()
export class StorageLocationsService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async list(user: MemberContext): Promise<StorageLocation[]> {
    const locations = await this.dataSource.manager.find(
      StorageLocationEntity,
      { where: { householdId: user.householdId }, order: { name: 'ASC' } },
    );
    return locations.map(toLocation);
  }

  async create(user: MemberContext, name: string): Promise<StorageLocation> {
    try {
      const location = await this.dataSource.manager.save(
        StorageLocationEntity,
        { householdId: user.householdId, name },
      );
      return toLocation(location);
    } catch (error) {
      throw this.mapDuplicate(error);
    }
  }

  async rename(
    user: MemberContext,
    id: string,
    name: string,
  ): Promise<StorageLocation> {
    const location = await this.dataSource.manager.findOneBy(
      StorageLocationEntity,
      { id, householdId: user.householdId },
    );
    if (!location) throw new NotFoundException();
    try {
      location.name = name;
      return toLocation(
        await this.dataSource.manager.save(StorageLocationEntity, location),
      );
    } catch (error) {
      throw this.mapDuplicate(error);
    }
  }

  /** Deleting a location that holds stock moves all of it to `targetLocationId` in one transaction. */
  async delete(
    user: MemberContext,
    id: string,
    targetLocationId: string | undefined,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await lockHousehold(manager, user.householdId);
      const locations = await manager.findBy(StorageLocationEntity, {
        householdId: user.householdId,
      });
      if (!locations.some((location) => location.id === id)) {
        throw new NotFoundException();
      }
      if (locations.length === 1) {
        throw new ConflictException(
          'The last storage location cannot be deleted',
        );
      }
      const batches = await manager.find(StockBatchEntity, {
        where: { householdId: user.householdId, locationId: id },
        lock: { mode: 'pessimistic_write' },
      });
      if (batches.length > 0) {
        if (!targetLocationId || targetLocationId === id) {
          throw new ConflictException(
            'A different target location is required to move the stock',
          );
        }
        if (!locations.some((location) => location.id === targetLocationId)) {
          throw new NotFoundException('Target location not found');
        }
        for (const batch of batches) {
          await moveBatch(manager, batch, targetLocationId);
        }
      }
      await manager.delete(StorageLocationEntity, { id });
    });
  }

  private mapDuplicate(error: unknown): unknown {
    return isUniqueViolation(error)
      ? new ConflictException('A storage location with this name exists')
      : error;
  }
}
