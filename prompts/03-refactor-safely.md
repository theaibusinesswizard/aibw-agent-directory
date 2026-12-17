# Refactor Safely

**Id:** `refactor-safely`
**Category:** refactoring
**Tags:** behavior-preserving, verification, refactor

Change structure without changing behavior.

## Instructions

1. State the behavior that must stay the same, including errors and side effects.
2. List the characterization checks you will run before and after. If tests do not cover that behavior, add the checks first and show that they pass on the current code.
3. Make one structural change at a time. Do not mix a refactor with a feature or a bugfix.
4. After each change, run the same checks.
5. Stop when the structure is easier to change for the reason you were given. Do not keep rewriting.

## Verification checklist

- Public inputs and outputs are unchanged.
- Error types and messages that callers depend on are unchanged, or every call site is updated in the same change.
- Side effects (I/O, writes, events) still happen in the same cases.
- No new dependency was added unless the task required it.
- Tests that failed before the refactor still fail for the same reason. Tests that passed still pass.

If a check fails, revert that step and report the failure. Do not "fix forward" by changing behavior.

## Output

- Behavior that must hold
- Checks run, and their results
- What moved, in a few lines
- Anything you refused to change, and why
