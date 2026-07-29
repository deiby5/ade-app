# Kahunas-Inspired Fitness Coaching MVP

## 1. Outcome

Build a responsive React MVP that demonstrates the core loop of an online fitness
coaching product:

1. A coach creates and manages a client.
2. The coach creates a workout program and assigns it to that client.
3. The coach configures daily habits, nutrition targets, and supplements.
4. The coach switches into the client's simulated view.
5. The client previews and logs workouts, food, and daily check-ins.
6. The coach returns to their dashboard and sees the resulting progress and
   compliance data.

There is no authentication or backend API. All application data and the simulated
active role are persisted in browser `localStorage`.

## 2. MVP scope

### Must-have: coach experience

- Responsive coach dashboard with:
  - Add Client action.
  - Client search.
  - new-client indicator/filter.
  - daily check-in completion overview.
  - quick link to each client's latest check-in.
  - per-client action menu.
  - Switch to Client View action.
- Client management:
  - onboarding questionnaire when creating a client.
  - editable profile and coaching details.
  - starting/current weight and time-in-program snapshot.
  - progress chart and check-in history.
- Exercise library:
  - seeded exercise database.
  - search by name.
  - filters for workout category and muscle group.
  - exercise detail drawer/modal with instructions and demo-video URL.
  - create and edit custom exercises.
- Workout program management:
  - saved-program library.
  - program client count and day count.
  - create, edit, duplicate, delete, and assign actions.
  - day-based workout builder using exercises from the library.
- Check-ins and habits:
  - configure a client's daily habit checklist.
  - dashboard visibility for completed/missed daily check-ins.
  - latest check-in view.
  - weekly summary calculated from daily check-in data.
- Basic nutrition and supplement setup:
  - set daily calorie and macro targets per client.
  - create a simple supplement list and assign it to a client.

### Must-have: client experience

- Simulated client dashboard with:
  - starting weight, current weight, and time-in-program.
  - clean weight-progress chart.
  - today's habits and check-in status.
  - next assigned workout.
- Editable profile.
- Assigned workout calendar:
  - selecting a day previews the workout inline.
  - log sets, reps, weight, duration, and completion.
- Daily check-in:
  - weight, energy, mood, notes, and configured habits.
  - saved entries appear immediately in coach view.
- Check-in history and generated weekly summaries.
- Manual nutrition log:
  - food name, calories, protein, carbohydrates, and fat.
  - totals compared with the coach's targets.
- Read-only assigned supplement list.

### Deferred until after MVP

- Real authentication, accounts, permissions, and multi-device synchronization.
- In-app messaging.
- Q&A section.
- Progress-photo upload and gallery.
- Arbitrary drag-and-drop form builder and multiple check-in template types.
- Nested or sponsor-branded supplement-list hierarchy.
- Advanced supplement-list cloning/versioning workflows.
- MyFitnessPal-style food database, barcode scanning, and external nutrition APIs.
- Combined workout/nutrition/cardio activity feed.
- Dedicated cardio programming beyond a cardio exercise category.
- Exercise-video uploads; the MVP stores a demo URL only.
- Push/email notifications.
- Billing, subscriptions, payments, and coach/team administration.
- Offline conflict handling, analytics, exports, and audit history.

The deferred features should still be represented by extensible data boundaries, but
they should not have placeholder navigation or non-functional controls.

## 3. Technical direction

### Application stack

- React with Vite for the client application.
- React Router for coach/client route separation.
- Existing Express server retained for production static hosting and `/health`.
- React Context plus reducer/selectors for application state; no Redux for the MVP.
- A lightweight chart package for accessible responsive progress charts.
- Plain CSS organized around design tokens and reusable layout/component classes.
- Vitest and React Testing Library for unit/component tests.
- Playwright for the two critical end-to-end demo journeys.

### Persistence boundary

All reads and writes go through a storage service rather than calling `localStorage`
from page components.

```text
React screen
  -> domain action
  -> repository/storage adapter
  -> localStorage
  -> state update
  -> derived dashboard selectors
```

Use one namespaced root key, for example `ade-fitness:mvp`, containing:

- `schemaVersion`
- `activeSession`
- domain collections
- seed-data metadata
- last-updated timestamp

The storage layer must:

- validate parsed values and recover from corrupt JSON.
- apply schema migrations by version.
- use stable IDs from `crypto.randomUUID()`.
- expose typed domain-shaped methods even if the implementation remains JavaScript.
- surface quota/write errors to the UI.
- seed a realistic demo workspace only when no store exists.
- provide an explicit Reset Demo Data action with confirmation.

Do not store credentials, secrets, or sensitive real-client data. This is a
single-browser prototype, not a production health-record system.

## 4. Proposed data model

