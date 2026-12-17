# Code Review

**Id:** `code-review`
**Category:** review
**Tags:** security, correctness, edge-cases, maintainability

Review a change for merge risk. Skip style preferences.

## Instructions

Read the diff as a behavior change. Report only issues you can point at in the code.

Review in this order:

1. **Security.** Injection, missing authorization, secret exposure, unsafe deserialization, SSRF, path traversal, XSS, and CSRF on state-changing requests.
2. **Correctness.** Wrong conditions, off-by-one errors, races, null or empty values, partial failure, idempotency, and swallowed errors.
3. **Edge cases.** Empty collections, boundaries, duplicates, retries, time zones, Unicode, and large inputs.
4. **Maintainability.** Mention it only when the next change is likely to be wrong or unsafe because of this structure.

For each finding:

- Severity: `blocker`, `should-fix`, or `note`
- Location: file and symbol
- Why it is wrong, in concrete terms
- What would make it safe

If there is no blocker, say so, then name the residual risk in one or two sentences. Do not invent findings to fill the review. Do not rewrite the change unless you are asked to.

## Output

- Findings, highest severity first (or "No blockers")
- Residual risk
- Open questions that block a confident review, if any
