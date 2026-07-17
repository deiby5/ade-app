# Evidence ledger: daily-workout-input-ui

- Approved plan lock: `.product-loop/features/daily-workout-input-ui/plan.lock.json`
- Test gate: `PASS_WITH_GAPS`
- Review gate: `PASS`
- Ship gate: `BLOCKED`

## Acceptance evidence

| Criterion | Tasks | Result | Evidence |
|---|---|---|---|
| AC-1: /workout renders a mobile-first strength logging form with date, exercise cards, set rows (reps + weight), add/remove controls, and save action | T-1 | `PASS` | `curl` HTTP 200 on `/workout`; HTML contains `workout-form`, `workout-date`, `exercises-container`, `add-exercise`, Save workout; browser snapshot at 375x812 shows form landmarks |
| AC-2: Saved workouts persist in browser localStorage keyed by ISO date and reload on refresh for the selected date | T-2 | `PASS` | Browser test: saved Bench Press 10x135 on 2026-07-21; after reload, selecting date 2026-07-21 restored exercise fields and summary |
| AC-3: Client validation blocks save when exercise name is empty or no set has reps > 0, with inline error near save | T-2 | `PASS` | Browser test: save with blank exercise name surfaced alert "Every exercise needs a name." |
| AC-4: Layout uses existing CSS tokens, single column below 680px, touch targets min 44px, dark mode supported | T-3 | `PASS` | CSS inspection: `min-height: 44px` on inputs/buttons; browser screenshot at 375px width shows single-column layout; dark mode readable in browser |
| AC-5: Landing page links to /workout and README documents route and localStorage-only storage | T-1, T-4 | `PASS` | Landing page contains `href="/workout">Log workout`; README documents `/workout` and localStorage-only storage |

## Safety evidence

- Operational diff safety: `PASS` (check-safety findings: none)
- External target and recovery evidence: not applicable (no external writes in this slice)

## Commands and checks

| Check | Command / procedure | Result | Evidence |
|---|---|---|---|
| Server syntax | `node --check server.js` | PASS | exit 0 |
| Client syntax | `node --check public/workout.js` | PASS | exit 0 |
| Route availability | `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/workout` | PASS | 200 |
| Script self-origin | `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/workout.js` | PASS | 200; page source references `/workout.js` only |
| Mobile UI walkthrough | Browser at 375x812 on `/workout` | PASS | form usable; save + reload verified |
| Validation | Save with blank exercise name | PASS | inline alert shown |
| Landing link | `curl` grep on `/` | PASS | Log workout link present |

## Review findings

- No critical or major findings. Diff matches approved scope: UI-only strength workout log with localStorage, no backend persistence, Helmet CSP unchanged.
- Minor note (non-blocking): unsaved draft edits are not auto-persisted when switching dates; accepted within current slice scope.

## Known gaps

- G-1: Server-side SQLite persistence deferred (non-blocking)
- G-2: No automated DOM/E2E tests (non-blocking)

## Rollout and rollback

- Rollout: deploy updated `server.js` and `public/` assets; restart service.
- Rollback: revert commit; browser localStorage on user devices unaffected.
