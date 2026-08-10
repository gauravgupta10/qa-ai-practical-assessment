# AI Prompts – Test Data

(Prompts used to generate test data for UI + API.)

---

### Entry 1
- **Prompt:** "Design a test data strategy for the Toolshop UI + API tests: valid user registration data that satisfies the password/field rules in UserRequest, a reusable billing address, and an invoice payload matching InvoiceRequest for cash-on-delivery. Data must be unique per run so tests are repeatable without manual cleanup."
- **AI Response Summary:** Proposed generating email as `qa.<unix-timestamp>@toolshop-test.com` per run (avoids the 409 duplicate-email conflict documented in the API spec without needing a DB reset), a fixed-shape valid address object, and a password constant that satisfies the documented rule (upper+lower+number+symbol, 8+ chars). Invoice payload copies the assessment's own example body, swapping in the cart_id generated at runtime.
- **Validation Notes:** Verified the password against the rule stated in `UserRequest.password.description` in the OpenAPI spec (not guessed). Verified `payment_method` value (`cash-on-delivery`) and `payment_details: {}` shape against the `InvoiceRequest` schema's `oneOf` — cash-on-delivery is the only variant with an empty object shape, so this is the correct minimal payload for that method.

### Entry 2
- **Prompt:** "Add edge-case data variants: invalid/negative cart quantities, boundary-length names, and a duplicate-registration case, for the regression-tagged tests."
- **AI Response Summary:** Added a quantity edge set (0, 1, 9999) for the cart quantity test, a 41-character first name (one over the documented `maxLength: 40`) for a field-boundary case, and a "register with an already-used email" case reusing the run's own generated email a second time to deterministically trigger the 409 path.
- **Validation Notes:** maxLength values (first_name 40, last_name 20, street 70, etc.) were read directly from `UserRequest` in `openapi-spec.json`, not assumed.

---

## Data Sets

### UI Valid User (used by TC-01, TC-02, and UI automation smoke)
```
first_name: Jane
last_name: Doe
email: qa.<run-timestamp>@toolshop-test.com   (unique per run)
password: Qa@Test1234
phone: 0987654321
dob: 1990-05-15
address:
  street: 1 Test Street
  city: Testville
  state: Florida
  country: Germany   (Toolshop expects a country name string; not ISO-restricted per schema)
  postal_code: 12345
```

### API Valid User (used by API automation smoke — separate account from UI to keep suites independent)
```
first_name: Api
last_name: Tester
email: qa.api.<run-timestamp>@toolshop-test.com
password: Qa@Test1234
```
Matches `UserRequest` in the OpenAPI spec (required: first_name, last_name, email, password).

### Billing Address (checkout / invoice payload)
```
billing_street: 1 Test Street
billing_city: Testville
billing_state: Florida
billing_country: Germany
billing_postal_code: 12345
payment_method: cash-on-delivery
payment_details: {}
```
Matches the assessment's own example `POST /invoices` body, with `cart_id` substituted at runtime from the cart created earlier in the same test.

### Edge / Negative Data
| Case | Value | Used by |
|---|---|---|
| Duplicate email | Same email as the run's freshly-registered user | Regression: duplicate registration → expect 409 |
| Invalid login password | Correct email + `WrongPass123!` | TC-03 |
| Cart quantity: zero | `quantity: 0` | Regression: quantity edge case |
| Cart quantity: large | `quantity: 9999` | Regression: quantity edge case |
| Empty cart | Newly created cart, no items added | TC-08 |
| Oversized first name | 41 chars (`"A".repeat(41)`) | Regression: field boundary |

## Environment Assumptions
- Tests run against the public deployed environment (`https://practicesoftwaretesting.com` / `https://api.practicesoftwaretesting.com`) — no local seed data control, so tests only ever create their own data and never assume a specific pre-existing catalog product beyond "at least one in-stock product exists" (fetched dynamically via `GET /products`, not hardcoded by ID).
- No test deletes or mutates another run's data; email uniqueness via timestamp is the isolation mechanism since the API offers no test-only reset endpoint.
