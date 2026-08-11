# AI Prompts – Requirements and Planning

(Record of prompts and responses used for understanding the Toolshop flow, identifying risks, and drafting the test plan.)

---

### Entry 1
- **Prompt:** "Describe the overall structure of practicesoftwaretesting.com: navigation, main pages (home, product listing, product detail, cart, checkout, login, register, account, invoices, contact), and any visible features like search, filters, categories, favourites."
- **AI Response (short summary):** Direct browser access was unavailable at the time (Chrome MCP tool not connected, and the site returns HTTP 403 to a plain scripted fetch). Fell back to public knowledge of the "Toolshop" reference app (the well-known Playwright/Cypress practice target maintained by testsmith.io) plus the live OpenAPI contract (see Entry 2) to infer the UI surface: home/catalog with search + category/brand/price filters, product detail with add-to-cart, cart page with quantity update, multi-step checkout (sign-in → billing address → payment method → confirm), account area with profile, "My Invoices", and favorites, plus a contact/message form.
- **Validation Notes:** This is a documented assumption, not a confirmed observation. Flagged as a risk — see Risk R1 below. Selectors and exact step order must be verified against the live app the first time the UI automation is written (via Cursor codegen / manual walkthrough), not assumed from this doc.

### Entry 2
- **Prompt:** "Fetch the Toolshop OpenAPI spec from api.practicesoftwaretesting.com and list every endpoint grouped by resource, plus the request/response schema for auth, cart, and invoice endpoints."
- **AI Response (short summary):** The Swagger UI page itself is a JS shell, but the raw spec is served at `GET /docs` on the API host as JSON. Retrieved it directly (`curl https://api.practicesoftwaretesting.com/docs`) and parsed `paths` + `components.schemas`. Confirmed resources: Brand, Category, Product (+specs), Cart, Invoice (+guest variant, PDF download, status), Message, Favorite, User (register/login/me/logout/refresh/change-password), TOTP, Payment check, Reports (admin-only), Postcode lookup.
- **Validation Notes:** This is ground truth (the actual contract), not an assumption — used as the primary source for all API test design. Captured full request bodies for `POST /users/register`, `POST /users/login`, `POST /carts`, `POST /carts/{id}`, `PUT /carts/{cartId}/product/quantity`, `POST /invoices` (see raw spec saved as `openapi-spec.json` for reference during automation).

### Entry 3
- **Prompt:** "The assessment states Confirm must be pressed twice to generate an invoice - verify this directly against network traffic during UI automation rather than assuming it."
- **AI Response (short summary):** During automation (see `automation-and-debugging.md` Entry 8), instrumenting the checkout page with request/response listeners for `POST /invoices` showed that a single click on Confirm, with valid cross-field-consistent billing address data, already returns `201 Created` and the invoice appears under My Invoices; a second click does not create a duplicate.
- **Validation Notes:** This updates R2 below. The automation still performs up to two clicks (harmless, matches the documented process), but the regression test built around "one click must fail" was replaced with one built around what's actually reproducible: a mismatched billing address is rejected server-side.

---

## Application Overview

**Toolshop** (practicesoftwaretesting.com) is a demo ecommerce storefront selling tools/hardware. It has:
- A public catalog (browse, search, filter by category/brand/price, sort)
- Cart & checkout (registered users; Cash on Delivery is the payment method the assessment mandates)
- Account area: profile, order history ("My Invoices"), favorites
- A contact/support message form
- A companion REST API (`api.practicesoftwaretesting.com`) backing the same data — auth, catalog, cart, invoices, messages, favorites — which is independently testable with a bearer token.

## In-Scope Flows for This Assessment

Per the assessment brief, Core scope is the checkout/invoice journey plus auth, tested from both the UI and the API:

| # | Flow | Channel | Priority |
|---|------|---------|----------|
| F1 | User registration & login | UI + API | Smoke |
| F2 | Browse/search/add to cart, update quantity | UI + API | Smoke |
| F3 | Checkout via Cash on Delivery → invoice generated | UI + API | Smoke |
| F4 | View invoice under "My Invoices" / `GET /invoices` | UI + API | Regression |
| F5 | Negative/edge cases around auth, cart, and invoice creation | UI + API | Regression |

