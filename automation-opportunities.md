# Automation Opportunities

Which parts of this project's testing surface are automated, which are good candidates for automation but weren't built (budget/scope), and which are better left manual — with the reasoning, not just a list.

## Already automated (in this assessment)

| Area | Why it was a good automation candidate |
|---|---|
| Registration & login (UI + API) | Deterministic, high-frequency precondition for almost every other test; cheap to automate, expensive to keep doing by hand |
| Cart add/update quantity (UI + API) | Deterministic state transitions with clear pass/fail; core to the mandated journey |
| Cash-on-Delivery checkout → invoice (UI + API) | The assessment's mandated Core flow; high business value, and the multi-step wizard is exactly the kind of flow that's tedious and error-prone to re-verify manually every change |
| Negative/edge cases (invalid login, empty cart, incomplete address, duplicate email, quantity bounds) | Deterministic, fast, and — per the defects found — genuinely catch real bugs (D-01, D-02) rather than just re-confirming happy paths |

## Identified but not automated (Stretch candidates)

| Area | Automation value | Why not built in Core |
|---|---|---|
| Payment methods other than Cash on Delivery (Bank Transfer, Credit Card, Buy Now Pay Later, Gift Card) | Medium — each has a distinct `payment_details` schema (`oneOf` in the OpenAPI spec), so real coverage means 4 more request-shape variants | Out of the assessment's mandated payment method; would push past the 5–8-case cap without adding coverage of the mandated journey |
| Guest checkout (`POST /invoices/guest`) | Medium — a genuinely separate code path from the authenticated flow (Risk R8) | Assessment's ACs are written for the authenticated flow specifically |
| Search/filter/sort on the catalog (`GET /products` query params, UI search box) | High for a real project — heavily used, many parameter combinations | Not part of the mandated checkout/invoice journey; catalog browsing is exercised only incidentally (fetching "a product" to add to cart) |
| Favorites, contact/messages | Low–medium | Isolated features, no dependency from the mandated flow |
| Password-complexity rejection at registration (scenario 1.7 in `api-test-scenarios.md`) | High — cheap, deterministic, and the rule is explicit in the schema | Simply not selected among the 5–8 cases; direct candidate for the next iteration |
| `payment_details` shape mismatch for the chosen method (scenario 2.10) | Medium | Same reasoning as above — cheap negative case, cut for budget |
| Registration field-length boundaries (`maxLength` per field in `UserRequest`) | Medium | One oversized-name case was designed in `test-data.md` but not wired into a dedicated automated assertion within budget |
| TOTP/2FA setup+verify | Low for this app's purpose | No AC references it; would need a dedicated flow with no downstream dependency in this project |
| Admin reports (`/reports/*`) | Low | Admin-only, no visible role-elevation path exercised anywhere in this assessment |
| Invoice PDF download/status | Medium | Adds file-handling complexity (binary response, polling) for a feature outside the mandated journey |

## Deliberately kept manual (poor automation candidates)

| Area | Why manual is the right call here, not just "not done yet" |
|---|---|
| Exact wording/tone of UI error and success messages | Brittle to automate precisely (copy changes are common and low-risk); a human glance during a session is more cost-effective than a string-match assertion that breaks on every copy tweak. Automation instead asserts on the *underlying state* (network response, DOM presence), not exact text — see D-03 for why that distinction mattered here |
| Visual layout/responsiveness of the checkout stepper across viewport sizes | Needs human judgment on "does this look right," not a binary assertion; a candidate for visual-regression tooling in a real project, which is a different investment than functional Playwright tests |
| One-off exploratory probing of undocumented behavior (e.g. "what does the postcode lookup actually do?") | By definition not scriptable in advance — this is what the exploratory sessions in `exploratory-testing-notes.md` were for, and two of the three defects in `defect-report.md` were found this way, not by a pre-written test |

## Prioritization if continuing past this assessment
1. Password-complexity and `payment_details`-shape negative cases (cheap, deterministic, currently the biggest "should already be automated" gap)
2. Guest checkout, since it's a structurally separate path the mandated tests don't cover at all
3. Catalog search/filter, given it's the highest real-world usage area not touched by Core
4. Remaining payment methods, lowest priority since Cash on Delivery is the one the business actually mandated testing
