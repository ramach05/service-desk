import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

import type { UserDto } from '@service-desk/shared';

import type { UserView } from '../user.model.js';

/** Authenticated user payload returned by auth and users endpoints. */
export class UserResponseDto implements UserDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: Role })
  role!: Role;

  @ApiProperty()
  createdAt!: string;

  static from(view: UserView): UserResponseDto {
    const dto = new UserResponseDto();
    dto.id = view.id;
    dto.email = view.email;
    dto.name = view.name;
    dto.role = view.role;
    dto.createdAt = view.createdAt.toISOString();
    return dto;
  }
}