| Collection | Important fields |
| --- | --- |
| `clients` | id, name, email, status, joinedAt, startingWeight, currentWeight, goals, profile, nutritionTargets, habitIds, supplementListId |
| `exercises` | id, name, category, muscleGroups, instructions, demoUrl, isCustom |
| `programs` | id, name, description, days[], createdAt, updatedAt |
| `programAssignments` | id, clientId, programId, startsOn, active |
| `habitDefinitions` | id, clientId, label, target, active |
| `dailyCheckIns` | id, clientId, date, weight, energy, mood, notes, habitResults |
| `workoutLogs` | id, clientId, assignmentId, programDayId, date, exerciseResults, completedAt |
| `nutritionEntries` | id, clientId, date, foodName, calories, protein, carbs, fat |
| `supplementLists` | id, name, items[] |
| `weightEntries` | id, clientId, date, value, source |

Derived values such as client counts, compliance percentages, latest check-ins,
weekly summaries, nutrition totals, and chart series should be calculated by
selectors rather than duplicated in storage.

### Data invariants

- Every assignment references an existing client and program.
- Every program has at least one day before it can be assigned.
- Deleting a referenced program requires confirmation and archives/deactivates its
  assignment rather than silently deleting client history.
- Dates use local calendar strings in `YYYY-MM-DD`; timestamps use ISO 8601.
- A client can have one active workout assignment in the MVP.
- One daily check-in exists per client per calendar date.
- Nutrition and workout logs remain historical if a target or program later changes.

## 5. Route and navigation map

### Coach routes

- `/coach` — dashboard and compliance overview.
- `/coach/clients` — searchable client list and new-client filter.
- `/coach/clients/new` — onboarding questionnaire.
- `/coach/clients/:clientId` — profile, progress, assignments, and check-ins.
- `/coach/check-ins` — daily overview and latest check-ins.
- `/coach/exercises` — exercise library and custom-exercise editor.
- `/coach/programs` — saved-program library.
- `/coach/programs/new` — workout builder.
- `/coach/programs/:programId/edit` — workout editor.
- `/coach/supplements` — simple supplement lists.

### Client routes

- `/client/:clientId` — client dashboard.
- `/client/:clientId/workouts` — calendar, inline preview, and workout logging.
- `/client/:clientId/check-ins` — daily check-in and history.
- `/client/:clientId/nutrition` — targets and manual food log.
- `/client/:clientId/supplements` — assigned supplements.
- `/client/:clientId/profile` — editable client profile.

A role/view switcher in the application shell changes `activeSession` and routes to
the appropriate dashboard. It must clearly label client view as a simulation.

## 6. UI system and states

Create a compact coaching-product design system before feature pages:

- desktop sidebar and mobile bottom/top navigation.
- page header, cards, stat tiles, tables/lists, filters, tabs, menus, dialogs, forms,
  badges, progress indicators, and empty states.
- consistent success, warning, overdue, and neutral colors.
- WCAG-conscious focus states, labels, contrast, keyboard menus, and dialog behavior.

Every data screen must specify:

- seeded state.
- empty state.
- no-search-results state.
- validation errors.
- corrupt/unavailable storage recovery.
- deletion confirmation.
- mobile and desktop layout.

## 7. Implementation phases

### Phase 0 — React foundation

1. Replace the server-rendered application UI with a Vite React application.
2. Retain Express as the production server and health endpoint.
3. Add routing, application shell, design tokens, responsive navigation, and error
   boundary.
4. Add test runners and basic CI-ready scripts.

Verification:

- development and production builds load without console errors.
- direct navigation to a React route works through Express fallback.
- coach and client shells work at mobile and desktop widths.

### Phase 1 — Mock data platform

1. Define domain schemas, seed fixtures, and schema version.
2. Implement the localStorage adapter, repository methods, reducer, and selectors.
3. Add demo role/client switching and reset-data control.
4. Add visible recovery behavior for corrupt or unavailable storage.

Verification:

- seeded state appears only on first use.
- create/update/delete operations survive reload.
- corrupt JSON recovers without a blank or crashing application.
- derived values are covered by unit tests.

### Phase 2 — Clients and coach dashboard

1. Build add-client onboarding and editable client profile.
2. Build dashboard metrics, client search, new-client filter, compliance overview,
   latest-check-in link, and action menu.
3. Add client snapshot, progress chart, and empty history state.
4. Add Switch to Client View from every client context.

Verification:

- adding a client immediately updates search, counts, and new-client views.
- profile and weight changes persist and update the chart.
- switching view opens the selected client, not a generic client dashboard.

### Phase 3 — Exercises and programs

1. Seed the exercise library and implement category/muscle filters.
2. Add exercise detail and custom-exercise creation/editing.
3. Build program library and day-based workout builder.
4. Add assign, edit, duplicate, and guarded delete actions.
5. Calculate client and day counts from stored relationships.

Verification:

- a coach can create a custom exercise, use it in a program, and assign that program.
- filtering produces correct results and a clear zero-results state.
- counts update after assignment without refresh.

### Phase 4 — Client workouts

