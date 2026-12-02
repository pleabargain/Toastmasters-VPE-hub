# DEC7 Slides Tooling — Luminous JLT Dubai Toastmasters

REST tooling for the DEC 7, 2026 meeting decks, driven by the Google Slides API
with the club account's OAuth token (Drive scope is sufficient).

## The rule: preflight first, always

**`preflight.py` must pass before any other tool runs.** `get_service()` in
`client.py` enforces this: it tests the Slides API on import of the service and
exits immediately with the one-click enable URL if the API is disabled.

Why: on 2026-12-02 a whole evening was burned driving Google Slides through
browser-menu clicking because the Slides API was silently disabled on the
OAuth client's Cloud project. Now the very first thing every tool does is a
live API call — failure is loud, instant, and tells you exactly how to fix it:

```
python preflight.py
# PREFLIGHT FAIL: Google Slides API is disabled on Cloud project 851936994535.
# Enable it (one click, as the project owner), then rerun:
#   https://console.developers.google.com/apis/api/slides.googleapis.com/overview?project=851936994535
```

## Tools

| Script | Purpose |
|---|---|
| `preflight.py` | Auth + API + deck-structure smoke test. Run first. |
| `verify_formatting.py` | Formatting gate: 40 slides, branding images, spot-checks, required names — mirrors the Apps Script `testDeckInvariants()` gate. |
| `dump_slide.py <n>` | Text runs + object IDs for slide n (for planning precise edits). |
| `apply_updates.py` | Batched text updates (titles, evaluators) via `batchUpdate`. |
| `appsscript/Code.js` | The Apps Script deployed to the working deck (menu items, QR codes, vote forms, same formatting gate). Kept here as source of truth. |

## Deck IDs

- **Meeting deck** (the real presentation): `1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc`
- **Working deck** (hosts the DEC7 Meeting Tools menu; kept to one blank slide): `1wikdH2kG_giGmoar4g6LzV_l7f2nKbwGogDoJyX2Gug`

## Requirements

- OAuth token JSON (Drive scope) at `%HERMES_HOME%\google_token.json` or path
  in `HERMES_GOOGLE_TOKEN`. Never commit the token.
- `google-auth`, `google-api-python-client`.
