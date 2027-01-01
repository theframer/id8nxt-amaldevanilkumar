# Kelvin Support Email Automation

A local proof of concept for Kelvin's support team. It processes the supplied 24 emails, looks up service tickets and produces a decision and, when supported, a factual reply draft. It never sends email.

## Run

Requires Node.js 20 or later. No packages or API keys are needed for the default demo.

```sh
node src/cli.js
node --test
```

To show the local browser view, run `node src/web.js` and open `http://127.0.0.1:8766`. Expand any email result to inspect its decision and draft. Stop the server with Ctrl+C. The browser view uses the default template mode and never sends email.

For a static demonstration, run `node scripts/build-pages.js`. Open `site/index.html` to view the generated pages. This export is a snapshot of the sample results and does not run the Node server or connect to a model.

Results are written to `output/results.json`. Each input has one `auto_eligible`, `staff_review`, or `no_reply` outcome, with reasons and a draft when appropriate. The included sample is derived from the official fictional dataset with personal identifier values redacted. The original download is excluded from Git.

The default sample run yields 8 auto-eligible, 15 staff-review and 1 no-reply result. These counts describe this sample only.

## How it works

1. Read the sample emails and ticket export.
2. Extract an exact ticket ID and look it up. A ticket may have no scheduled visit.
3. Check for sensitive information, safety issues, financial requests, complaints, repeated contact and missing facts.
4. Generate a factual template for supported routine requests. Other cases go to staff or, for clear unsolicited promotions, receive no reply.
5. Record every outcome. `auto_eligible` is a demo recommendation. A production sender must first verify customer identity, freshness and authorization.

The data is a snapshot. A scheduled window does not confirm a technician's arrival. Rules are conservative heuristics and can miss unfamiliar phrasing or languages. Review the results before relying on them.

## Optional AI connection

The default run uses templates and makes no network calls. `src/provider.js` loads an optional local JavaScript module selected by `AI_PROVIDER_MODULE`. Its `generate({ subject, body, ticket })` function returns `{ intent, draft }`. The provided `src/openai-compatible.js` supports a configured chat-completions endpoint.

Before enabling a live endpoint, approve the provider, data region, data handling and estimated cost. Set `AI_PROVIDER_MODULE` to `./src/openai-compatible.js`, `AI_BASE_URL` to the provider's API base URL, `AI_MODEL` to the model name and `AI_ALLOW_LIVE=1`. Set `AI_API_KEY` securely if the endpoint requires it. Never commit keys. No live provider was called during development.

The adapter sends the selected email and allowlisted ticket fields to the configured endpoint. A failed provider or a draft that differs from the verified template requires staff review. Free-form AI drafts are never marked auto-eligible. This is intentionally restrictive until a reliable factual validator is available.

## Files and checks

- `src/triage.js` contains lookup, risk checks and decisions.
- `src/provider.js` and `src/openai-compatible.js` contain the optional provider boundary.
- `data/sample.json` contains the redacted sample.
- `test/triage.test.js` covers the sample, ambiguous IDs, unsafe model drafts and failures.
- `docs/client-note.md` is the client-facing note.
- `docs/review.html` contains the draft PRD, TRD and ERD.

Optional scripts are also available as `npm start`, `npm test` and `npm run check` when npm is installed.
