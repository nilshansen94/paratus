import { INestApplication } from '@nestjs/common';
import { toNodeHandler } from 'better-auth/node';
import { AUTH_BASE_PATH } from '../auth/better-auth';
import { BETTER_AUTH } from '../auth/auth.service';

export const API_PREFIX = 'api/v1';

/** Must run before `init()`/`listen()`: the better-auth handler is mounted ahead of Nest's body parsers. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  app.use(AUTH_BASE_PATH, toNodeHandler(app.get(BETTER_AUTH)));
}
