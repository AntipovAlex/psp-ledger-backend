import {
  Body,
  Controller,
  Headers,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  BRAND_ID_HEADER,
  IDEMPOTENCY_KEY_HEADER,
} from '../common/constants/http-headers';
import { ErrorResponseDto } from '../common/swagger/error-response.dto';
import { WebhookSuccessResponseDto } from './dto/webhook-success-response.dto';
import { WebhookPayloadValidationPipe } from './pipes/webhook-payload-validation.pipe';
import { WebhookService } from './webhook.service';

@ApiTags('Webhooks')
@ApiSecurity('brandId')
@ApiSecurity('idempotencyKey')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhookService: WebhookService) {}

  @Post('psp/:provider')
  @ApiOperation({
    summary: 'Ingest a PSP provider callback',
    description:
      'Stores the raw payload in RawEvent (Outbox, status PENDING). ' +
      'Does not mutate balances. Idempotent per (X-Idempotency-Key, X-Brand-Id). ' +
      'Supported providers: stripe, adyen.',
  })
  @ApiParam({
    name: 'provider',
    enum: ['stripe', 'adyen'],
    example: 'stripe',
  })
  @ApiHeader({
    name: 'X-Brand-Id',
    description: 'Tenant identifier',
    required: true,
    example: 'brandA',
  })
  @ApiHeader({
    name: 'X-Idempotency-Key',
    description: 'Unique callback idempotency key within the brand',
    required: true,
    example: 'psp-callback-key-001',
  })
  @ApiBody({
    description: 'Provider-specific payload contract',
    schema: {
      oneOf: [
        { $ref: '#/components/schemas/StripeWebhookDto' },
        { $ref: '#/components/schemas/AdyenWebhookDto' },
      ],
    },
    examples: {
      stripe: {
        summary: 'Stripe payment event',
        value: {
          eventId: 'evt_1',
          eventType: 'payment_intent.succeeded',
          transactionId: 'tx_1',
          amount: 100,
          currency: 'USD',
          status: 'succeeded',
        },
      },
      adyen: {
        summary: 'Adyen notification',
        value: {
          pspReference: 'PSP_REF_123',
          eventCode: 'AUTHORISATION',
          amount: 100,
          currency: 'EUR',
          merchantReference: 'ORDER-42',
        },
      },
    },
  })
  @ApiCreatedResponse({
    type: WebhookSuccessResponseDto,
    description: 'Accepted (new or idempotent replay)',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Missing headers, unknown provider, or invalid payload',
  })
  async handlePspWebhook(
    @Param('provider') provider: string,
    @Headers(BRAND_ID_HEADER) brandId: string,
    @Headers(IDEMPOTENCY_KEY_HEADER) idempotencyKey: string,
    @Body(WebhookPayloadValidationPipe) payload: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.webhookService.process({
      channel: 'psp',
      provider,
      brandId,
      idempotencyKey,
      payload,
    });

    res.status(result.statusCode);
    return result.body;
  }

  @Post('gsp/:provider')
  @ApiOperation({
    summary: 'Ingest a GSP provider callback',
    description:
      'Stores the raw payload in RawEvent (Outbox, status PENDING). ' +
      'Does not mutate balances. Idempotent per (X-Idempotency-Key, X-Brand-Id). ' +
      'Supported providers: evolution, pragmatic.',
  })
  @ApiParam({
    name: 'provider',
    enum: ['evolution', 'pragmatic'],
    example: 'evolution',
  })
  @ApiHeader({
    name: 'X-Brand-Id',
    description: 'Tenant identifier',
    required: true,
    example: 'brandB',
  })
  @ApiHeader({
    name: 'X-Idempotency-Key',
    description: 'Unique callback idempotency key within the brand',
    required: true,
    example: 'gsp-callback-key-001',
  })
  @ApiBody({
    description: 'Provider-specific payload contract',
    schema: {
      oneOf: [
        { $ref: '#/components/schemas/EvolutionWebhookDto' },
        { $ref: '#/components/schemas/PragmaticWebhookDto' },
      ],
    },
    examples: {
      evolution: {
        summary: 'Evolution gaming event',
        value: {
          gameId: 'game1',
          roundId: 'round-42',
          playerId: 'player-7',
          type: 'bet',
          amount: 50,
          currency: 'EUR',
        },
      },
      pragmatic: {
        summary: 'Pragmatic Play event',
        value: {
          sessionId: 'sess-abc',
          gameRound: 'round-99',
          userId: 'user-12',
          action: 'bet',
          amount: 25,
          currency: 'USD',
        },
      },
    },
  })
  @ApiCreatedResponse({
    type: WebhookSuccessResponseDto,
    description: 'Accepted (new or idempotent replay)',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Missing headers, unknown provider, or invalid payload',
  })
  async handleGspWebhook(
    @Param('provider') provider: string,
    @Headers(BRAND_ID_HEADER) brandId: string,
    @Headers(IDEMPOTENCY_KEY_HEADER) idempotencyKey: string,
    @Body(WebhookPayloadValidationPipe) payload: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.webhookService.process({
      channel: 'gsp',
      provider,
      brandId,
      idempotencyKey,
      payload,
    });

    res.status(result.statusCode);
    return result.body;
  }
}
