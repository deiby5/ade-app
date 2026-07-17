# Question ledger: daily-workout-input-ui

| ID | Question | Why it matters | Options | Recommendation | Answer | Source | Status/expiry |
|---|---|---|---|---|---|---|---|
| Q-1 | What kind of workout data should the form capture? | Determines field layout and validation | Strength / Cardio / Both / Simple notes | Strength for v1 | Strength training (exercise name, sets, reps, weight) | Human (plan mode) | ANSWERED |
| Q-2 | Should workouts be saved to SQLite or UI-only? | Determines backend scope and persistence model | SQLite (prod DATABASE_PATH) / UI-only | UI-only first per user choice | UI only for now (no backend persistence) | Human (plan mode) | ANSWERED |
| Q-3 | Should client-side localStorage be used for same-device refresh persistence? | UX on mobile without backend | Yes / No (ephemeral form only) | Yes — improves UX without violating UI-only scope | (implicit via plan acceptance of localStorage) | PROPOSED in source plan | ANSWERED via plan scope |