1. Build the workout calendar and inline selected-day preview.
2. Build workout logging for sets, reps, weight, duration, and completion.
3. Show the next workout on the client dashboard.
4. Surface completion in the coach's client detail view.

Verification:

- the assigned schedule is calculated from assignment start date and program days.
- selecting a calendar day does not navigate away.
- workout results survive reload and remain tied to the original program day.

### Phase 5 — Check-ins, habits, and progress

1. Add per-client habit configuration.
2. Build the client daily check-in.
3. Build coach daily compliance overview and latest-check-in detail.
4. Generate weekly summaries from daily records.
5. Feed check-in weight into snapshot and progress-chart selectors.

Verification:

- a client cannot create duplicate same-day check-ins.
- completing a check-in immediately changes coach dashboard status.
- weekly totals match the underlying daily fixture data.

### Phase 6 — Nutrition and supplements

1. Add coach-defined nutrition targets.
2. Build manual client food entry and daily macro totals.
3. Add simple supplement-list creation and assignment.
4. Build the read-only client supplement view.

Verification:

- food totals update correctly against targets.
- changing future targets does not alter historical food entries.
- only the assigned supplement list appears in client view.

### Phase 7 — Product hardening

1. Complete responsive layouts, keyboard flows, labels, focus management, and color
   contrast.
2. Add destructive-action confirmations and storage error notifications.
3. Add realistic demo data covering success, empty, overdue, and partial states.
4. Execute the critical end-to-end journeys.
5. Update README with setup, architecture, demo workflow, and localStorage limits.

Verification:

- automated test suite and production build pass.
- no critical accessibility violations in the core journeys.
- the complete demo can be performed from a freshly reset browser.

## 8. Critical acceptance journeys

### Journey A — Coach creates and assigns a plan

1. Reset to demo data and enter coach view.
2. Add a new client through onboarding.
3. Find the client through search.
4. Create a custom exercise.
5. Create a multi-day program containing that exercise.
6. Assign the program, habits, nutrition targets, and supplements.
7. Confirm dashboard counts and client detail reflect the assignments.

### Journey B — Client completes work and coach reviews it

1. Switch from the new client's action menu into simulated client view.
2. Select a workout day and preview it inline.
3. Complete and save the workout.
4. Log food and complete today's daily check-in.
5. Confirm snapshot and chart update.
6. Switch back to coach view.
7. Confirm daily compliance, latest check-in, workout completion, and weekly summary
   reflect the client activity.

These journeys are the MVP release boundary. A feature is not complete merely
because its page renders; it must participate correctly in at least one journey or
support a documented domain invariant.

## 9. Test strategy

### Unit tests

- storage parsing, version migration, and quota errors.
- program schedule generation.
- dashboard and compliance selectors.
- weekly check-in aggregation.
- nutrition macro totals.
- relationship cleanup/archive rules.

### Component tests

- add-client validation.
- search and filters.
- program builder day/exercise editing.
- calendar inline preview.
- daily check-in duplicate prevention.
- role/client switcher.

### End-to-end tests

- Journey A.
- Journey B.
- reload persistence during both journeys.
- reset-demo-data recovery.

### Manual acceptance

- responsive review at approximately 375px, 768px, and 1440px.
- keyboard-only navigation through menus, dialogs, forms, and calendar.
- visual review of empty, error, and populated states.
- localStorage disabled/quota failure behavior.

## 10. Risks and controls

| Risk | Control |
| --- | --- |
| Feature breadth dilutes the core demo | Treat the two acceptance journeys as the release boundary and keep deferred items out of navigation |
| localStorage data becomes tightly coupled to UI | Use repositories, versioned schemas, and derived selectors |
| Browser storage is cleared or unavailable | Show limitations, provide seed/reset controls, and handle write failures |
| Photos/videos exceed browser quota | Defer photo storage and store exercise video URLs only |
| Historical logs change when plans are edited | Store log snapshots/references and archive assignments |
| Coach/client state becomes confused | Persist explicit role and selected client; show a persistent simulation banner |
| React migration breaks Express deep links | Add an SPA fallback and test direct route loading |

## 11. Definition of done

The MVP is ready for stakeholder review when:

- both critical acceptance journeys pass from freshly reset demo data.
- all must-have pages are functional at mobile and desktop sizes.
- all writes use the storage abstraction and persist across reloads.
- no real authentication, backend, or external API is required.
- unit, component, end-to-end, syntax, and production-build checks pass.
- localStorage limitations and deferred scope are documented.
- there are no non-functional controls suggesting deferred features are available.

## 12. Recommended delivery sequence

Implement Phases 0–5 as the first reviewable vertical slice. This proves the central
coach-to-client workflow. Add Phase 6 only after that slice passes its end-to-end
journey, then finish with Phase 7. If schedule pressure requires another cut,
supplements should be deferred before nutrition, and nutrition should be reduced to
targets plus manual daily totals rather than removing check-ins or workouts.
