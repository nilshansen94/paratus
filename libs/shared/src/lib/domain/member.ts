import { z } from 'zod';
import { roleSchema } from './role';

export const memberSchema = z.object({
  id: z.uuid(),
  displayName: z.string().trim().min(1),
  role: roleSchema,
});
export type Member = z.infer<typeof memberSchema>;