Out of scope for Core (noted for completeness, not built): admin reports, TOTP/2FA, gift-card/credit-card/bank-transfer payment methods, favorites, contact messages, product spec CRUD. These are lower-risk relative to the mandated checkout/invoice flow and would only be picked up under a Stretch pass.

## Risk Analysis

| ID | Risk | Why it matters | Test response |
|----|------|-----------------|----------------|
| R1 | UI structure assumed, not live-observed, at planning time (browser tool unavailable) | Selectors/flow order could differ from what's documented here | Re-validate live during automation authoring; treat this doc's UI steps as hypotheses to confirm, not fixed spec |
| R2 | Assessment states checkout requires pressing **Confirm twice** to generate the invoice | If tests only click Confirm once, invoice creation could appear to silently fail | Automation clicks Confirm, checks for success, and clicks a second time only if needed (`CheckoutPage.confirmOrder()`), matching the documented process either way. **Update after live verification:** direct network capture showed a single click already succeeds (201) once the billing address is valid — see Entry 3 above and `automation-and-debugging.md` Entry 8. The "must fail on one click" assumption was not built into a hard assertion once this didn't reproduce; a mismatched-address rejection was used for the regression case instead, since that *is* solidly reproducible |
| R3 | `payment_method` is an enum with 5 values but the assessment mandates `cash-on-delivery`; `payment_details` shape differs per method (`oneOf`) | Sending wrong `payment_details` shape for the chosen method likely 422s | API tests pin `payment_method: cash-on-delivery` with `payment_details: {}` per the assessment's own example payload |
| R4 | `cart_id` must reference a cart that actually has items; empty-cart checkout is a plausible edge case | Invoice created with no line items would be a data-integrity bug | Negative API test: POST /invoices with a cart that has zero items → expect rejection, not a 200/201 |
| R5 | `POST /users/register` enforces password complexity (`must include uppercase, lowercase, number, and symbol`, `minLength: 8`) and unique email (409 on duplicate) | Weak/duplicate test data would produce false failures unrelated to the feature under test | Test data strategy (see `test-data.md`) always generates passwords meeting the rule; explicit duplicate-email negative case |
| R6 | Auth is bearer-token based (`access_token` from `/users/login`, `expires_in` present) | Token must be attached to every authenticated call (cart-to-user association where applicable, `/users/me`, `/invoices`); expiry not exercised in Core but noted as a Stretch risk | API cart/invoice tests fetch a fresh token per suite run rather than hardcoding one |
| R7 | Quantity update endpoint (`PUT /carts/{cartId}/product/quantity`) takes a raw integer with no visible upper/lower bound in the schema | Zero or negative quantity is unspecified behavior — could silently corrupt the cart | Edge-case test: set quantity to 0 and to a large number, assert sane API behavior (reject or clamp, not crash) |
| R8 | Guest checkout exists as a separate endpoint (`POST /invoices/guest`) distinct from the authenticated flow the assessment's ACs describe | Easy to conflate guest vs. authenticated invoice creation and under-test one of them | Core stays on the authenticated flow per the assessment's ACs; guest path called out as Stretch, not built |

## Test Strategy Summary

- **Sanity/Smoke (`@smoke`)**: the minimum path that proves the system is alive — register, login, add to cart, checkout via COD, invoice appears. Runs on every change.
- **Regression (`@regression`)**: negative/edge cases layered on top of the smoke path — invalid credentials, duplicate registration, empty cart checkout, quantity edge values, single- vs double-confirm.
- Both manual test cases and Playwright automation (UI + API) trace back to F1–F5 above via a `Flow` column in `FunctionalTestCase.csv`, so coverage is traceable end to end rather than an arbitrary list of scripts.
- Kept to 5–8 cases per type (manual / UI automation / API automation) per the assessment's constraint — depth over breadth on the mandated checkout/invoice journey rather than spreading thin across the whole catalog.
