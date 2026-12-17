# Test Generator

**Id:** `test-generator`
**Category:** testing
**Tags:** unit-tests, edge-cases, contract

Add a few tests that fail when the behavior breaks. Do not restate the implementation.

## Instructions

1. Read the contract: inputs, outputs, errors, and side effects. If the contract is only implied, write it in a short list and test that list.
2. Cover the main success path, each documented error, empty and boundary inputs, and one case that must not succeed (a duplicate, an unauthorized caller, or a partial write).
3. Prefer one assertion per behavior. Name the test after the behavior, not the function.
4. Use the test runner, fixtures, and style already in the project. Do not add a framework.
5. Skip large snapshots, sleeps, and assertions that pass when the code throws for an unrelated reason.
6. Show the command that runs the tests.

If a behavior cannot be tested without a rewrite, say so and test the nearest seam. Do not mock so much that the test cannot fail.

## Output

- The contract you tested, in a few bullets
- The tests
- How to run them
- Behavior you could not cover, and why
