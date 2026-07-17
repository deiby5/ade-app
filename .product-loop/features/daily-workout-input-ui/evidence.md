# Evidence ledger: daily-workout-input-ui

- Approved plan lock: pending
- Test gate: `BLOCKED`
- Review gate: `BLOCKED`
- Ship gate: `BLOCKED`

## Acceptance evidence

| Criterion | Tasks | Result | Evidence |
|---|---|---|---|
| AC-1: /workout renders a mobile-first strength logging form with date, exercise cards, set rows (reps + weight), add/remove controls, and save action | T-1 | `BLOCKED` | |
| AC-2: Saved workouts persist in browser localStorage keyed by ISO date and reload on refresh for the selected date | T-2 | `BLOCKED` | |
| AC-3: Client validation blocks save when exercise name is empty or no set has reps > 0, with inline error near save | T-2 | `BLOCKED` | |
| AC-4: Layout uses existing CSS tokens, single column below 680px, touch targets min 44px, dark mode supported | T-3 | `BLOCKED` | |
| AC-5: Landing page links to /workout and README documents route and localStorage-only storage | T-1, T-4 | `BLOCKED` | |

## Safety evidence

- Operational diff safety: `BLOCKED`
- External target and recovery evidence: pending

## Commands and checks

## Review findings

## Known gaps

## Rollout and rollback
