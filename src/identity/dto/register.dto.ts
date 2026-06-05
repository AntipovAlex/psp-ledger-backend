import { ApiProp } from '../../common/swagger/api-prop.decorator';
import {
  IsEmailField,
  IsRequired,
  IsStr,
  MinStrLen,
} from '../../common/validation/validation.decorators';

export class RegisterDto {
  @ApiProp({ example: 'user@example.com' })
  @IsEmailField()
  email: string;

  @ApiProp({ example: 'password123', minLength: 8 })
  @IsStr()
  @MinStrLen(8)
  password: string;

  @ApiProp({ example: 'brandA', description: 'Tenant identifier' })
  @IsStr()
  @IsRequired()
  brandId: string;
}
