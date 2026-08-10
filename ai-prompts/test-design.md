# AI Prompts – Test Design

(Prompts used to generate or refine test scenarios and test cases for UI + API.)

---

### Entry 1
- **Prompt:** "From the F1–F5 flows in requirements-and-planning.md, design 5–8 manual test cases covering the mandated checkout/invoice journey. Include positive, negative, and edge cases, tag each Smoke or Regression, and make sure the double-confirm invoice quirk (R2) is explicitly tested rather than just handled silently in automation."
- **AI Response Summary:** Produced 8 rows for `FunctionalTestCase.csv`: register (smoke), login valid (smoke), login invalid password (regression/negative), multi-item cart + quantity update (smoke), COD checkout with double-confirm (smoke), single-confirm-does-not-create-invoice (regression/edge — this is the one that actually proves R2 is understood, not just worked around), invoice visible under My Invoices (smoke), empty-cart checkout blocked (regression/negative).
- **Validation Notes:** Checked count is within the assessment's 5–8 cap. Checked every row traces to a flow ID (F1–F5) from the requirements doc so coverage isn't ad hoc. Deliberately kept TC-06 as a *negative-style* assertion ("one click must NOT produce an invoice") instead of folding it into TC-05, because a single combined test could pass for the wrong reason (e.g. a slow page silently retrying) — separating them makes the double-confirm behavior an explicit, falsifiable assertion.

### Entry 2
- **Prompt:** "Review the CSV for duplicate coverage with the UI/API automation tiers I'm about to build — manual tests should cover what's awkward to assert precisely in code (visual placement, error copy) and let automation own the deterministic state checks."
- **AI Response Summary:** Confirmed no case in the CSV is pure duplication of what automation will assert byte-for-byte; manual cases lean on human-visible signals (error message wording, invoice appearing "under My Invoices" in the UI) while automation (see automation-and-debugging.md) will assert on DOM state / API status codes and response bodies directly.
- **Validation Notes:** No changes needed; kept CSV as-is.
