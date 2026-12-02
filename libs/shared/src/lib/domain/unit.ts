import { z } from 'zod';

export const UNITS = ['g', 'kg', 'ml', 'l', 'pack'] as const;
export const unitSchema = z.enum(UNITS);
export type Unit = z.infer<typeof unitSchema>;
