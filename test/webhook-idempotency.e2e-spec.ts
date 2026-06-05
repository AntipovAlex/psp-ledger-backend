import 'dotenv/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/persistence/prisma.service';

describe('Webhook idempotency (integration)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const brandId = 'e2e-idempotency-brand';
  const idempotencyKey = `e2e-idempotency-${Date.now()}`;
  const stripePayload = {
    eventId: 'evt_e2e_1',
    eventType: 'payment_intent.succeeded',
    transactionId: 'tx_e2e_1',
    amount: 250,
    currency: 'USD',
    status: 'succeeded',
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.idempotencyKey.deleteMany({ where: { brandId } });
    await prisma.rawEvent.deleteMany({ where: { brandId } });
    await app.close();
  });

  it('creates one RawEvent on first request and replays cached response on duplicate', async () => {
    const first = await request(app.getHttpServer())
      .post('/webhooks/psp/stripe')
      .set('X-Brand-Id', brandId)
      .set('X-Idempotency-Key', idempotencyKey)
      .send(stripePayload)
      .expect(201);

    expect(first.body).toEqual({ success: true });

    const rawEventsAfterFirst = await prisma.rawEvent.count({
      where: { brandId, provider: 'psp/stripe' },
    });
    const idempotencyAfterFirst = await prisma.idempotencyKey.count({
      where: { brandId, key: idempotencyKey },
    });

    expect(rawEventsAfterFirst).toBe(1);
    expect(idempotencyAfterFirst).toBe(1);

    const second = await request(app.getHttpServer())
      .post('/webhooks/psp/stripe')
      .set('X-Brand-Id', brandId)
      .set('X-Idempotency-Key', idempotencyKey)
      .send(stripePayload)
      .expect(201);

    expect(second.body).toEqual({ success: true });

    const rawEventsAfterSecond = await prisma.rawEvent.count({
      where: { brandId, provider: 'psp/stripe' },
    });
    const idempotencyAfterSecond = await prisma.idempotencyKey.count({
      where: { brandId, key: idempotencyKey },
    });

    expect(rawEventsAfterSecond).toBe(1);
    expect(idempotencyAfterSecond).toBe(1);
  });
});
