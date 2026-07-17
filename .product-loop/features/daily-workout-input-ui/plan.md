# Structured plan: daily-workout-input-ui

## Human-readable summary

Add a mobile-first **`GET /workout`** page to the existing Express server-rendered app. Users log strength training with exercise name, sets, reps, and weight. Client JavaScript manages dynamic rows and saves to **localStorage** keyed by date—no backend persistence in this slice.

**Task order:** (1) server route and HTML template, (2) client JS for form behavior and storage, (3) mobile CSS, (4) nav link and README.

**Verification:** `node --check server.js` plus manual mobile viewport scenarios documented in `test-plan.md`.

**Accepted gaps:** server-side SQLite persistence deferred (G-1); no automated UI tests (G-2).

**Decisions (ANSWERED):** strength fields only; UI-only with localStorage for same-device refresh.

## Structured plan

<!-- boatstack-plan:v1 -->
```json
{
  "schema_version": 1,
  "feature_id": "daily-workout-input-ui",
  "source_plan_path": "/Users/deibysanchez/.cursor/plans/daily_workout_input_ui_f47f056d.plan.md",
  "spec_path": "feature-spec.md",
  "blocking_questions": [],
  "acceptance_criteria": [
    {
      "id": "AC-1",
      "text": "/workout renders a mobile-first strength logging form with date, exercise cards, set rows (reps + weight), add/remove controls, and save action"
    },
    {
      "id": "AC-2",
      "text": "Saved workouts persist in browser localStorage keyed by ISO date and reload on refresh for the selected date"
    },
    {
      "id": "AC-3",
      "text": "Client validation blocks save when exercise name is empty or no set has reps > 0, with inline error near save"
    },
    {
      "id": "AC-4",
      "text": "Layout uses existing CSS tokens, single column below 680px, touch targets min 44px, dark mode supported"
    },
    {
      "id": "AC-5",
      "text": "Landing page links to /workout and README documents route and localStorage-only storage"
    }
  ],
  "tasks": [
    {
      "id": "T-1",
      "title": "Add GET /workout route and renderWorkoutPage() HTML template",
      "depends_on": [],
      "acceptance_criteria": ["AC-1", "AC-5"],
      "affected_paths": ["server.js"],
      "side_effects": [],
      "validation": [
        {
          "criteria": ["AC-5"],
          "run": "node --check server.js",
          "origin": "Repository test command in project.json",
          "oracle": "Node parser accepts server.js without syntax errors",
          "independence": "pre-existing"
        },
        {
          "criteria": ["AC-1"],
          "run": "Start app and curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/workout; expect 200",
          "origin": "AC-1 route availability",
          "oracle": "HTTP 200 response code",
          "independence": "contract-derived"
        }
      ],
      "rollback_boundary": "Revert server.js changes"
    },
    {
      "id": "T-2",
      "title": "Create public/workout.js with dynamic exercise/set rows, validation, and localStorage",
      "depends_on": ["T-1"],
      "acceptance_criteria": ["AC-2", "AC-3"],
      "affected_paths": ["public/workout.js"],
      "side_effects": [],
      "validation": [
        {
          "criteria": ["AC-2", "AC-3"],
          "run": "Manual browser test: save workout, refresh, verify reload; attempt save with blank name and verify inline error",
          "origin": "Feature spec scenarios 2 and 4",
          "oracle": "Human rubric in test-plan.md",
          "independence": "human"
        }
      ],
      "rollback_boundary": "Delete public/workout.js"
    },
    {
      "id": "T-3",
      "title": "Add mobile-first workout form styles to public/styles.css",
      "depends_on": ["T-1"],
      "acceptance_criteria": ["AC-4"],
      "affected_paths": ["public/styles.css"],
      "side_effects": [],
      "validation": [
        {
          "criteria": ["AC-4"],
          "run": "Manual browser test at 375px viewport and dark mode toggle",
          "origin": "Feature spec scenarios 1 and 5",
          "oracle": "Human rubric: single column, 44px targets, readable dark mode",
          "independence": "human"
        }
      ],
      "rollback_boundary": "Revert styles.css workout-specific classes"
    },
    {
      "id": "T-4",
      "title": "Link /workout from landing page and document in README.md",
      "depends_on": ["T-1"],
      "acceptance_criteria": ["AC-5"],
      "affected_paths": ["server.js", "README.md"],
      "side_effects": [],
      "validation": [
        {
          "criteria": ["AC-5"],
          "run": "Inspect landing page HTML for workout link; read README for /workout and localStorage note",
          "origin": "AC-5",
          "oracle": "Visible link and README text",
          "independence": "human"
        }
      ],
      "rollback_boundary": "Revert README and landing page link"
    }
  ]
}
```
<!-- /boatstack-plan -->
