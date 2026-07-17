# Test plan: daily-workout-input-ui

| Requirement/risk | Check | Oracle/source | Command or procedure | Result/evidence | Owner |
|---|---|---|---|---|---|
| AC-5 / server syntax | Node syntax check on server.js | Repository test command in project.json | `node --check server.js` | PASS (exit 0) | Developer |
| AC-1 / route renders | GET /workout returns 200 HTML with form landmarks | Manual HTTP check | `curl` on `/workout` + browser snapshot | PASS (200; form landmarks present) | Developer |
| AC-1 / mobile layout | Single column, 44px tap targets at ~375px width | Human rubric in feature spec | Browser at 375x812 | PASS (single-column layout; CSS min-height 44px) | Developer |
| AC-2 / localStorage persistence | Save reloads same date data after refresh | Manual scenario 2 in feature spec | Browser save + date reload test | PASS (Bench Press restored for 2026-07-21) | Developer |
| AC-3 / validation | Blank exercise name blocks save with inline error | Manual scenario 4 in feature spec | Browser save with blank name | PASS (alert: Every exercise needs a name.) | Developer |
| AC-4 / dark mode | Form readable under prefers-color-scheme: dark | Manual scenario 5 in feature spec | Browser screenshot in dark mode | PASS (readable contrast) | Developer |
| CSP / scripts | workout.js loads from self origin only | Helmet CSP in server.js | Page source + `curl /workout.js` | PASS (200 from same origin) | Developer |

## Required regression checks

- `node --check server.js` after editing server.js — PASS

## Independent verification

- Manual mobile viewport walkthrough per feature spec scenarios — PASS

## Skipped checks and accepted risk

- No automated DOM or E2E tests (accepted gap G-2)
- No cross-browser matrix beyond developer manual check
