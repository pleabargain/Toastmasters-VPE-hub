# DEC7 Deck — Unit Test Plan

Every test names the exact slide/shape in its failure message. Two runners,
same checks:

- **Python (fast, no clicking):** `python verify_formatting.py` — reads the
  live deck via the Slides API. Exit 0 = ALL GREEN, exit 1 = failure list.
- **Apps Script (menu):** "DEC7 Meeting Tools" → *5. Run tests only* — same
  gate inside Google. Item 4 (SAFE FIX) runs backup → fixes → these tests.

Preflight (`python preflight.py`) runs first in every path: if the Slides API
is disabled, everything stops with the one-click enable URL.

## G — Formatting gate ("never a plain deck again")

| # | Test | What it checks for |
|---|---|---|
| G1 | Slide count | Deck has **exactly 40 slides** — catches junk-slide runs (the 2026-12-02 failure added 39) and truncated generations. |
| G2 | Deck title | File name contains **DEC7** — guards against presenting the wrong file (e.g. an untitled working deck). |
| G3 | Empty slides | **No slide has zero shapes and zero images** — a junk slide is bare text; a template slide always has content. |
| G4 | Branding coverage | **≥ 30 of 40 slides carry an image** (logo/QR/graphics) — a plain-generated deck has none; catches wholesale formatting loss. |
| G5 | Template spot-checks | Slide 1 "Opening Address", 3 "Organizational Hierarchy", 14 "Speech 1", 21 "Timer's Report & Voting for Best Speaker", 40 closing — proves the slides are template-born, not generated text boxes. |
| G6 | Names & stamps | All 19 required names/words present (President, TMOD, speakers, evaluators **Goker Tercan / Silvia Farina / Jayshree Nair**, WOTD, theme) — and the **old evaluator stamp "Sabari vas Lagupudi" (lowercase v) absent**, so a regression to the wrong evaluator can't slip through. |

## T — Text layout & typography

| # | Test | What it checks for |
|---|---|---|
| T1 | Speech title layout | Each "Speech Title:" box is exactly two paragraphs: label, **hard return**, then the title ("The Power of Ordinary Things" / "Family Heirloom"). Slide 18 must at least have the empty title paragraph (fails until ACHA NIKE's title is provided). |
| T2 | Title case | Titles appear in Title Case everywhere and **no sentence-case copy survives** ("The power of ordinary things" must be absent). |
| T3 | Role name / role taker formatting | In every merged role box (President, TMOD, Speech 1/2/3 intros) **all paragraphs share one font size** — the role label and the person's name can never render in mismatched sizes. |
| T4 (Apps Script) | Line spacing | Merged role+name boxes use **≥ 100% line spacing** (target 115% + 6 pt space above) — the overlap the user saw came from the template's 90% default. |
| T5 (Apps Script) | No orphan shapes | Each role's name appears in exactly the expected number of merged boxes and **no orphan name-only shapes** remain. |
| T6 (both) | Bounding-box overlap | No two non-empty text shapes' bounding boxes intersect by more than 30×15 pt on any slide — **no font overlap, anywhere, mechanically**. |

## Q — QR codes & links

| # | Test | What it checks for |
|---|---|---|
| Q1 | QR presence | Slides 15, 17, 19 (speaker feedback) and 20, 24, 30 (vote forms) each hold **exactly one square image** in QR size range (3–6 M EMU, width=height after transform scale) — the club logo is non-square so it can't false-match. |
| Q2 | WA numbers | Every entry in `SPEAKER_PHONES` is a **full international number: 971 + 9 digits (UAE)**, and `getDec7SpeakerWaUrl(name)` produces `https://wa.me/971XXXXXXXXX?text=…` — QRs can never link to a local-format or bare wa.me link. (Apps Script runner also verifies the URL generator end-to-end.) |
| Q3 | QR validity | **Every QR image is downloaded and decoded** (zxing-cpp; cv2 fallback). Feedback QRs must decode to `https://wa.me/<that slide's speaker's number>?text=…`; vote QRs must decode to a Google Form that is reachable (HTTP 200) and whose **page title names the same award as the slide**. Deps: `opencv-python-headless`, `zxing-cpp`. |

## V — Vote slides

| # | Test | What it checks for |
|---|---|---|
| V1 | Vote candidates listed | Slide 20 (Best Speaker) lists **Leka Krishnan • Ashley Li • Acha Nike**; slide 30 (Best Evaluator) lists **Goker Tercan • Silvia Farina • Jayshree Nair** — and the old evaluator never appears there. `stampVoteCandidates_()` in the generator keeps future decks correct. |

## N — Name casing

| # | Test | What it checks for |
|---|---|---|
| N1 | Canonical casing | Every occurrence of each of the 16 member names matches its **exact canonical casing** — any sentence-case or lowercase variant (e.g. "Sabari vas Lagupudi", "jayshree nair", "Leka krishnan") fails with the wrong variant quoted. |

## L — Line integrity

| # | Test | What it checks for |
|---|---|---|
| L1 | Names never split across lines | Candidate names on the vote slides carry **non-breaking spaces (U+00A0) between first and last name**, so text wrapping can only break at the " • " separators — a name can never be split across two rendered lines. The generator's `stampVoteCandidates_()` inserts the NBSPs; name matching in G6/V1/N1 normalizes NBSP so the same name still matches. |

## R — Reversion safety (process, enforced)

| Rule | What it protects |
|---|---|
| Backup before edit | Every modifying run (REST batch or Apps Script item 4) first creates a `BACKUP <timestamp>` Drive copy — any bad change is one restore away. |
| Idempotent updates | All update functions check for their own effect first ("already applied" is a no-op) — rerunning can't duplicate content. |
| Generation self-check | `generateDec7Deck()` runs the G-gate on every freshly generated copy and **auto-deletes it on failure** — an unstyled deck can never be left behind. |
| Preflight first | Slides API tested before anything else; on 403 it prints the enable URL and stops — no slow browser-clicking fallback. |

## Current known failure (intentional)

- **T1 / slide 18:** Speech 3 (ACHA NIKE) has no title yet — the test fails
  until a title is provided, exactly as designed. Provide the title and it
  turns green.
