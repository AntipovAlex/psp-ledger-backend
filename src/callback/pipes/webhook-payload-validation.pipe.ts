import {
  BadRequestException,
  Inject,
  Injectable,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import type { Request } from 'express';
import {
  DtoConstructor,
  transformAndValidate,
} from '../../common/validation/dto-validation';
import { resolveProviderConfig } from '../registry/provider-registry';
import { WebhookChannel } from '../types/webhook-channel.type';

@Injectable({ scope: Scope.REQUEST })
export class WebhookPayloadValidationPipe implements PipeTransform {
  constructor(@Inject(REQUEST) private readonly request: Request) {}

  async transform(value: unknown): Promise<Record<string, unknown>> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new BadRequestException('Webhook payload must be a JSON object');
    }

    const channel = this.resolveChannel();
    const provider = this.resolveProvider();
    const { dtoClass } = resolveProviderConfig(channel, provider);

    const { dto, errorMessages } = await transformAndValidate(
      dtoClass as DtoConstructor,
      value,
    );

    if (errorMessages.length > 0) {
      throw new BadRequestException({
        message: 'Webhook payload validation failed',
        error: 'Bad Request',
        details: errorMessages,
      });
    }

    return dto as Record<string, unknown>;
  }

  private resolveChannel(): WebhookChannel {
    const path = this.request.path.toLowerCase();

    if (path.includes('/webhooks/psp/')) {
      return 'psp';
    }

    if (path.includes('/webhooks/gsp/')) {
      return 'gsp';
    }

    throw new BadRequestException(
      'Unable to resolve webhook channel from route',
    );
  }

  private resolveProvider(): string {
    const provider = this.request.params.provider;

    if (typeof provider !== 'string' || provider.length === 0) {
      throw new BadRequestException('Missing provider route parameter');
    }

    return provider;
  }
}
