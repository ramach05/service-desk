import type { Category } from '@prisma/client';

/** Storage port for ticket categories. */
export abstract class CategoriesRepository {
  abstract list(): Promise<Category[]>;
  abstract findById(id: number): Promise<Category | null>;
  abstract findByName(name: string): Promise<Category | null>;
  abstract create(name: string, slaHours: number, createdBy: number): Promise<Category>;
  abstract update(id: number, name: string, slaHours: number): Promise<Category | null>;
  abstract delete(id: number): Promise<boolean>;
}

export const CATEGORIES_REPOSITORY = 'CATEGORIES_REPOSITORY';
