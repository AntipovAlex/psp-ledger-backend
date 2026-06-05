import { BadRequestException } from '@nestjs/common';
import type { DtoConstructor } from '../../common/validation/dto-validation';
import { AdyenWebhookDto } from '../dto/psp/adyen-webhook.dto';
import { StripeWebhookDto } from '../dto/psp/stripe-webhook.dto';
import { EvolutionWebhookDto } from '../dto/gsp/evolution-webhook.dto';
import { PragmaticWebhookDto } from '../dto/gsp/pragmatic-webhook.dto';
import { WebhookChannel } from '../types/webhook-channel.type';

interface ProviderConfig {
  dtoClass: DtoConstructor<object>;
  eventTypeField: string;
}

const PSP_PROVIDERS: Record<string, ProviderConfig> = {
  stripe: { dtoClass: StripeWebhookDto, eventTypeField: 'eventType' },
  adyen: { dtoClass: AdyenWebhookDto, eventTypeField: 'eventCode' },
};

const GSP_PROVIDERS: Record<string, ProviderConfig> = {
  evolution: { dtoClass: EvolutionWebhookDto, eventTypeField: 'eventType' },
  pragmatic: { dtoClass: PragmaticWebhookDto, eventTypeField: 'action' },
};

export function resolveProviderConfig(
  channel: WebhookChannel,
  provider: string,
): ProviderConfig {
  const normalized = provider.toLowerCase();
  const registry = channel === 'psp' ? PSP_PROVIDERS : GSP_PROVIDERS;
  const config = registry[normalized];

  if (!config) {
    const supported = Object.keys(registry).join(', ');
    throw new BadRequestException(
      `Unsupported ${channel} provider "${provider}". Supported: ${supported}`,
    );
  }

  return config;
}

export function extractEventType(
  channel: WebhookChannel,
  provider: string,
  payload: Record<string, unknown>,
): string {
  const { eventTypeField } = resolveProviderConfig(channel, provider);
  const eventType = payload[eventTypeField];

  if (typeof eventType !== 'string' || eventType.length === 0) {
    throw new BadRequestException(
      `Missing or invalid event type field "${eventTypeField}" in payload`,
    );
  }

  return eventType;
}
