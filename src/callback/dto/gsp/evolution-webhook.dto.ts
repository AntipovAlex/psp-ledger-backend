import { Expose } from 'class-transformer';
import { ApiProp } from '../../../common/swagger/api-prop.decorator';
import { IsNum, IsStr } from '../../../common/validation/validation.decorators';

export class EvolutionWebhookDto {
  @ApiProp({ example: 'game1' })
  @IsStr()
  gameId: string;

  @ApiProp({ example: 'round-42' })
  @IsStr()
  roundId: string;

  @ApiProp({ example: 'player-7' })
  @IsStr()
  playerId: string;

  @ApiProp({
    name: 'type',
    example: 'bet',
    description: 'Event type, e.g. bet, win, cancel',
  })
  @Expose({ name: 'type' })
  @IsStr()
  eventType: string;

  @ApiProp({ example: 50 })
  @IsNum()
  amount: number;

  @ApiProp({ example: 'EUR' })
  @IsStr()
  currency: string;
}
