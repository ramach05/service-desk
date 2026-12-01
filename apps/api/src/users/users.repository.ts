import type { NewUser, UserRecord } from './user.model.js';

/**
 * Storage port for users. Services depend on this abstraction;
 * `PrismaUsersRepository` implements it, unit tests use an in-memory fake.
 */
export abstract class UsersRepository {
  abstract findByEmail(email: string): Promise<UserRecord | null>;
  abstract findById(id: number): Promise<UserRecord | null>;
  abstract create(user: NewUser): Promise<UserRecord>;
  abstract listStaff(): Promise<UserRecord[]>;
}

export const USERS_REPOSITORY = 'USERS_REPOSITORY';
