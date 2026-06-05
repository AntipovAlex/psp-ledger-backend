import { ApiProp } from '../../../common/swagger/api-prop.decorator';
import { IsNum, IsStr } from '../../../common/validation/validation.decorators';

export class StripeWebhookDto {
  @ApiProp({ example: 'evt_1' })
  @IsStr()
  eventId: string;

  @ApiProp({ example: 'payment_intent.succeeded' })
  @IsStr()
  eventType: string;

  @ApiProp({ example: 'tx_1' })
  @IsStr()
  transactionId: string;

  @ApiProp({ example: 100 })
  @IsNum()
  amount: number;

  @ApiProp({ example: 'USD' })
  @IsStr()
  currency: string;

  @ApiProp({ example: 'succeeded' })
  @IsStr()
  status: string;
}
