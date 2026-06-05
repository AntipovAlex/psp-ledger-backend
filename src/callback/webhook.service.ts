import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AppLoggerService } from '../common/logging/app-logger.service';
import { PrismaService } from '../persistence/prisma.service';
import { extractEventType } from './registry/provider-registry';
import {
  WebhookProcessInput,
  WebhookProcessResult,
} from './types/webhook-channel.type';

const SUCCESS_RESPONSE = { success: true } as const;
const SUCCESS_STATUS = 201;

@Injectable()
export class WebhookService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: AppLoggerService,
  ) {
    this.logger.setContext(WebhookService.name);
  }

  async process(input: WebhookProcessInput): Promise<WebhookProcessResult> {
    this.assertRequiredHeaders(input.brandId, input.idempotencyKey);

    const targetAction = `${input.channel}:${input.provider.toLowerCase()}`;

    const existing = await this.prisma.idempotencyKey.findUnique({
      where: {
        key_brandId: {
          key: input.idempotencyKey,
          brandId: input.brandId,
        },
      },
    });

    if (existing) {
      this.logger.log(
        `Idempotent replay for key=${input.idempotencyKey} brandId=${input.brandId}`,
      );

      return {
        statusCode: existing.responseStatus,
        body: existing.responseBody as { success: boolean },
        cached: true,
      };
    }

    const eventType = extractEventType(
      input.channel,
      input.provider,
      input.payload,
    );

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.rawEvent.create({
          data: {
            provider: `${input.channel}/${input.provider.toLowerCase()}`,
            type: eventType,
            payload: input.payload as Prisma.InputJsonValue,
            status: 'PENDING',
            brandId: input.brandId,
          },
        });

        await tx.idempotencyKey.create({
          data: {
            key: input.idempotencyKey,
            targetAction,
            responseStatus: SUCCESS_STATUS,
            responseBody: SUCCESS_RESPONSE,
            brandId: input.brandId,
          },
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const replay = await this.prisma.idempotencyKey.findUnique({
          where: {
            key_brandId: {
              key: input.idempotencyKey,
              brandId: input.brandId,
            },
          },
        });

        if (replay) {
          this.logger.log(
            `Idempotent replay after race for key=${input.idempotencyKey}`,
          );
          return {
            statusCode: replay.responseStatus,
            body: replay.responseBody as { success: boolean },
            cached: true,
          };
        }
      }

      throw error;
    }

    this.logger.log(
      `Webhook accepted: channel=${input.channel} provider=${input.provider} type=${eventType} brandId=${input.brandId}`,
    );

    return {
      statusCode: SUCCESS_STATUS,
      body: SUCCESS_RESPONSE,
      cached: false,
    };
  }

  private assertRequiredHeaders(
    brandId: string | undefined,
    idempotencyKey: string | undefined,
  ): void {
    if (!brandId) {
      throw new BadRequestException('Missing X-Brand-Id header');
    }

    if (!idempotencyKey) {
      throw new BadRequestException('Missing X-Idempotency-Key header');
    }
  }
}
