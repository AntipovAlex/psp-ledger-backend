import { ApiProp } from '../../common/swagger/api-prop.decorator';
import {
  IsEmailField,
  IsRequired,
  IsStr,
} from '../../common/validation/validation.decorators';

export class LoginDto {
  @ApiProp({ example: 'user@example.com' })
  @IsEmailField()
  email: string;

  @ApiProp({ example: 'password123' })
  @IsStr()
  @IsRequired()
  password: string;

  @ApiProp({ example: 'brandA', description: 'Tenant identifier' })
  @IsStr()
  @IsRequired()
  brandId: string;
}
