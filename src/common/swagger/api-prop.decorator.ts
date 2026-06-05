import { ApiProperty } from '@nestjs/swagger';
import type { ApiPropertyOptions } from '@nestjs/swagger';

export function ApiProp(options?: ApiPropertyOptions): PropertyDecorator {
  return ApiProperty(options);
}
