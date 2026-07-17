# Feature spec: daily-workout-input-ui

## Outcome boundary

- Domain: fitness / strength training log
- Actor: individual user logging their own daily workout on a phone or narrow viewport
- Input: exercise name, sets, reps, weight per set; date (defaults to today)
- Output: saved daily workout visible in a read-only summary on the same page
- User-visible goal: log today's strength workout quickly on mobile without backend setup
- Next operator: developer implementing the approved plan
- Verification boundary: manual mobile viewport checks plus `node --check server.js`

## Problem and outcome

The app is deployed as a fitness app but has no workout logging UI. Users need a mobile-friendly way to record strength training (exercise, sets, reps, weight) for a given day. Data should persist on the same device between refreshes without requiring database work yet.

## Non-goals

- SQLite or server-side persistence (`DATABASE_PATH` integration)
- POST/API routes or server-side validation
- Auth, multi-user, or cross-device sync
- Exercise catalog/autocomplete, rest timers, PR tracking, history browsing beyond same-day summary
- Automated behavioral tests (no test framework in repo today)

## Scenarios

1. **Log a workout on phone:** User opens `/workout`, adds exercises and sets, taps Save; summary updates.
2. **Resume after refresh:** User reloads the page on the same date; previously saved entries reload from localStorage.
3. **Switch dates:** User changes the date picker; form loads that date's saved data or shows empty state.
4. **Validation failure:** User tries to save with blank exercise name; inline error appears, save is blocked.
5. **Dark mode:** User with `prefers-color-scheme: dark` sees readable form and summary.

## Acceptance criteria

- AC-1: `/workout` renders a mobile-first strength logging form with date, exercise name, sets (reps + weight), add/remove controls, and save action.
- AC-2: Saved workouts persist in browser localStorage keyed by ISO date and reload on refresh for the selected date.
- AC-3: Client validation blocks save when an exercise name is empty or no set has reps > 0; error is shown inline near save.
- AC-4: Layout uses existing design tokens, stacks to single column below 680px, and uses touch-friendly tap targets (min 44px).
- AC-5: Landing page links to `/workout`; README documents the route and localStorage-only storage.

## Interfaces and data

**Route:** `GET /workout` — server-rendered HTML page.

**Client storage key:** `ade-workouts` — object keyed by `YYYY-MM-DD`:

```json
{
  "2026-07-17": {
    "exercises": [
      {
        "name": "Bench Press",
        "sets": [{ "reps": 10, "weight": 135 }]
      }
    ]
  }
}
```

**Files affected:** `server.js`, `public/workout.js` (new), `public/styles.css`, `README.md`.

## Invariants and trust boundaries

- No server receives or stores workout data in this slice.
- Helmet CSP remains `'self'` for scripts and styles; no inline script required.
- HTML escaping via existing `escapeHtml()` for any server-rendered dynamic text.

## Failure and recovery behavior

- localStorage unavailable (private mode quota): show inline error on save attempt; form remains editable.
- Empty date with no saved data: show empty-state prompt.
- Invalid stored JSON: discard corrupt entry for that date and start fresh (console warning only).

## Observability

- No server-side logging of workout content.
- Existing `/health` unchanged.

## Rollout and rollback

- Rollout: deploy static assets and server route with normal app restart.
- Rollback: revert commit; localStorage data on user devices is unaffected.

## Linked questions, ADRs, and gaps

- See `questions.md` for answered product decisions.
- See `gaps.md` for deferred server persistence.
