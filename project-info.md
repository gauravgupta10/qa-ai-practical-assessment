Primary AI Tool(s) Used: Cursor (Claude-based agent) for automation/debugging; a Claude-based assistant for planning, requirement analysis, and documentation.
Application Under Test: PracticeSoftwareTesting Toolshop – Checkout & Application Flow
Assessment Start Date: 2026-08-10 / Submission Date: 2026-08-10

## Project Summary
Tested the Toolshop ecommerce app's authenticated purchase flow end to end — registration/login, cart management, Cash on Delivery checkout, and invoice generation — from both the UI (Playwright) and the underlying REST API, with a focus on the checkout/invoice journey the assessment mandates.

## Tools Used
- Browser automation / API testing: Playwright (`@playwright/test`) with Chromium
- AI: Cursor (Claude-based) for automation code and debugging; a Claude-based assistant for requirement analysis, test design, and documentation
- Manual test case tracking: CSV (`FunctionalTestCase.csv`)
- Execution reporting: Playwright's built-in HTML + JSON reporters

## Setup Summary

### 1. Providing project and system-under-test context to the AI
The AI was given: the assessment brief itself (repository structure, constraints, example ACs and payloads), the live OpenAPI contract fetched directly from `api.practicesoftwaretesting.com/docs`, and — since a live browser tool wasn't available at the very start — a short Node/Playwright script written on the spot to drive a real headless browser against the live site and dump `data-test` attributes, form fields, and network requests. In short: prefer ground truth (API spec, live DOM, live network calls) over assumptions, and say explicitly when something is inferred rather than observed (see the Risk table in `ai-prompts/requirements-and-planning.md`, e.g. R1).

### 2. Requirement analysis
Started from the assessment's own high-level ACs (registration/login, end-to-end purchase, API auth/cart/invoice), then derived a flow table (F1–F5) and a risk table by cross-referencing the OpenAPI schema's validation rules (password complexity, address cross-validation, quantity bounds) against what the assessment description implied. Full detail in `ai-prompts/requirements-and-planning.md`.

### 3. Test planning and strategy (UI vs API, smoke vs regression)
Every flow is tested from both channels where practical: the mandated checkout/invoice journey is the Smoke tier (UI + API), and negative/edge cases sit in the Regression tier. Kept to 5–8 cases per type per the assessment's cap — depth on the mandated journey rather than shallow coverage of the whole catalog.

### 4. Manual test case design
`FunctionalTestCase.csv` covers functional, negative, and edge cases (invalid login, empty cart, mismatched billing address) traced back to flow IDs, not just "one test per screen".

### 5. Automation design
Playwright with a Prism-style layout: `pages/` (UI page objects), `api-clients/` (thin API wrappers), `tests/{ui,api}/{smoke,regression}/`, `fixtures/` (shared setup like `registerAndLogin`), `utils/` (test data generation). Page objects expose intent-named methods (`addToCart`, `confirmOrder`) rather than raw locators.

### 6. Validating and refining AI-generated test cases and scripts
Every automated test was actually run against the live site, not just written and assumed correct. Nine distinct bugs/flakiness sources were found and fixed during this process (session race conditions, a bad `networkidle` wait strategy, wrong country-selection data, etc.) — see `ai-prompts/automation-and-debugging.md` for the full investigation log. One test assumption from the assessment brief itself ("a single Confirm click must not create an invoice") was directly disproved via network-level verification and the test was redesigned around what's actually reproducible, rather than forced to pass.

### 7. Test data generation, environment assumptions, API payloads
See `ai-prompts/test-data.md`. Emails are timestamp-unique per run (no environment reset available on a shared public demo instance). The billing address used everywhere is a single canonical, live-verified-valid combination, since the API cross-validates city/state against country.

### 8. Debugging failing tests and interpreting logs
Debugging leaned on Playwright's own signals over guesswork: `page.waitForResponse` to catch the actual network call and status/body, `error-context.md` page snapshots on failure, and small standalone Node/Playwright scripts to isolate one suspected cause at a time (e.g. "does auth persist across a hard reload?", "what does the country dropdown actually contain?"). Full log in `ai-prompts/automation-and-debugging.md`.

### 9. Information avoided when sharing with AI tools
No real credentials, personal data, or payment details were ever in scope — all test accounts use throwaway `@toolshop-test.com` emails and a fixed test password generated locally, never real user data. The site itself is a public demo application with no sensitive data.

### 10. Reusing this workflow in a real project
The pattern that generalizes: (1) get ground truth first (API contract, live DOM/network) before writing tests against assumptions; (2) treat the AI's first draft of a test as a hypothesis to run and falsify, not a deliverable; (3) when a test's assumption doesn't survive contact with the real system, fix the assumption and say so, rather than loosening the assertion until it passes; (4) keep a running debugging log — it becomes the review trail for why the suite looks the way it does.
