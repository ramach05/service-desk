import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import 'reflect-metadata';
import { describe, expect, it } from 'vitest';

import { ROLES_KEY } from '../src/auth/decorators/roles.decorator.js';
import { RolesGuard } from '../src/auth/guards/roles.guard.js';

function httpContext(user: unknown): ExecutionContext {
  const handler = (): void => undefined;
  return {
    getType: () => 'http',
    getHandler: () => handler,
    getClass: () => RolesGuardSpec,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

class RolesGuardSpec {}

function withRoles(roles: Role[], user: unknown = { id: 1, role: Role.agent }): ExecutionContext {
  const handler = (): void => undefined;
  Reflect.defineMetadata(ROLES_KEY, roles, handler);
  return {
    getType: () => 'http',
    getHandler: () => handler,
    getClass: () => RolesGuardSpec,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('allows routes without a role requirement', () => {
    expect(guard.canActivate(httpContext({ id: 1, role: Role.requester }))).toBe(true);
  });

  it('allows the listed role', () => {
    expect(guard.canActivate(withRoles([Role.agent, Role.admin]))).toBe(true);
  });

  it('rejects a role outside the list', () => {
    expect(() => guard.canActivate(withRoles([Role.admin]))).toThrow(ForbiddenException);
  });

  it('rejects unauthenticated requests even with roles set', () => {
    expect(() => guard.canActivate(withRoles([Role.admin], undefined))).toThrow(ForbiddenException);
  });

  it('is a no-op for websocket contexts', () => {
    const ws = { getType: () => 'ws' } as unknown as ExecutionContext;
    expect(guard.canActivate(ws)).toBe(true);
  });
});
