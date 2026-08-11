# API Test Scenarios — Toolshop API

Scenario-level documentation for the API surface tested in this assessment, independent of the automation code (`PrismStructure/tests/api/`). Endpoints and schemas per the live OpenAPI contract (`openapi-spec.json`, fetched from `GET https://api.practicesoftwaretesting.com/docs`).

Each scenario maps to an automated test (`Automated As` column) where one exists within the assessment's 5–8-case budget; a few additional scenarios are listed as identified-but-not-automated, cross-referenced in `automation-opportunities.md`.

---

## AC1 — User Authentication & Cart Creation

| # | Scenario | Type | Tag | Automated As |
|---|---|---|---|---|
| 1.1 | Register a new user with valid, complexity-compliant data → `201`, user record returned | Positive | Smoke | API-01 |
| 1.2 | Log in with the registered credentials → `200`, `access_token` + `token_type: Bearer` + `expires_in` returned | Positive | Smoke | API-01 |
| 1.3 | Call `GET /users/me` with the bearer token → `200`, profile matches the registered email | Positive | Smoke | API-01 |
| 1.4 | Log in with a valid email but wrong password → `4xx`, no token issued | Negative | Regression | API-04 |
| 1.5 | Register with an email that's already in use → `409` (`DuplicateConflictResponse`) | Negative | Regression | API-05 |
| 1.6 | `POST /carts` with a valid bearer token → `201`, a new `cartId` returned | Positive | Smoke | API-02 |
| 1.7 | Register with a password that doesn't meet the complexity rule (no symbol, no digit, etc.) → `400`/validation error | Negative | Not automated | — (identified; see automation-opportunities.md) |

## AC2 — Product Selection & Invoice Generation

| # | Scenario | Type | Tag | Automated As |
|---|---|---|---|---|
| 2.1 | `GET /products` → `200`, paginated list with at least one product | Positive | Smoke | API-02 |
| 2.2 | `POST /carts/{id}` to add a product with a valid `product_id` + `quantity` → `200`, item added | Positive | Smoke | API-02 |
| 2.3 | `GET /carts/{cartId}` after adding an item → `200`, `cart_items` reflects the addition | Positive | Smoke | API-02 |
| 2.4 | `POST /invoices` with a valid, cross-field-consistent billing address, `cart_id` referencing a non-empty cart, and `payment_method: cash-on-delivery` → `201`, invoice record with a real `invoice_number` | Positive | Smoke | API-03 |
| 2.5 | `GET /invoices` with the same bearer token after 2.4 → `200`, the new invoice appears in the paginated list (`total >= 1`) | Positive | Smoke | API-03 |
| 2.6 | `POST /invoices` with a `cart_id` referencing an **empty** cart → expected `4xx` | Negative | Regression | API-06 *(confirmed defect — actually returns `201`; see `defect-report.md` D-01, test uses `test.fail()`)* |
| 2.7 | `PUT /carts/{cartId}/product/quantity` with `quantity: 0` → expected a validation error | Negative | Regression | API-07 *(confirmed defect — actually returns misleading `404`; see `defect-report.md` D-02)* |
| 2.8 | `PUT /carts/{cartId}/product/quantity` with a quantity far beyond available stock → expected a validation error | Negative | Regression | API-07 *(same defect as 2.7, confirmed via the same test)* |
| 2.9 | `POST /invoices` with `billing_country` inconsistent with `billing_city`/`billing_state` → expected `422` | Negative | Not automated as a standalone API test | Confirmed live via direct `curl`/API calls during exploratory testing (see `exploratory-testing-notes.md` Session 2–4); not kept as its own automated API test because reproducing it reliably depends on exactly which value the client sends for country (ISO code vs. display name) — documented as a finding rather than a flaky assertion |
| 2.10 | `POST /invoices` with an unsupported/mismatched `payment_details` shape for the chosen `payment_method` → expected `422` | Negative | Not automated | Identified; see automation-opportunities.md |

---

## Out-of-core scope (identified, not built)

These endpoints exist in the OpenAPI contract and are plausible test targets, but fall outside the assessment's mandated checkout/invoice journey and the 5–8-case cap:

- `POST /invoices/guest` — guest (unauthenticated) checkout, distinct code path from the authenticated flow tested here (Risk R8 in `requirements-and-planning.md`)
- `GET /invoices/{invoice_number}/download-pdf` (+ `-status`) — invoice PDF generation/polling
- `/favorites`, `/messages` — account features unrelated to checkout
- `/totp/setup`, `/totp/verify` — 2FA, not exercised by any assessment AC
- `/reports/*` — admin-only reporting endpoints
- `/postcode-lookup` — exercised incidentally by the UI automation (see `exploratory-testing-notes.md` Session 2) but not independently API-tested
