import { type Role } from '@prisma/client';

/** A persisted user. Alias to the generated Prisma model. */
export type UserRecord = {
  id: number;
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
};

/** A user safe to return over HTTP. */
export interface UserView {
  id: number;
  email: string;
  name: string;
  role: Role;
  createdAt: Date;
}

export function toUserView(user: UserRecord): UserView {
  const { passwordHash: _hash, ...view } = user;
  return view;
}

/** New user payload before hashing; the repository stores `passwordHash`. */
export interface NewUser {
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
}
