import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AdyenWebhookDto } from '../../callback/dto/psp/adyen-webhook.dto';
import { StripeWebhookDto } from '../../callback/dto/psp/stripe-webhook.dto';
import { EvolutionWebhookDto } from '../../callback/dto/gsp/evolution-webhook.dto';
import { PragmaticWebhookDto } from '../../callback/dto/gsp/pragmatic-webhook.dto';
import { WebhookSuccessResponseDto } from '../../callback/dto/webhook-success-response.dto';
import { LoginResponseDto } from '../../identity/dto/login-response.dto';
import { LoginDto } from '../../identity/dto/login.dto';
import { RegisterDto } from '../../identity/dto/register.dto';
import { RegisterResponseDto } from '../../identity/dto/register-response.dto';
import { ProfileResponseDto } from '../../identity/dto/profile-response.dto';
import {
  BRAND_ID_HEADER,
  IDEMPOTENCY_KEY_HEADER,
} from '../constants/http-headers';
import { ErrorResponseDto } from './error-response.dto';

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('PSP Ledger Backend')
    .setDescription(
      'MVP backend for PSP/GSP webhook ingestion, multi-tenant identity, and ledger outbox.',
    )
    .setVersion('0.1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'UUID',
        description: 'Session token returned by POST /auth/login',
      },
      'session',
    )
    .addApiKey(
      {
        type: 'apiKey',
        in: 'header',
        name: BRAND_ID_HEADER,
        description: 'Tenant identifier. Required for auth and webhooks.',
      },
      'brandId',
    )
    .addApiKey(
      {
        type: 'apiKey',
        in: 'header',
        name: IDEMPOTENCY_KEY_HEADER,
        description: 'Unique callback/transaction idempotency key per brand.',
      },
      'idempotencyKey',
    )
    .addTag('Auth', 'Registration and session-based login')
    .addTag('Profile', 'Authenticated user profile')
    .addTag('Webhooks', 'PSP and GSP provider callbacks (Outbox ingestion)')
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [
      RegisterDto,
      LoginDto,
      RegisterResponseDto,
      LoginResponseDto,
      ProfileResponseDto,
      ErrorResponseDto,
      StripeWebhookDto,
      AdyenWebhookDto,
      EvolutionWebhookDto,
      PragmaticWebhookDto,
      WebhookSuccessResponseDto,
    ],
  });

  SwaggerModule.setup('api', app, document, {
    jsonDocumentUrl: 'api-json',
  });
}
