# Shared Letters

Everyone gets the same letters, races to find valid words, then reviews the
round results. This repo currently ships **Milestones 1–2**: a solo-playable
web PWA with timed rounds, validation, scoring, results, and replay.

## Stack

- Vite + React + TypeScript
- Installable PWA (`vite-plugin-pwa`)
- Client-side solo play (no accounts, no database)
- Word lists from [jakeshake/wordly](https://github.com/jakeshake/wordly) Spelly Bee data (MIT)

## Run locally

Requires Node 20+ (22 works). From a clean tree:

```bash
rm -rf node_modules
npm install
npm run dev
```

Open the printed local URL, click **Play Solo**, and play a 90-second round.

> **Note:** The app uses Vite 6 (not Vite 8/Rolldown) so `npm install` works reliably on macOS and Linux without platform-native binding issues.

Other scripts:

```bash
npm test          # unit tests (letters, validation, scoring, seeds)
npm run build     # production build
npm run preview   # serve the production build
npm run sync:words  # refresh dictionary/seeds from wordly's words-bee.js
```

## How words & letter pools work

Two files, two jobs (same split as wordly’s Spelly Bee):

| File | Source | Role |
| --- | --- | --- |
| `public/dictionary.txt` | wordly `BEE_ANSWERS` (~22k) | **Valid submissions** — common / NYT-Bee-style vocab |
| `public/seed-words.txt` | wordly `BEE_WORDS` (~13k) | **Pangram seeds** — common words used to pick the tile pool |

### Validation list (`dictionary.txt`)

- Modeled on NYT Spelling Bee answers (via wordly’s build): frequency + SCOWL + NYT archive verdicts
- Length ≥ **4**
- **No letter S** (same as NYT Bee — keeps most plural spam out)
- This is intentionally *not* the full ENABLE Scrabble list (too many obscure words)

### Pangram-guaranteed pools (`seed-words.txt`)

**Default (strict multiset — current MVP):**

1. Pick pool size 7 or 8.
2. Pick a random seed word whose **length equals the pool size**.
3. Shuffle that word’s letters → those are the tiles.
4. The seed itself is always a **pangram**: it uses every tile (an anagram of the whole pool). Words cannot use a letter more times than it appears.
5. Re-roll if the pool has too few dictionary answers (&lt; ~20).

So every round has at least one full-board word. 6/9/10-letter pools later are the same filter (`length === size`) — no separate lists required.

**Future free-repeat modifier:**

- Filter seeds with **exactly N unique letters** (`length ≥ N`).
- Pool = those N unique letters; pangram = uses each letter at least once (repeats allowed in words).
- Same seed file; filtered at game time via `letterReuse: 'free'`.

Refresh lists anytime with `npm run sync:words` (fetches wordly’s generated `words-bee.js`).

## Current scope

**In this PR**

- Home entry with **Play Solo**
- Pangram-seeded letter pools (7–8)
- Live word entry with immediate validation + scoring
- 90-second timer and automatic round end
- Solo results (all valid words, found bold, score x/y)
- Continue into another solo round

**Not in this PR**

- Multiplayer rooms / ready-up
- Round modifiers / twists (including free letter-reuse)
- Accounts or persistence

## Rules (MVP defaults)

| Rule | Value |
| --- | --- |
| Timer | 90 seconds |
| Letters | 7 or 8 (always has a full-pool pangram) |
| Min word length | 4 |
| Scoring | 4→2, 5→4, 6→6, 7→9, 8+→12 |
| Letter use | Multiset counts from the shared pool |
| Dictionary | wordly BEE_ANSWERS (no S) |

## Credits

- Word data via [wordly](https://github.com/jakeshake/wordly) (MIT), built from ENABLE, wordfreq, SCOWL, lemminflect, NYT Bee archives, and LDNOOBW.
