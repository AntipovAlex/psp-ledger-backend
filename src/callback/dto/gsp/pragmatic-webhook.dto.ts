import { ApiProp } from '../../../common/swagger/api-prop.decorator';
import { IsNum, IsStr } from '../../../common/validation/validation.decorators';

export class PragmaticWebhookDto {
  @ApiProp({ example: 'sess-abc' })
  @IsStr()
  sessionId: string;

  @ApiProp({ example: 'round-99' })
  @IsStr()
  gameRound: string;

  @ApiProp({ example: 'user-12' })
  @IsStr()
  userId: string;

  @ApiProp({ example: 'bet' })
  @IsStr()
  action: string;

  @ApiProp({ example: 25 })
  @IsNum()
  amount: number;

  @ApiProp({ example: 'USD' })
  @IsStr()
  currency: string;
}
