import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

import type { CategoryDto } from '@service-desk/shared';

export class CategoryResponseDto implements CategoryDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty({ description: 'SLA override in hours for tickets in this category.' })
  slaHours!: number;

  static from(category: { id: number; name: string; slaHours: number }): CategoryResponseDto {
    const dto = new CategoryResponseDto();
    dto.id = category.id;
    dto.name = category.name;
    dto.slaHours = category.slaHours;
    return dto;
  }
}

export class CreateCategoryDto {
  @ApiProperty({ example: 'Network' })
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;

  @ApiProperty({ example: 12, description: 'Resolution window in hours; must be positive.' })
  @IsInt()
  @Min(1)
  @Max(8760)
  slaHours!: number;
}

export class UpdateCategoryDto extends CreateCategoryDto {}
