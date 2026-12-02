import { EntityManager } from 'typeorm';
import { HouseholdEntity, MemberEntity } from './household.entities';

/**
 * Locks the household row so concurrent membership changes are serialized.
 * @returns the members of the household after acquiring the lock.
 */
export async function lockHousehold(
  manager: EntityManager,
  householdId: string,
): Promise<MemberEntity[]> {
  await manager.findOne(HouseholdEntity, {
    where: { id: householdId },
    lock: { mode: 'pessimistic_write' },
  });
  return manager.find(MemberEntity, { where: { householdId } });
}
