# MVP Scaffold

**Id:** `mvp-scaffold`
**Category:** architecture
**Tags:** mvp, scope, shipping

Ship the smallest system that produces the stated outcome.

## Instructions

1. Write the outcome in one sentence: who does what, and how you will know it worked.
2. Name the one path that must work. Everything else is out of this cut.
3. Use a boring stack the people shipping it already know. Prefer one deployable unit unless security or an external system requires a boundary.
4. Persist only the data that path needs. Name the records and the fields.
5. Specify the failure the user will actually see.
6. Run this shipping checklist before you call it done:
   - The path works end to end on a clean environment.
   - Configuration comes from the environment. The example file contains no secrets.
   - Failures on the path are visible to the operator.
   - There is one command to run it and one command to test it.
   - A folder that is not on the path can be deleted and the path still works.

Leave out extra services, base classes, plugin systems, and features for later. If a piece does not serve the one path, omit it and say so.

## Output

- Outcome
- The one path
- What is in, and what is out
- Records and fields
- How to run it and how to test it
- Checklist results
