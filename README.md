# 🏏 Cricket Net Run Rate (NRR) Calculator

A production-quality, fully client-side NRR calculator built with **React 18 (hooks)**,
**Vite**, and **Tailwind CSS**. No backend, no database — all state lives in the browser.

```
NRR = (Total runs scored ÷ Total overs faced) − (Total runs conceded ÷ Total overs bowled)
```

## Three tabs

1. **Single Match** — enter both teams' **Runs**, **Overs** + **Balls** (entered as
   two simple fields — no confusing decimals), **Wickets**, **Match Overs** (with
   T20 / ODI / T10 preset chips) and an **All out** toggle. See each team's NRR to
   3 decimals plus a scoreboard breakdown. Tap **Save to History** to keep a result.
2. **Tournament / Points Table** — add teams and matches, get a live points table
   with Played / Won / Lost / Tied / No-Result / Points and **aggregate** NRR.
   Edit or delete matches and everything recomputes instantly. Export / import
   the whole tournament as JSON.
3. **History** — your saved Single Match calculations, stored only on this device
   and **auto-cleared after 8 hours**. Reload any entry back into the calculator
   or delete it.

> **Friendly naming:** "Overs faced (O.B)" is now **Overs + Balls**, and "Allotted
> overs" is now **Match Overs (full overs per side)** with quick presets.

## Local storage (8-hour history)

Your in-progress Single Match, your Tournament, and your saved History are all
persisted to the browser's `localStorage` and expire automatically after 8 hours
(`src/storage.js`). Nothing is ever sent to a server.

## Cricket accuracy rules implemented

All math lives in the pure, side-effect-free module [`src/nrr.js`](src/nrr.js):

| Rule | Behaviour |
| --- | --- |
| **O.B overs notation** | `47.3` = 47 overs + 3 balls = `47.5` decimal overs (`balls / 6`). Balls digit validated 0–5; `47.7` rejected. |
| **All-out rule** | Bowled out before the quota → the **full allotted overs** are used (e.g. all out in 35.4 of 50 → 50 overs), for both the batting side's "overs faced" and the opponent's "overs bowled". |
| **Reduced / DLS matches** | Per-innings **allotted overs** input (default 50, 20 for T20, or any custom/revised value) feeds the all-out quota and the chase. |
| **Won with balls to spare** | Actual overs faced are used — only being all out triggers the full-quota substitution. |
| **No Result / Abandoned** | Excluded entirely from NRR; still count as played and award no-result points. |
| **Super Over** | Not counted in NRR (never entered into the figures). |
| **Tournament NRR** | **Aggregate**: `Σruns ÷ Σovers`, *not* the average of per-match NRRs. |

### Validation & edge cases
- Rejects balls digit > 5, negative runs, non-integer runs, overs faced > allotted.
- 0 overs faced with runs scored (and not all out) → invalid.
- Division by zero never surfaces — NRR renders as `–`, never `NaN`/`Infinity`.
- Ties still count runs/overs in NRR.
- Positive NRR shown green with an explicit `+`; negative red; numbers monospace, 3 dp.

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run test     # Vitest unit tests (34 tests)
npm run build    # production build to dist/
npm run preview  # preview the production build
```

## Core API (`src/nrr.js`)

```js
oversToDecimal('47.3')                       // → 47.5
effectiveOvers('35.4', 50, true)             // → 50  (all-out full quota)
matchNRR(inningsA, inningsB)                 // → { teamA: {nrr,…}, teamB: {nrr,…} }
tournamentNRR(teams, matches, pointsConfig)  // → sorted standings with aggregate NRR
formatNRR(1.2345)                            // → "+1.235"
validateInnings(innings)                     // → [{ field, message }]
```

Each innings is `{ runs, overs, allotted, allOut }` (overs/allotted are O.B strings
or numbers). Match objects add `{ id, teamA, teamB, status, result }` where
`status` ∈ `Completed | No Result | Abandoned` and `result` is a team id, `'Tie'`,
or `null`.

## Tests

`src/nrr.test.js` covers the rules that matter most:
- O.B conversion (`47.3 → 47.5`, and explicitly *not* `47.3`)
- all-out full-quota substitution
- reduced-overs (DLS) quota
- tournament **aggregate vs average-of-NRRs** trap (proven to diverge)
- No-Result exclusion, tie handling, configurable points, sort order
- formatting (`+`/`−` sign, no `-0.000`, `–` for invalid) and input validation

```
✓ src/nrr.test.js (34 tests)
```

## Tech

React 18 · Vite 5 · Tailwind CSS 3 · Vitest 2 · ES6 modules only. Cricket-themed
green/white palette, card layout, sticky tab bar, zebra-striped points table,
mobile-first responsive.
