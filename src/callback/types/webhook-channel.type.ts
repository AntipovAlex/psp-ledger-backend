export type WebhookChannel = 'psp' | 'gsp';

export interface WebhookProcessInput {
  channel: WebhookChannel;
  provider: string;
  brandId: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
}

export interface WebhookProcessResult {
  statusCode: number;
  body: { success: boolean };
  cached: boolean;
}
