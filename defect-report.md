# Defect Report

Defects found during automation and exploratory testing of the Toolshop checkout/invoice flow. All are reproducible against the live public deployment as of this assessment.

---

## D-01 — Invoice can be created for a cart with zero items

| Field | Detail |
|---|---|
| **Severity** | High (data integrity) |
| **Component** | API — `POST /invoices` |
| **Found via** | `tests/api/regression/invoice-edge-cases.spec.js` (API-06), Exploratory Session 6 |
| **Status** | Open — not fixed by this assessment, encoded as an expected failure |

**Steps to reproduce**
1. Register and log in as a new user; obtain a bearer token.
2. `POST /carts` to create a new, empty cart. Do **not** add any product.
3. `POST /invoices` with that `cart_id` and a valid billing address / `payment_method: cash-on-delivery`.

**Expected result**
Request is rejected (4xx) — an invoice with no line items is not a valid order.

**Actual result**
`201 Created`. A real invoice record is created with no items and a subtotal/total that reflects an empty order.

**Root cause (best available analysis)**
The invoice creation endpoint validates the presence and shape of the billing address and payment fields, but does not appear to validate that the referenced cart actually contains items before creating the invoice record. This points to a missing business-rule check at the service/controller layer (cart item count is either not checked, or checked only for a different purpose such as calculating totals, not for gating creation).

**Evidence**
Automated test asserts the corrected expectation (`>= 400`) and is marked with Playwright's `test.fail()` so the discrepancy is visible in the report rather than hidden — see `PrismStructure/tests/api/regression/invoice-edge-cases.spec.js`.

---

## D-02 — Cart quantity endpoint returns a misleading 404 instead of a validation error

| Field | Detail |
|---|---|
| **Severity** | Low (UX/DX — misleading error, no data corruption) |
| **Component** | API — `PUT /carts/{cartId}/product/quantity` |
| **Found via** | `tests/api/regression/invoice-edge-cases.spec.js` (API-07), Exploratory Session 5 |
| **Status** | Open |

**Steps to reproduce**
1. Create a cart and add one unit of any product.
2. `PUT /carts/{cartId}/product/quantity` with `quantity: 0`.
3. Separately (fresh cart), repeat with a quantity far beyond available stock (e.g. `9999`).

**Expected result**
A `422`-style validation error describing the quantity constraint (e.g. "quantity must be at least 1" / "quantity exceeds available stock").

**Actual result**
Both cases return `404 {"message":"Resource not found"}`. A follow-up `GET` on the cart confirms the item itself is left unchanged (not corrupted, not silently set to 0/9999), so this is a messaging problem rather than a data-integrity one.

**Root cause (best available analysis)**
The endpoint likely performs a stock/quantity-bounds lookup internally and returns a generic "not found" when that lookup fails to resolve, rather than distinguishing "the cart item doesn't exist" from "the requested quantity is out of bounds for an item that does exist." The two failure modes are being routed through the same not-found response path.

**Evidence**
`PrismStructure/tests/api/regression/invoice-edge-cases.spec.js` (API-07) asserts the actual `404` behavior and additionally verifies the cart is not corrupted, so the test documents the real contract while flagging it as a DX issue here rather than treating the current status code as correct-by-definition.

---

## D-03 — UI "payment success" message is not gated on the invoice call actually succeeding

| Field | Detail |
|---|---|
| **Severity** | Medium (misleading to real users, not just automation) |
| **Component** | UI — checkout page, `[data-test="payment-success-message"]` |
| **Found via** | Exploratory Session 3, `ai-prompts/automation-and-debugging.md` Entries 8 & 10 |
| **Status** | Open |

**Steps to reproduce**
1. Reach the final "Payment" step of checkout with a cart that has items.
2. Fill an address that produces a backend validation failure — a network listener confirms this on some runs; the reproduction is intermittent rather than always-on, but was captured directly via `page.on('response')` more than once.
3. Click "Confirm".

**Expected result**
The success message only appears once `POST /invoices` has actually returned a `2xx` response; a failed submission should show an error, not a success indicator.

**Actual result**
`[data-test="payment-success-message"]` (rendering the text "Payment was successful") was observed to become visible on at least one run where **no** `POST /invoices` request had been sent by the client at all — confirmed by attaching request/response listeners before the click and finding no matching log line.

**Root cause (best available analysis, unconfirmed without access to the frontend source)**
The message appears to be driven by local UI/form state (e.g. "the Confirm button was clicked and no client-side validation error occurred") rather than by the actual HTTP response for the invoice creation call. This is consistent with an optimistic-UI pattern that was never wired up to the real async result.

**Impact**
This is arguably the most user-facing of the three defects: a real customer could believe their order was placed when it was not. It also directly affects how this app can be tested — any UI test that treats this message as the source of truth for "did checkout succeed" will produce false positives (this happened during this assessment; see the redesign history in `ai-prompts/automation-and-debugging.md` Entry 10).

**Evidence / mitigation applied in this project**
`CheckoutPage.confirmOrder()` (`PrismStructure/pages/CheckoutPage.js`) was rebuilt to wait for and return the actual `POST /invoices` network response rather than relying on this message, specifically because of this defect. Not automated as its own standalone regression test within the 5–8-case budget — flagged here as a Stretch-pass candidate.

---

## Summary

| ID | Title | Severity | Status |
|---|---|---|---|
| D-01 | Empty-cart invoice creation accepted | High | Open |
| D-02 | Misleading 404 on cart quantity bounds | Low | Open |
| D-03 | Success message not gated on real backend result | Medium | Open |

No defects in this assessment's scope were fixed (out of scope — this is a QA/testing exercise against a third-party demo application, not a codebase under this project's control). All three are encoded as automated evidence rather than only described in prose: D-01 and D-02 have dedicated API regression tests; D-03 drove a real change to how the UI automation determines success.
