# Shared Letters

Everyone gets the same letters, races to find valid words, then reviews the
round results. This repo currently ships **Milestones 1–2**: a solo-playable
web PWA with timed rounds, validation, scoring, results, and replay.

## Stack

- Vite + React + TypeScript
- Installable PWA (`vite-plugin-pwa`)
- Client-side solo play (no accounts, no database)
- US English Scrabble-style dictionary (ENABLE word list, length ≥ 3)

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
npm test          # unit tests (letters, validation, scoring)
npm run build     # production build
npm run preview   # serve the production build
```

## Current scope

**In this PR**

- Home entry with **Play Solo**
- Letter-pool generation (7–8 letters, playable mix)
- Live word entry with immediate validation + scoring
- 90-second timer and automatic round end
- Solo results (score, word count, longest, highest-scoring)
- Continue into another solo round

**Not in this PR**

- Multiplayer rooms / ready-up
- Round modifiers / twists
- Accounts or persistence

## Rules (MVP defaults)

| Rule | Value |
| --- | --- |
| Timer | 90 seconds |
| Letters | 7 or 8 |
| Min word length | 3 |
| Scoring | 3→1, 4→2, 5→4, 6→6, 7→9, 8+→12 |
| Letter use | Multiset counts from the shared pool |
