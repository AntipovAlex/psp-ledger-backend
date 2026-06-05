import { ApiProp } from '../../common/swagger/api-prop.decorator';

export class UserResponseDto {
  @ApiProp({
    example: '3cf703dc-78af-4ae5-8b16-e92e3d25e4ed',
    format: 'uuid',
  })
  id: string;

  @ApiProp({ example: 'user@example.com' })
  email: string;

  @ApiProp({ example: 'brandA', description: 'Tenant identifier' })
  brandId: string;

  @ApiProp({ example: '2026-06-05T12:15:28.234Z', format: 'date-time' })
  createdAt: Date;
}
