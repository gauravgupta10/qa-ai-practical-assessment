# QA AI Practical Assessment — Toolshop

Testing the [Toolshop](https://practicesoftwaretesting.com/) demo ecommerce app (UI + [API](https://api.practicesoftwaretesting.com/docs)), focused on the authenticated Cash-on-Delivery checkout/invoice journey.

## Repository Structure
```
qa-ai-practical-assessment/
├── FunctionalTestCase.csv       Manual test cases (functional/negative/edge, Smoke/Regression)
├── PrismStructure/              Playwright automation (UI + API)
├── project-info.md              AI workflow write-up
├── readme.md                    This file
├── openapi-spec.json            Live-fetched OpenAPI contract for the Toolshop API (reference)
└── ai-prompts/                  Prompt history per phase
    ├── requirements-and-planning.md
    ├── test-design.md
    ├── test-data.md
    └── automation-and-debugging.md
```

## Framework
- **Playwright** (`@playwright/test`) with a Prism-style layout under `PrismStructure/`:
  - `pages/` — UI page objects (Register, Login, Catalog, Product, Checkout, Invoices)
  - `api-clients/` — thin wrappers over the REST API (Auth, Product, Cart, Invoice)
  - `tests/ui/{smoke,regression}/`, `tests/api/{smoke,regression}/`
  - `fixtures/` — shared setup (`registerAndLogin`)
  - `utils/` — test data generation (`dataGenerator.js`), environment config (`env.js`)

## Setup

```bash
cd PrismStructure
npm install
npx playwright install chromium
```

No `.env` file is required — tests run against the public deployed environment by default. To point at a different environment, set `UI_BASE_URL` / `API_BASE_URL` before running.

## Running Tests

```bash
# Everything (UI + API)
npx playwright test

# UI only / API only
npx playwright test --project=ui
npx playwright test --project=api

# Smoke only / Regression only
npx playwright test --grep @smoke
npx playwright test --grep @regression

# A single spec
npx playwright test tests/ui/smoke/checkout.spec.js
```

Tests run against the live, shared `practicesoftwaretesting.com` demo instance (not a local/dedicated environment), so `retries: 2` and a 60s test timeout are configured in `playwright.config.js` to absorb its response-time variance without masking real failures — see `ai-prompts/automation-and-debugging.md` Entry 9. In practice the full suite passes cleanly without needing any retries on a typical run.

## Reports
- **HTML report:** `PrismStructure/reports/html-report/index.html` — view with `npx playwright show-report reports/html-report`
- **JSON execution report:** `PrismStructure/reports/execution-report.json`
- **Failure evidence** (screenshots/videos/traces): `PrismStructure/test-results/` (only populated on a failing run — inspect a trace with `npx playwright show-trace <path>`)

## Notes
- One API regression test (`API-06`, empty-cart invoice creation) is marked with Playwright's `test.fail()` — this is a confirmed defect in the application (the endpoint currently accepts an empty cart), encoded as an *expected* failure so it's visible in the report rather than hidden or deleted. See `ai-prompts/automation-and-debugging.md` for the full list of findings.
- Test data is generated fresh per run (timestamp-unique emails) since there's no environment reset available on a shared public demo instance.
