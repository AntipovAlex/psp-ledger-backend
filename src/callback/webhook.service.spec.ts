import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppLoggerService } from '../common/logging/app-logger.service';
import { PrismaService } from '../persistence/prisma.service';
import { WebhookProcessInput } from './types/webhook-channel.type';
import { WebhookService } from './webhook.service';

describe('WebhookService (use-case / business logic)', () => {
  let service: WebhookService;

  const rawEventCreate = jest.fn();
  const idempotencyKeyCreate = jest.fn();
  const idempotencyKeyFindUnique = jest.fn();
  const userUpdate = jest.fn();
  const userCreate = jest.fn();
  const executeRaw = jest.fn();

  const prismaMock = {
    idempotencyKey: {
      findUnique: idempotencyKeyFindUnique,
      create: idempotencyKeyCreate,
    },
    rawEvent: {
      create: rawEventCreate,
    },
    user: {
      update: userUpdate,
      create: userCreate,
    },
    $executeRaw: executeRaw,
    $transaction: jest.fn(),
  };

  const loggerMock = {
    setContext: jest.fn(),
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    verbose: jest.fn(),
    fatal: jest.fn(),
  };

  const validInput = {
    channel: 'psp' as const,
    provider: 'stripe',
    brandId: 'brandA',
    idempotencyKey: 'unit-test-key',
    payload: {
      eventId: 'evt_1',
      eventType: 'payment_intent.succeeded',
      transactionId: 'tx_1',
      amount: 100,
      currency: 'USD',
      status: 'succeeded',
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    idempotencyKeyFindUnique.mockResolvedValue(null);
    rawEventCreate.mockResolvedValue({ id: 'raw-event-id' });
    idempotencyKeyCreate.mockResolvedValue({ key: validInput.idempotencyKey });

    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof prismaMock) => Promise<void>) => {
        await callback({
          rawEvent: { create: rawEventCreate },
          idempotencyKey: { create: idempotencyKeyCreate },
        } as never);
      },
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AppLoggerService, useValue: loggerMock },
      ],
    }).compile();

    service = module.get(WebhookService);
  });

  it('persists RawEvent with PENDING status and does not mutate user balance', async () => {
    const result = await service.process(validInput);

    expect(result).toEqual({
      statusCode: 201,
      body: { success: true },
      cached: false,
    });

    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(rawEventCreate).toHaveBeenCalledWith({
      data: {
        provider: 'psp/stripe',
        type: 'payment_intent.succeeded',
        payload: validInput.payload,
        status: 'PENDING',
        brandId: 'brandA',
      },
    });
    expect(idempotencyKeyCreate).toHaveBeenCalledWith({
      data: {
        key: 'unit-test-key',
        targetAction: 'psp:stripe',
        responseStatus: 201,
        responseBody: { success: true },
        brandId: 'brandA',
      },
    });

    expect(userUpdate).not.toHaveBeenCalled();
    expect(userCreate).not.toHaveBeenCalled();
    expect(executeRaw).not.toHaveBeenCalled();
  });

  it('returns cached response without creating a new RawEvent', async () => {
    idempotencyKeyFindUnique.mockResolvedValue({
      key: validInput.idempotencyKey,
      brandId: validInput.brandId,
      responseStatus: 201,
      responseBody: { success: true },
    });

    const result = await service.process(validInput);

    expect(result.cached).toBe(true);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
    expect(rawEventCreate).not.toHaveBeenCalled();
    expect(userUpdate).not.toHaveBeenCalled();
  });

  it('rejects requests without required tenant headers', async () => {
    await expect(
      service.process({
        ...validInput,
        brandId: undefined,
      } as unknown as WebhookProcessInput),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.process({
        ...validInput,
        idempotencyKey: undefined,
      } as unknown as WebhookProcessInput),
    ).rejects.toThrow(BadRequestException);
  });
});
