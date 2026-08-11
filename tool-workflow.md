# AI Tool Workflow

How AI was used across the testing lifecycle for this assessment. This is the tool-workflow companion to `project-info.md` (the full project write-up); this document focuses specifically on *how the AI was driven* at each stage.

## Tools

| Tool | Role |
|---|---|
| Cursor (Claude-based agent) | Automation code, debugging, live investigation via Node/Playwright scripts |
| Claude-based assistant | Requirement analysis, test design, documentation, planning |
| Playwright (`@playwright/test`) | Test execution, and also used *as an exploration tool* — headless Chromium scripts to inspect the live DOM/network when a browser extension wasn't available |

## Workflow by phase

### 1. Requirement analysis
Prompted the AI to fetch and parse the live OpenAPI spec (`GET /docs` on the API host) rather than guess at the contract, and to explore the live UI (via a throwaway Playwright script when a browser tool wasn't connected) rather than assume its structure from memory of similar apps. Output: `ai-prompts/requirements-and-planning.md`, with an explicit risk table separating *confirmed* facts from *assumed* ones.

### 2. Test planning and strategy
Asked the AI to derive a flow table (F1–F5) from the assessment's own ACs and to classify each as Smoke or Regression, staying within the 5–8-case-per-type cap rather than maximizing coverage breadth. See `ai-prompts/test-design.md`.

### 3. Manual test case design
Prompted for functional/negative/edge cases traced back to flow IDs (not one-test-per-screen). Reviewed for overlap with the planned automation before finalizing, so manual and automated coverage complement rather than duplicate each other.

### 4. Automation design
Directed the AI to scaffold a Prism-style Playwright layout (page objects, API clients, fixtures, utils) with intent-named methods, then write UI and API tests against it. Every test was *run*, not just generated — see below.

### 5. Validating AI-generated tests
This was the largest share of the effort. The workflow was: write a test → run it against the live site → if it fails, add targeted instrumentation (`page.on('request'/'response')`, `inputValue()` checks, isolated one-off Node scripts) to find the *actual* cause → fix the real cause → re-run → repeat. Nine distinct root causes were found this way (session races, a `networkidle` wait strategy that hangs on this app's chat widget, a postcode-lookup field-reset bug, etc.) — full log in `ai-prompts/automation-and-debugging.md`. Two of the assessment brief's own stated behaviors ("Confirm must be pressed twice," a specific address-mismatch rejection) were directly tested against network traffic and one didn't hold up as literally described; rather than force an assertion to pass, the test was rebuilt around what was actually verified.

### 6. Test data generation
Asked the AI to generate data that satisfies the documented validation rules (password complexity, address field lengths) rather than arbitrary placeholder values, and to re-verify a specific address combination via a direct API call before wiring it into automation, after an initial guess triggered an undocumented cross-field validation rule. See `ai-prompts/test-data.md`.

### 7. Debugging
Leaned on the AI to prefer *ground truth over inference* when a test failed: capture the real network response, print real field values, isolate one variable at a time in a standalone script — rather than guessing at a fix and re-running blindly. See `ai-prompts/automation-and-debugging.md`.

### 8. Documentation
Had the AI keep the prompt-history files updated *as the work happened*, not reconstructed afterward, so entries reflect the actual investigation order (including two abandoned approaches to the same test, documented rather than deleted).

## Responsible AI use notes
- No real user data, credentials, or payment details were ever given to the AI or used in tests — all accounts are throwaway `@toolshop-test.com` addresses against a public demo app.
- Every AI-authored test assertion was checked against a live run before being treated as correct; the AI's first draft of a test was consistently treated as a hypothesis, not a deliverable.
- Where the AI's output (or the assessment brief itself) made a claim that turned out not to hold under direct verification, that was recorded explicitly (see `automation-and-debugging.md` Entries 8, 10, 11) rather than silently adjusted or hidden.
