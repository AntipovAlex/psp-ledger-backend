import 'dotenv/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/persistence/prisma.service';

describe('Tenant leakage', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const brandA = 'e2e-tenant-brandA';
  const brandB = 'e2e-tenant-brandB';
  const email = `tenant-leak-${Date.now()}@example.com`;
  const password = 'password123';
  const sharedIdempotencyKey = `tenant-leak-key-${Date.now()}`;

  let tokenBrandA: string;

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

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password, brandId: brandA })
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password, brandId: brandA })
      .expect(200);

    tokenBrandA = loginResponse.body.token;
  });

  afterAll(async () => {
    await prisma.session.deleteMany({
      where: { brandId: { in: [brandA, brandB] } },
    });
    await prisma.user.deleteMany({
      where: { email, brandId: brandA },
    });
    await prisma.idempotencyKey.deleteMany({
      where: { brandId: { in: [brandA, brandB] } },
    });
    await prisma.rawEvent.deleteMany({
      where: { brandId: { in: [brandA, brandB] } },
    });
    await app.close();
  });

  it('denies profile access when brandA session is used with brandB header', async () => {
    const response = await request(app.getHttpServer())
      .get('/profile/me')
      .set('Authorization', `Bearer ${tokenBrandA}`)
      .set('X-Brand-Id', brandB)
      .expect(403);

    expect(response.body).toMatchObject({
      statusCode: 403,
      error: 'Forbidden',
      correlationId: expect.any(String),
    });
    expect(response.body.message).toContain('brand');
  });

  it('does not share idempotency cache or RawEvent data across brands', async () => {
    const payload = {
      eventId: 'evt_tenant_1',
      eventType: 'payment_intent.succeeded',
      transactionId: 'tx_tenant_1',
      amount: 99,
      currency: 'USD',
      status: 'succeeded',
    };

    await request(app.getHttpServer())
      .post('/webhooks/psp/stripe')
      .set('X-Brand-Id', brandA)
      .set('X-Idempotency-Key', sharedIdempotencyKey)
      .send(payload)
      .expect(201);

    const brandARawEvents = await prisma.rawEvent.count({
      where: { brandId: brandA },
    });
    const brandBRawEventsBefore = await prisma.rawEvent.count({
      where: { brandId: brandB },
    });

    expect(brandARawEvents).toBe(1);
    expect(brandBRawEventsBefore).toBe(0);

    await request(app.getHttpServer())
      .post('/webhooks/psp/stripe')
      .set('X-Brand-Id', brandB)
      .set('X-Idempotency-Key', sharedIdempotencyKey)
      .send(payload)
      .expect(201);

    const brandARawEventsAfter = await prisma.rawEvent.count({
      where: { brandId: brandA },
    });
    const brandBRawEventsAfter = await prisma.rawEvent.count({
      where: { brandId: brandB },
    });

    expect(brandARawEventsAfter).toBe(1);
    expect(brandBRawEventsAfter).toBe(1);

    const brandAIdempotency = await prisma.idempotencyKey.findUnique({
      where: { key_brandId: { key: sharedIdempotencyKey, brandId: brandA } },
    });
    const brandBIdempotency = await prisma.idempotencyKey.findUnique({
      where: { key_brandId: { key: sharedIdempotencyKey, brandId: brandB } },
    });

    expect(brandAIdempotency).not.toBeNull();
    expect(brandBIdempotency).not.toBeNull();
    expect(brandAIdempotency?.brandId).toBe(brandA);
    expect(brandBIdempotency?.brandId).toBe(brandB);
  });
});
