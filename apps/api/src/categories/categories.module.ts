import { Module } from '@nestjs/common';

import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { CATEGORIES_REPOSITORY } from './categories.repository.js';
import { PrismaCategoriesRepository } from './prisma-categories.repository.js';

@Module({
  controllers: [CategoriesController],
  providers: [CategoriesService, { provide: CATEGORIES_REPOSITORY, useClass: PrismaCategoriesRepository }],
  exports: [CategoriesService],
})
export class CategoriesModule {}
