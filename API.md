# API Reference (curl examples)

Base URL: `http://localhost:3000`

OpenAPI (Swagger UI): [http://localhost:3000/api](http://localhost:3000/api)

All error responses follow this shape:

```json
{
  "statusCode": 400,
  "message": "Human-readable message",
  "error": "Bad Request",
  "correlationId": "uuid"
}
```

---

## Auth

### Register

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "brandId": "brandA"
  }'
```

**Response `201`:**

```json
{
  "user": {
    "id": "3cf703dc-78af-4ae5-8b16-e92e3d25e4ed",
    "email": "user@example.com",
    "brandId": "brandA",
    "createdAt": "2026-06-05T12:15:28.234Z"
  }
}
```

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "brandId": "brandA"
  }'
```

**Response `200`:**

```json
{
  "token": "e366b2b2-1442-4988-9915-b1cb04d118f1",
  "expiresAt": "2026-06-12T12:15:28.234Z"
}
```

Save the `token` for authenticated requests.

---

## Profile

### Get current user

Requires session token **and** matching tenant header.

```bash
TOKEN="e366b2b2-1442-4988-9915-b1cb04d118f1"

curl http://localhost:3000/profile/me \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "X-Brand-Id: brandA"
```

**Response `200`:**

```json
{
  "user": {
    "id": "3cf703dc-78af-4ae5-8b16-e92e3d25e4ed",
    "email": "user@example.com",
    "brandId": "brandA",
    "createdAt": "2026-06-05T12:15:28.234Z"
  }
}
```

**Tenant mismatch `403`:** using `X-Brand-Id: brandB` with a `brandA` session returns `403 Forbidden`.

---

## Webhooks

Webhooks do **not** update balances directly. They persist raw payloads to the Outbox (`RawEvent`, status `PENDING`) and are idempotent per `(X-Idempotency-Key, X-Brand-Id)`.

Required headers for every webhook:

| Header | Description |
|---|---|
| `X-Brand-Id` | Tenant identifier |
| `X-Idempotency-Key` | Unique callback/transaction key within the brand |

### PSP — Stripe

```bash
curl -X POST http://localhost:3000/webhooks/psp/stripe \
  -H "Content-Type: application/json" \
  -H "X-Brand-Id: brandA" \
  -H "X-Idempotency-Key: psp-stripe-key-001" \
  -d '{
    "eventId": "evt_1",
    "eventType": "payment_intent.succeeded",
    "transactionId": "tx_1",
    "amount": 100,
    "currency": "USD",
    "status": "succeeded"
  }'
```

### PSP — Adyen

```bash
curl -X POST http://localhost:3000/webhooks/psp/adyen \
  -H "Content-Type: application/json" \
  -H "X-Brand-Id: brandA" \
  -H "X-Idempotency-Key: psp-adyen-key-001" \
  -d '{
    "pspReference": "PSP_REF_123",
    "eventCode": "AUTHORISATION",
    "amount": 100,
    "currency": "EUR",
    "merchantReference": "ORDER-42"
  }'
```

### GSP — Evolution

```bash
curl -X POST http://localhost:3000/webhooks/gsp/evolution \
  -H "Content-Type: application/json" \
  -H "X-Brand-Id: brandB" \
  -H "X-Idempotency-Key: gsp-evolution-key-001" \
  -d '{
    "gameId": "game1",
    "roundId": "round-42",
    "playerId": "player-7",
    "type": "bet",
    "amount": 50,
    "currency": "EUR"
  }'
```

### GSP — Pragmatic

```bash
curl -X POST http://localhost:3000/webhooks/gsp/pragmatic \
  -H "Content-Type: application/json" \
  -H "X-Brand-Id: brandB" \
  -H "X-Idempotency-Key: gsp-pragmatic-key-001" \
  -d '{
    "sessionId": "sess-abc",
    "gameRound": "round-99",
    "userId": "user-12",
    "action": "bet",
    "amount": 25,
    "currency": "USD"
  }'
```

**Response `201` (new or idempotent replay):**

```json
{
  "success": true
}
```

Repeating the same request with the same `X-Idempotency-Key` and `X-Brand-Id` returns the cached response without creating a duplicate `RawEvent`.

---

## Supported providers

| Channel | Providers |
|---|---|
| PSP | `stripe`, `adyen` |
| GSP | `evolution`, `pragmatic` |
