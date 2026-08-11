# Execution Evidence

Evidence from the final clean run of the full suite: **13/13 passed, 0 failed, 0 flaky** (`PrismStructure/reports/execution-report.json` stats: `{"expected":13,"skipped":0,"unexpected":0,"flaky":0}`).

## Screenshots (`screenshots/`)

| File | Captured at |
|---|---|
| `html-report-summary.png` | Playwright HTML report's own summary view — all 13 tests, all green, grouped by spec file |
| `TC-01-02-registered-and-logged-in.png` | After registration + login, on `/account` |
| `TC-03-login-rejected-wrong-password.png` | Login rejected with an incorrect password, still on `/auth/login` |
| `TC-04-cart-quantity-updated.png` | Cart page after updating item quantity to 3 |
| `TC-05-checkout-confirmed.png` | Checkout page immediately after the invoice was successfully created (`POST /invoices` returned `2xx`) |
| `TC-06-proceed-disabled-incomplete-address.png` | Billing address step with "Proceed to checkout" disabled (incomplete form) |
| `TC-07-invoice-visible-in-my-invoices.png` | My Invoices page showing the real invoice (`INV-2026000006`) created by TC-05 |
| `TC-08-empty-cart-checkout-blocked.png` | Checkout page with an empty cart — no items, no "proceed" control rendered |

These are captured automatically by each test via `PrismStructure/utils/evidence.js` (`captureEvidence(page, name)`), in addition to Playwright's own screenshot/trace/video capture (`playwright.config.js`, `use.screenshot: 'on'`).

## Reports

- `PrismStructure/reports/html-report/` — full interactive HTML report (open `index.html`, or run `npx playwright show-report reports/html-report` from `PrismStructure/`)
- `PrismStructure/reports/execution-report.json` — machine-readable JSON report (same run)

## Reproducing this evidence

```bash
cd PrismStructure
npx playwright test
```

Screenshots land in `execution-evidence/screenshots/` (repo root) and reports in `PrismStructure/reports/` on every run — both are overwritten, not accumulated, so what's checked into the repo reflects the most recent full-suite run.
