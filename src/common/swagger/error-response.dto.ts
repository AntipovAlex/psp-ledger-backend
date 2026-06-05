import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Validation failed' })
  message: string | string[];

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiProperty({
    example: '6e85d401-3f85-4fba-b2c6-34795d6216d8',
    description: 'Request correlation ID for tracing',
  })
  correlationId: string;

  @ApiPropertyOptional({
    example: ['email must be an email'],
    description: 'Validation error details when applicable',
  })
  details?: string[];
}
