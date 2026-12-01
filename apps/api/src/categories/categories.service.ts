import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Category } from '@prisma/client';

import { CATEGORIES_REPOSITORY, type CategoriesRepository } from './categories.repository.js';

/** Category catalog: read by everyone authenticated, edited by admins. */
@Injectable()
export class CategoriesService {
  constructor(@Inject(CATEGORIES_REPOSITORY) private readonly categories: CategoriesRepository) {}

  list(): Promise<Category[]> {
    return this.categories.list();
  }

  create(name: string, slaHours: number, createdBy: number): Promise<Category> {
    return this.categories.create(name, slaHours, createdBy).catch((error: unknown) => {
      if (isUniqueViolation(error)) throw new ConflictException('Category name is already taken');
      throw error;
    });
  }

  async update(id: number, name: string, slaHours: number): Promise<Category> {
    const updated = await this.categories.update(id, name, slaHours).catch((error: unknown) => {
      if (isUniqueViolation(error)) throw new ConflictException('Category name is already taken');
      throw error;
    });
    if (!updated) throw new NotFoundException(`Category ${id} not found`);
    return updated;
  }

  async remove(id: number): Promise<void> {
    const deleted = await this.categories.delete(id);
    if (!deleted) throw new NotFoundException(`Category ${id} not found`);
  }

  /** Resolves an optional id from ticket input; unknown ids are a client mistake. */
  async resolve(id: number | null | undefined): Promise<Category | null> {
    if (id === null || id === undefined) return null;
    const category = await this.categories.findById(id);
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    return category;
  }
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}
