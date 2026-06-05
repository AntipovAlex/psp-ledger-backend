import { Module } from '@nestjs/common';
import { WebhookPayloadValidationPipe } from './pipes/webhook-payload-validation.pipe';
import { WebhookService } from './webhook.service';
import { WebhooksController } from './webhooks.controller';

@Module({
  controllers: [WebhooksController],
  providers: [WebhookService, WebhookPayloadValidationPipe],
  exports: [WebhookService],
})
export class CallbackModule {}
