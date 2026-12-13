# Shared Letters

Everyone gets the same letters, races to find valid words, then reviews the
round results. This repo currently ships **Milestones 1–2**: a solo-playable
web PWA with timed rounds, validation, scoring, results, and replay.

## Stack

- Vite + React + TypeScript
- Installable PWA (`vite-plugin-pwa`)
- Client-side solo play (no accounts, no database)
- Word lists built by `tools/build_words.py` (same sources/filters as
  [wordly](https://github.com/jakeshake/wordly) Spelly Bee, MIT-adapted; unique-letter cap 10 for 6–10 tile pools)

## Run locally

Requires Node 20+ (22 works). From a clean tree:

```bash
rm -rf node_modules
npm install
npm run dev          # Vite (:5173) + PartyKit rooms (:1999)
```

Open the Vite URL, click **Play Solo** or **Play with Friends**.

### Pulling updates (avoids package-lock fights)

`npm install` on macOS often rewrites `package-lock.json` in ways that
block a plain `git pull`. Use:

```bash
npm run pull          # discards local lockfile drift, then ff-only pull
npm run pull:watch    # same, every 15s while you leave npm run dev up
```

Prefer `npm ci` after a pull that changed deps (uses the lockfile as-is).

### Test multiplayer locally (two browsers)

1. Terminal: `npm run dev` (starts web + PartyKit).
2. Window A: Play with Friends → Create room → note the code.
3. Window B (or incognito): Join with that code + a different display name.
4. Host starts the round — both get the same letters; words stay private until time’s up.
5. **Multiple rooms at once:** create another room in a third window with a different code — each code is its own PartyKit room instance.

Guest mode: display name is stored in `localStorage` on this device (returning players see “Playing as …” — not a server account).

> **Note:** The app uses Vite 6 (not Vite 8/Rolldown) so `npm install` works reliably on macOS and Linux without platform-native binding issues.

Other scripts:

```bash
npm test          # unit tests (letters, validation, scoring, seeds)
npm run build     # production build
npm run preview   # serve the production build
npm run build:words  # regenerate dictionary/seeds (needs: pip install wordfreq lemminflect)
```

## How words & letter pools work

You’re not wrong about the pipeline: we take ENABLE as the base and apply the
same automatic filters wordly/NYT Bee use (frequency, SCOWL, NYT accept/reject
archives, blocklists, **no S**). We are **not** hand-weeding. The one Shared
Letters change vs Bee is raising the unique-letter cap from **7 → 10** so
6–10 tile pools work for both strict and free-repeat.

Build with:

```bash
pip install wordfreq lemminflect
npm run build:words   # → tools/build_words.py
```

| File | Role |
| --- | --- |
| `public/dictionary.txt` | **Valid submissions** (~30k) |
| `public/seed-words.txt` | **Pangram seeds** (~16k common words) |

### Validation (`dictionary.txt`)

- Length ≥ **4**, **no S**
- NYT Bee archive verdict when available; otherwise common/SCOWL/inflection fallback
- Not raw ENABLE

### Pangram-guaranteed pools (`seed-words.txt`)

One seed file; filtered at game time:

| Mode | Seed filter | Pool | Pangram means |
| --- | --- | --- | --- |
| **Strict** (MVP default) | `length === N` | those N tiles (multiset) | uses every tile |
| **Free-repeat** (future) | `uniqueLetters === N` | N unique letters | uses each letter ≥ once |

MVP picks N = 7 or 8. 6/9/10 are the same filters (seeds exist for both modes).
Re-roll if a pool has too few answers (~20+).

## Current scope

**In this PR**

- Home entry with **Play Solo**
- Pangram-seeded letter pools (7–8)
- Live word entry with immediate validation + scoring
- 90-second timer and automatic round end
- Solo results (all valid words, found bold, score x/y)
- Continue into another solo round

**Multiplayer (in progress on this branch)**

- Create / join room by code (max 8); host can list a room as **open**
- Join: pick an open room from the list, or enter a private code
- Late join: sit out a round in progress, play starting next round
- Guest display name (local only)
- Shared timer + letters; private words until reveal
- Results: this-round + overall rankings; letter columns + finder dots
- Rematch: host asks **Play again?** → players opt in → host starts next round

**Still later**

- Round modifiers / free letter-reuse UI
- Accounts / persistence
- Deployed PartyKit host (set `VITE_PARTYKIT_HOST`)
- Team / co-op modes (see design brief backlog)

## Design docs

- [`docs/shared-letters-brief.md`](docs/shared-letters-brief.md) — product requirements + post-MVP idea backlog (modifiers, team/co-op, grids, etc.)

## Rules (MVP defaults)

| Rule | Value |
| --- | --- |
| Timer | 90 seconds |
| Letters | 7 or 8 (always has a full-pool pangram) |
| Min word length | 4 |
| Scoring | Bee: 4→1; longer→1 per letter; pangram +7 |
| Letter use | Multiset counts from the shared pool (free-repeat later) |
| Dictionary | `tools/build_words.py` output (no S, ≤10 unique letters) |

## Credits

- Word-list pipeline adapted from [wordly](https://github.com/jakeshake/wordly) (MIT), using ENABLE, wordfreq, SCOWL, lemminflect, NYT Bee archives, and LDNOOBW.
