# Gap ledger: daily-workout-input-ui

| ID | Expected | Actual | Impact/severity | Why deferred | Owner | Revisit trigger | Acceptance criteria | Ship blocking? |
|---|---|---|---|---|---|---|---|---|
| G-1 | Workouts persist server-side in SQLite per production runbook | No backend persistence; localStorage only | Medium — data not shared across devices or browsers | User chose UI-only slice | Product owner | When server persistence is requested | N/A for this slice | No |
| G-2 | Automated behavioral/UI tests | Manual verification only | Low — regression risk on form logic | No test framework in repo | Developer | When test harness is added | N/A for this slice | No |
