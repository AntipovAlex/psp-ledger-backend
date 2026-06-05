import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseDto {
  @ApiProperty({
    example: 'e366b2b2-1442-4988-9915-b1cb04d118f1',
    description: 'Opaque session token (UUID)',
  })
  token: string;

  @ApiProperty({
    example: '2026-06-12T12:15:28.234Z',
    format: 'date-time',
  })
  expiresAt: string;
}
