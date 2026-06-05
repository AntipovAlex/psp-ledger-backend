# Architectural Decisions

This document records key design choices for the PSP Ledger Backend MVP, the rationale behind them, and the trade-offs we accepted.

---

## 1. Transactional Outbox via `RawEvent`

### Decision

Incoming PSP/GSP webhooks are **not** processed synchronously. The adapter layer only validates the contract, then persists the raw payload into `RawEvent` with `status = PENDING`. A future Ledger worker will poll or subscribe to these events and apply business logic.

### Why

- **Reliability:** Provider callbacks must be acknowledged quickly. Decoupling ingestion from ledger processing avoids timeouts and retries from external systems.
- **Auditability:** The immutable raw payload is the source of truth for reconciliation and dispute resolution.
- **No direct balance updates:** Adapters are forbidden from mutating user balances. This enforces a single write path through the Ledger, reducing race conditions and inconsistent state.
- **Extensibility:** New event types and providers can be onboarded without changing the HTTP ingestion contract.

### Trade-offs

| Benefit | Cost |
|---|---|
| Fast, uniform webhook ACK | End-to-end processing is **eventually consistent** |
| Clear separation of concerns | Requires a **background worker** (not in MVP scope) |
| Safe replay / reprocessing | Extra storage for raw JSON payloads |
| Provider retries are harmless (with idempotency) | `PENDING` events need monitoring and dead-letter handling |

---

## 2. Multi-Tenant Isolation (`brandId`)

### Decision

Every tenant-scoped entity (`User`, `Session`, `RawEvent`, `IdempotencyKey`) carries a `brandId`. Isolation is enforced at three layers:

1. **Database schema**
   - Composite unique constraints: `@@unique([email, brandId])` on `User`, `@@id([key, brandId])` on `IdempotencyKey`.
   - Indexes on `brandId` for efficient per-tenant queries.
2. **Application logic**
   - Auth: login and profile lookup always scope by `(email, brandId)` or `(token, brandId)`.
   - Webhooks: `X-Brand-Id` is required and stored on every `RawEvent`.
   - Cross-brand session usage returns `403 Forbidden`.
3. **API contract**
   - `X-Brand-Id` header is mandatory for protected routes and webhooks.

### Why

- Same email can exist in different brands (realistic B2B2C model).
- Idempotency keys are unique **per brand**, not globally — providers may reuse keys across merchants.
- Prevents accidental data leakage when a token or callback key is reused with the wrong tenant header.

### Trade-offs

| Benefit | Cost |
|---|---|
| Strong logical isolation | Every query must include `brandId` — omission is a bug |
| Simple row-level model (no separate DB per tenant) | No hard infra boundary; a code bug could theoretically cross tenants |
| Composite keys match business semantics | Slightly more complex unique constraints and indexes |
| Works with single PostgreSQL instance | Very large tenants may eventually need sharding (out of MVP scope) |

---

## 3. Idempotency via `IdempotencyKey`

### Decision

Before creating a `RawEvent`, the service checks `IdempotencyKey` by composite key `(key, brandId)`. If found, the stored `responseStatus` and `responseBody` are returned immediately. Otherwise, `RawEvent` and `IdempotencyKey` are created in a **single database transaction**.

### Why

- PSP/GSP providers retry callbacks on network failures or slow responses.
- Without idempotency, retries would create duplicate `RawEvent` rows and potentially duplicate ledger postings downstream.
- Storing the HTTP response body makes replays **bit-for-bit identical**, which satisfies provider expectations.

### Race-condition handling

Concurrent duplicate requests may hit a unique-constraint violation (`P2002`). The service catches this, re-reads the existing key, and returns the cached response.

### Trade-offs

| Benefit | Cost |
|---|---|
| Exactly-once ingestion semantics (per brand) | Extra table and storage per accepted callback |
| Instant replay without re-validation cost | Idempotency window is **forever** in MVP (no TTL/eviction) |
| Transactional consistency with Outbox | Response body is fixed at `201 / { success: true }` — cannot vary by payload version |
| Provider-friendly retry behaviour | Client must supply a stable `X-Idempotency-Key`; bad keys cause false deduplication |

---

## 4. Session-Based Auth (not JWT)

### Decision

Authentication uses opaque UUID session tokens stored in the `Session` table, bound to `brandId`, with bcrypt password hashing.

### Why

- MVP simplicity: no JWT signing infrastructure, easy server-side revocation.
- `brandId` on the session enables strict tenant validation in `AuthGuard`.
- Token expiry is enforced by checking `expiresAt` on each request.

### Trade-offs

| Benefit | Cost |
|---|---|
| Immediate revocation (delete session row) | DB lookup on every authenticated request |
| No shared secret rotation | Not ideal for high-throughput stateless microservices |
| Tenant bound to session | Clients must send both `Authorization` and `X-Brand-Id` |

---

## 5. Provider Contract Validation

### Decision

Each `:provider` route has a dedicated DTO validated via `class-validator` in `WebhookPayloadValidationPipe`. Unknown providers are rejected before any database write.

### Why

- Fails fast on malformed payloads (contract testing at the HTTP boundary).
- OpenAPI documents per-provider schemas for integrators.
- Keeps adapter code free of business logic.

### Trade-offs

| Benefit | Cost |
|---|---|
| Strong input guarantees | Adding a provider requires code changes (DTO + registry entry) |
| Self-documenting API | Schema drift vs. real provider payloads must be managed manually |

---

## 6. Correlation ID Logging

### Decision

`CorrelationMiddleware` assigns a UUID per request (or honours `X-Correlation-Id`), stores it in `AsyncLocalStorage`, and `AppLoggerService` prefixes all log lines. Error responses include `correlationId`.

### Why

- End-to-end traceability across webhook ingestion, auth, and future workers.
- Support teams can tie client errors to server logs without guessing.

### Trade-offs

| Benefit | Cost |
|---|---|
| Low-effort observability | ALS context must be preserved across async boundaries (mitigated by calling `next()` inside `run()`) |

---

## Summary

The MVP optimises for **correctness, tenant safety, and provider integration reliability** over immediate ledger consistency. The Outbox + Idempotency pattern is the backbone that lets us acknowledge webhooks fast while deferring financial mutations to a controlled downstream pipeline.
