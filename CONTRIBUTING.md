# Contributing

Add a real agent or service, or a coding prompt, with a pull request.

The directory stays short on purpose. A listing needs a public page a reviewer can open. A prompt needs to be specific enough that a coding agent can follow it without a second explanation.

## Rules

- List only something you operate, or that you are allowed to list. One entry per service.
- Every URL has to be the real public address. No placeholders, shorteners, or guessed paths.
- Do not invent customers, quotes, rankings, download counts, or other statistics.
- Do not add personal details of the founder of The AI Business Wizard. Refer to the service by its public name.
- If the service has affiliate, sponsored, or referral links, say so in `affiliateDisclosure`. Use `None.` when it does not.
- Do not promise results or dollar figures on behalf of a listed service. Point at the page that publishes prices.
- Do not commit secrets, customer data, or private prompts.
- Keep new prose as tight as the files already here.

`agents/TEMPLATE.md` is a template, not a listing. Do not add it to `directory.json`.

## Add an agent or service

1. Copy `agents/TEMPLATE.md` to `agents/<id>.md`. The id is kebab-case and matches the `id` field.
2. Replace every placeholder. Delete the notes at the top of the template.
3. Add one object to the `entries` array in `directory.json`. Set `profile` to that file. Set `updated` to the date you checked the URLs.
4. Add a row to the directory table in `README.md`.
5. Run:

   ```bash
   node scripts/validate.mjs
   ```

6. Open a pull request. In the description, say who operates the service and which URL you used to verify it.

`schema/directory.schema.json` is the contract for `directory.json`. The validator rejects unknown fields, bad ids, placeholder hosts (`example.com`, `localhost`), and profile paths that do not exist.

## Add a coding prompt

1. Add `prompts/NN-short-name.md`. Use the next free number. Put the id, category, and tags in the header, matching the existing files.
2. Add an object to `prompts` in `prompts/index.json` with `id`, `title`, `category`, `file`, `summary`, and `tags`.
3. Add a row to the coding prompts table in `README.md`.
4. Run `node scripts/validate.mjs`.
5. Open a pull request. Say what task the prompt is for, and what you left out on purpose.

Categories already in use: `debugging`, `review`, `refactoring`, `testing`, `integration`, `architecture`, `discovery`.

A useful prompt tells the agent what to do, what to hand back, and when to stop. It does not depend on a private tool or a hidden file.

## Review checklist

- Validator exits 0.
- New URLs are in the JSON you edited, and they match the profile or prompt.
- README tables link to the new files.
- Affiliate disclosure is present and accurate, or explicitly `None.`
- No personal contact details beyond a public service email.
- No unrelated edits.

## Questions

Email [theaibusinesswizard@gmail.com](mailto:theaibusinesswizard@gmail.com).
