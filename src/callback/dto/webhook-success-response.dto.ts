import { ApiProperty } from '@nestjs/swagger';

export class WebhookSuccessResponseDto {
  @ApiProperty({ example: true })
  success: boolean;
}
