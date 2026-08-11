# Exploratory Testing Notes — Toolshop

Session-based notes from exploring the live app/API directly (via small throwaway Node/Playwright scripts driving a real headless browser and direct API calls), outside of the scripted automation. These sessions are what several regression cases and defect reports are grounded in.

---

## Session 1 — Charter: "Explore the checkout stepper and confirm its real structure"

**Mission:** Verify the assumed UI flow (register → login → catalog → cart → checkout) against the live app; assumptions in `requirements-and-planning.md` (R1) were flagged as unconfirmed at planning time.

**Setup:** Headless Chromium via Playwright, no test framework — plain scripts dumping `[data-test]` attributes at each step.

**Observations:**
- Every interactive element carries a `data-test` attribute (register form, login form, catalog filters, product page, cart, checkout stepper, invoices page) — a genuinely test-friendly app.
- The checkout page is a single route (`/checkout`) that renders a 4-step stepper (Cart → Sign In → Billing Address → Payment) rather than four separate pages/URLs.
- `proceed-1` / `proceed-2` / `proceed-3` are three distinct "next step" buttons, one per stepper transition, all present in the DOM simultaneously (hidden/shown by step) rather than replaced.
- Navigating to `/checkout` with an **anonymous** session shows a "Sign in / Continue as Guest" tab pair as step 2. With an **authenticated** session, step 2 has no visible content and `proceed-2` can be clicked immediately — i.e. the "Sign In" step is a no-op when already logged in, not skipped.
- Country select on the address step has **249 options** — testing "pick index 1" as a shortcut is dangerous, since index 1 is whatever sorts first alphabetically (Albania), not a neutral default.

**Anomaly found:** the account overview page (`/account`, landed on right after login) does **not** render the `nav-cart` link in its header — it only appears on other pages (product, catalog, checkout). Clicking a link that doesn't exist yet on the current page will hang until timeout. → fed into `CheckoutPage.gotoCart()`'s design (falls back to navigating elsewhere first when needed).

---

## Session 2 — Charter: "Does the address form behave the way a static read of the DOM suggests?"

**Mission:** The billing address step has a "postcode lookup" hint (`data-test="postcode-lookup-hint"`) — understand what it actually does before assuming manual field entry is independent.

**Observations:**
- Filling `postal_code` fires `GET /postcode-lookup?country=...&postcode=...&house_number=...` in the background.
- The response is a full mock address (`street`, `house_number`, `city`, `state`, `country`, `postcode`) that gets applied to the form — **for the exact canonical test address used in this project** (`1234AA` / `TG`), the lookup happens to echo back the same values already typed, which is what made this easy to miss initially.
- Directly consequential bug found: the lookup's response handler resets `house_number` to **empty** rather than confirming the typed value, even though the response body itself contains the correct value. If `house_number` is filled *before* the lookup response arrives, it gets silently wiped.
- Follow-up finding (Session 4): the same mechanism means a field that's already been filled and then explicitly cleared (`.fill('')`) can silently revert back to a previously-typed value on blur — the form appears to restore from cached/profile state, not just from the lookup.
- **Practical implication:** "leave field X empty" is not a reliable way to construct an invalid-address test on this app if the postcode lookup has fired for that postal code/country — it will get auto-populated regardless of test intent. Confirmed the *only* reliable way to keep the form incomplete is to never trigger a fill at all on any field (see Session 4).

---

## Session 3 — Charter: "Does the app really require pressing Confirm twice, as the assessment states?"

**Mission:** Directly verify the assessment's stated quirk against real network traffic rather than trusting a DOM message.

**Method:** Attached `page.on('request'/'response')` listeners filtered to `POST .../invoices`, then clicked "Confirm" once, checked the DOM message, clicked again, checked again.

**Findings:**
- With **invalid** address data (city/state not matching a made-up country selection), the "Confirm" click did *not* produce any network call at all in some runs, yet the success message still displayed — the message is not gated on an actual request having been sent.
- With **valid**, cross-field-consistent address data, a **single** click already fires `POST /invoices` and returns `201 Created`; the invoice appears under My Invoices. A second click does not create a duplicate.
- Conclusion: the "press Confirm twice" behavior did not reproduce as a hard technical requirement in this environment/session — see Defect Report D-03 for the specific finding about the misleading success message, which is more concerning than the click-count question itself.

---

## Session 4 — Charter: "Find a client-side validation case that's actually deterministic"

**Mission:** After Session 3 undermined the planned "single click should fail" regression case, and after two follow-up attempts (leaving `city` empty — auto-filled by the lookup; explicitly clearing a filled field — silently restored) both failed to keep the form invalid, find one approach that reliably does.

**Method:** Isolated, minimal repro scripts, one variable changed per attempt.

**Findings:**
1. Fill every field, leave `city` blank → lookup auto-fills it anyway. Not usable.
2. Fill every field, then `.fill('')` on `street` to clear it → value silently reverts to what was typed before, `proceed-3` stays enabled. Not usable.
3. Select a country and touch **nothing else** → `proceed-3` reliably stays disabled. **This is the one that held up across repeated runs** and is what `TC-06` is built on.

**General takeaway for future testers on this app:** any "incomplete form" test needs to be constructed as "never filled," not "filled then emptied" — the form has more autofill/restore behavior than a first read of the DOM suggests.

---

## Session 5 — Charter: "Sanity-check the cart quantity endpoint's edge behavior"

**Mission:** `PUT /carts/{cartId}/product/quantity` has no documented bounds in the OpenAPI schema — probe boundary values directly.

**Findings:**
- `quantity: 0` → `404 {"message":"Resource not found"}`, not a `200` (removal) or a `422` (validation error).
- A quantity far beyond available stock → the same `404`, same message.
- In both cases, a follow-up `GET` on the cart confirms the existing cart item is **unchanged** (not corrupted, not silently updated to a bogus quantity) — so the practical risk is low, but the error message ("Resource not found") is actively misleading for what's really a quantity-bounds rejection. Logged as Defect D-02.

---

## Session 6 — Charter: "Does an empty cart actually block checkout, as expected?"

**Mission:** Sanity-check the natural assumption that checkout requires items.

**Findings:**
- UI: with zero items, `/checkout` renders the stepper labels only — no `proceed-1` button is rendered in the DOM at all (not just hidden), and no cart-total row appears.
- API: `POST /invoices` against a cart with zero items returns `201 Created` — an invoice is actually created with no line items. This directly contradicts the UI's own apparent assumption that checkout can't proceed without items. Logged as Defect D-01 (the more severe of the findings in this session, since it's a real data-integrity gap, not just a confusing error).

---

## Summary of follow-ups raised by these sessions
- D-01, D-02, D-03 — see `defect-report.md`
- R2 in `requirements-and-planning.md` updated based on Session 3
- TC-06 rebuilt twice based on Sessions 2 and 4 (full history in `ai-prompts/automation-and-debugging.md` Entries 9b–11)
