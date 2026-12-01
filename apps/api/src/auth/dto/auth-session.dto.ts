import { ApiProperty } from '@nestjs/swagger';

import { UserResponseDto } from '../../users/dto/user-response.dto.js';

/** Short-lived bearer token plus the profile it authenticates. */
export class AuthSessionDto {
  @ApiProperty({ description: 'Short-lived bearer token for the REST and WebSocket APIs.' })
  accessToken!: string;

  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;
}
