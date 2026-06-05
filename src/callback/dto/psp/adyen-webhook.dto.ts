import { ApiProp } from '../../../common/swagger/api-prop.decorator';
import { IsNum, IsStr } from '../../../common/validation/validation.decorators';

export class AdyenWebhookDto {
  @ApiProp({ example: 'PSP_REF_123' })
  @IsStr()
  pspReference: string;

  @ApiProp({ example: 'AUTHORISATION' })
  @IsStr()
  eventCode: string;

  @ApiProp({ example: 100 })
  @IsNum()
  amount: number;

  @ApiProp({ example: 'EUR' })
  @IsStr()
  currency: string;

  @ApiProp({ example: 'ORDER-42' })
  @IsStr()
  merchantReference: string;
}
