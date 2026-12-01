import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import { toUserView, type NewUser, type UserRecord, type UserView } from './user.model.js';
import { USERS_REPOSITORY, type UsersRepository } from './users.repository.js';

/** Single facade over the users store for auth flows and assignment pickers. */
@Injectable()
export class UsersService {
  constructor(@Inject(USERS_REPOSITORY) private readonly users: UsersRepository) {}

  findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.findByEmail(email);
  }

  findById(id: number): Promise<UserRecord | null> {
    return this.users.findById(id);
  }

  create(user: NewUser): Promise<UserRecord> {
    return this.users.create(user);
  }

  getById(id: number): Promise<UserView> {
    return this.findOrFail(id).then((user) => toUserView(user));
  }

  async findOrFail(id: number) {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  listStaff(): Promise<UserView[]> {
    return this.users.listStaff().then((rows) => rows.map(toUserView));
  }
}
