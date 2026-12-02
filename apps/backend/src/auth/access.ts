import { SetMetadata } from '@nestjs/common';

/**
 * Required access level of a route:
 * `public` no authentication, `user` any signed-in user, `member` household member (default), `admin` household admin.
 */
export type AccessLevel = 'public' | 'user' | 'member' | 'admin';

export const ACCESS_KEY = 'access';
export const Access = (level: AccessLevel) => SetMetadata(ACCESS_KEY, level);
