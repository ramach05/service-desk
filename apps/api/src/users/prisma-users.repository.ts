import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service.js';
import type { NewUser, UserRecord } from './user.model.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class PrismaUsersRepository implements UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  findById(id: number): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(user: NewUser): Promise<UserRecord> {
    return this.prisma.user.create({
      data: { ...user, email: user.email.toLowerCase() },
    });
  }

  listStaff(): Promise<UserRecord[]> {
    return this.prisma.user.findMany({
      where: { role: { in: [Role.agent, Role.admin] } },
      orderBy: { name: 'asc' },
    });
  }
}
