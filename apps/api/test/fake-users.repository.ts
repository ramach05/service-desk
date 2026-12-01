import { Role } from '@prisma/client';

import type { NewUser, UserRecord } from '../src/users/user.model.js';
import { UsersRepository } from '../src/users/users.repository.js';

export class FakeUsersRepository extends UsersRepository {
  readonly rows = new Map<number, UserRecord>();
  private seq = 1;

  constructor(...seed: UserRecord[]) {
    super();
    for (const user of seed) {
      this.rows.set(user.id, user);
      this.seq = Math.max(this.seq, user.id + 1);
    }
  }

  override async findByEmail(email: string): Promise<UserRecord | null> {
    const needle = email.toLowerCase();
    return this.rows.get([...this.rows.keys()].find((id) => this.rows.get(id)!.email === needle) ?? -1) ?? null;
  }

  override async findById(id: number): Promise<UserRecord | null> {
    return this.rows.get(id) ?? null;
  }

  override async create(user: NewUser): Promise<UserRecord> {
    const record: UserRecord = { id: this.seq++, createdAt: new Date(), ...user, email: user.email.toLowerCase() };
    this.rows.set(record.id, record);
    return record;
  }

  override async listStaff(): Promise<UserRecord[]> {
    return [...this.rows.values()].filter((u) => u.role !== Role.requester);
  }
}

export function userFixture(overrides: Partial<UserRecord> & { id: number }): UserRecord {
  return {
    email: `user${overrides.id}@example.com`,
    name: `User ${overrides.id}`,
    passwordHash: '',
    role: Role.requester,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}
