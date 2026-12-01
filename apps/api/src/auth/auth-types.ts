import type { Role } from '@prisma/client';

/** Authenticated principal attached to every authorized request. */
export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: Role;
}

/** Shape of both token kinds; `typ` prevents refresh tokens being replayed as access. */
export interface JwtPayload {
  sub: number;
  email: string;
  name: string;
  role: Role;
  typ: 'access' | 'refresh';
}
