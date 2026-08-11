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

### Entry 3
- **Prompt:** "The initial billing address (Testville/Florida/Germany) is getting a 422 from POST /invoices during automation. Fix the test data."
- **AI Response Summary:** The invoice endpoint cross-validates `billing_city`/`billing_state` against `billing_country` server-side; "Testville"/"Florida" isn't a real place in Germany. Switched to the assessment's own example address (`Zoey Shore` / `Hesselbury` / `Florida` / country `Togo`, ISO `TG` / `1234AA`), confirmed live via a direct API call to return `201`. This became the single canonical address (`CANONICAL_ADDRESS` in `utils/dataGenerator.js`) reused by registration, the UI checkout form, and the API invoice payload, instead of each test inventing its own combination.
- **Validation Notes:** Re-verified with a direct `POST /invoices` call before wiring it into automation (not just assumed from the assessment's example). Also confirmed the mismatched-address *negative* case (city "Hesselbury" + country "Germany") reliably 422s, and used that combination for the TC-06 regression test.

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
address:                          (= CANONICAL_ADDRESS, confirmed live to pass billing validation)
  street: Zoey Shore
  city: Hesselbury
  state: Florida
  country: Togo                   (selected by label in the UI's country dropdown)
  postal_code: 1234AA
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
billing_street: Zoey Shore
billing_city: Hesselbury
billing_state: Florida
billing_country: TG
billing_postal_code: 1234AA
payment_method: cash-on-delivery
payment_details: {}
```
Matches the assessment's own example `POST /invoices` body, with `cart_id` substituted at runtime from the cart created earlier in the same test. Confirmed live (direct API call) to return `201` rather than assumed.

### Edge / Negative Data
| Case | Value | Used by |
|---|---|---|
| Duplicate email | Same email as the run's freshly-registered user | Regression: duplicate registration → expect 409 |
| Invalid login password | Correct email + `WrongPass123!` | TC-03 |
| Cart quantity: zero | `quantity: 0` | Regression: quantity edge case (confirmed live: API returns 404, cart item left unchanged) |
| Cart quantity: large | `quantity: 9999` (beyond stock) | Regression: quantity edge case (confirmed live: also 404, cart item left unchanged) |
| Empty cart | Newly created cart, no items added | TC-08 |
| Oversized first name | 41 chars (`"A".repeat(41)`) | Regression: field boundary |
| Mismatched billing address | city `Hesselbury` / state `Florida` + country `Germany` (inconsistent) | TC-06: confirmed live to return 422 `"billing_country does not match the entered address"` |

## Environment Assumptions
- Tests run against the public deployed environment (`https://practicesoftwaretesting.com` / `https://api.practicesoftwaretesting.com`) — no local seed data control, so tests only ever create their own data and never assume a specific pre-existing catalog product beyond "at least one in-stock product exists" (fetched dynamically via `GET /products`, not hardcoded by ID).
- No test deletes or mutates another run's data; email uniqueness via timestamp is the isolation mechanism since the API offers no test-only reset endpoint.
