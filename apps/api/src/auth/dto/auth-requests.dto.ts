import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, MaxLength, MinLength } from 'class-validator';

import type { RegisterInput } from '@service-desk/shared';

export class LoginDto {
  @ApiProperty({ example: 'eve@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Passw0rd!' })
  @IsString()
  @MinLength(1)
  password!: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Eve Requester' })
  @IsString()
  @Length(2, 60)
  name!: string;

  @ApiProperty({ example: 'eve@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Passw0rd!' })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}

export function toRegisterInput(dto: RegisterDto): RegisterInput {
  return { name: dto.name, email: dto.email, password: dto.password };
}
