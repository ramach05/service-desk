import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';

import { AuthService } from '../src/auth/auth.service.js';
import { UsersService } from '../src/users/users.service.js';
import { FakeUsersRepository } from './fake-users.repository.js';

const ACCESS_SECRET = 'test-access-secret';
const REFRESH_SECRET = 'test-refresh-secret';

const password = 'Passw0rd!';

function makeService(users: FakeUsersRepository): AuthService {
  return new AuthService(
    new UsersService(users),
    new JwtService({ secret: ACCESS_SECRET, signOptions: { expiresIn: '15m' } }),
    new JwtService({ secret: REFRESH_SECRET, signOptions: { expiresIn: '7d' } }),
  );
}

describe('AuthService', () => {
  let users: FakeUsersRepository;
  let auth: AuthService;

  beforeEach(() => {
    users = new FakeUsersRepository();
    auth = makeService(users);
  });

  describe('register', () => {
    it('creates a requester with a hashed password and a valid session', async () => {
      const session = await auth.register({ name: 'Eve', email: 'Eve@Example.com', password });

      expect(session.user.role).toBe(Role.requester);
      expect(session.user.email).toBe('eve@example.com');

      const stored = await users.findByEmail('eve@example.com');
      expect(stored?.passwordHash).not.toBe(password);
      expect(stored?.passwordHash).toMatch(/^\$2[aby]\$/);

      const access = await new JwtService({ secret: ACCESS_SECRET }).verifyAsync<{ typ: string }>(
        session.accessToken,
      );
      expect(access.typ).toBe('access');
    });

    it('rejects a duplicate email case-insensitively', async () => {
      await auth.register({ name: 'Eve', email: 'eve@example.com', password });
      await expect(auth.register({ name: 'Eva', email: 'EVE@example.com', password })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await auth.register({ name: 'Eve', email: 'eve@example.com', password });
    });

    it('issues tokens for correct credentials', async () => {
      const session = await auth.login({ email: 'eve@example.com', password });
      expect(session.accessToken).toBeTruthy();
      expect(session.refreshToken).toBeTruthy();
    });

    it('rejects wrong password and unknown email identically', async () => {
      await expect(auth.login({ email: 'eve@example.com', password: 'nope-nope' })).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(auth.login({ email: 'ghost@example.com', password })).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('rotates the pair for a valid refresh token', async () => {
      const first = await auth.register({ name: 'Eve', email: 'eve@example.com', password });
      const second = await auth.refresh(first.refreshToken);

      expect(second.accessToken).toBeTruthy();
      const payload = await new JwtService({ secret: REFRESH_SECRET }).verifyAsync<{
        sub: number;
        typ: string;
      }>(second.refreshToken);
      expect(payload.sub).toBe(first.user.id);
      expect(payload.typ).toBe('refresh');
    });

    it('rejects an access token used as refresh (type confusion)', async () => {
      const session = await auth.register({ name: 'Eve', email: 'eve@example.com', password });
      await expect(auth.refresh(session.accessToken)).rejects.toThrow(UnauthorizedException);
    });

    it('rejects garbage tokens', async () => {
      await expect(auth.refresh('not.a.jwt')).rejects.toThrow(UnauthorizedException);
    });

    it('rejects tokens for deleted accounts', async () => {
      const session = await auth.register({ name: 'Eve', email: 'eve@example.com', password });
      users.rows.delete(session.user.id);
      await expect(auth.refresh(session.refreshToken)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('me', () => {
    it('never leaks the password hash', async () => {
      const session = await auth.register({ name: 'Eve', email: 'eve@example.com', password });
      const stored = await users.findByEmail('eve@example.com');
      const me = await auth.me(session.user.id);
      expect(stored).toHaveProperty('passwordHash');
      expect(me).not.toHaveProperty('passwordHash');
    });

    it('rejects unknown users', async () => {
      await expect(auth.me(999)).rejects.toThrow(UnauthorizedException);
    });
  });
});
