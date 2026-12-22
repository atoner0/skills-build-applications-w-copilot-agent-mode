# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep route components in `octofit-tracker/frontend/src/pages`, shared HTTP behavior in `octofit-tracker/frontend/src/api`, and reusable view states in shared components. Use React Router pages for `/activities`, `/teams`, `/leaderboard`, and `/workouts`. Each page will handle loading, empty, and accessible error states, while the shared client applies `VITE_API_BASE_URL` or the relative `/api` base.
- Logic tier decision: Add Express routes and service functions in `octofit-tracker/backend/src` that validate requests, translate Mongoose errors into deliberate 4xx responses, and keep response shapes aligned with the API contract. Do not add authentication.
- Data tier decision: Add the required Mongoose fields, types, references, defaults, and validation to the models. Keep MongoDB persistence on port `27017` and use seed data to provide stable users and teams for linked records.
- Activity tracking approach: Implement validated `POST /api/activities` and `GET /api/activities` first. Verify that `userId` and `teamId` are well-formed, existing IDs before creating an activity, then store `points` and `occurredAt` defaults from the submitted data.
- Team management approach: Implement `POST /api/teams` and `GET /api/teams` next. Reject missing names with `400`, preserve `name` and `mascot`, and expose member IDs or user records in the response according to the existing API contract.
- Leaderboard approach: Aggregate activity points by team after activity and team persistence are working. Sort descending, assign sequential 1-based ranks, and return `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Resolve the requested email to the matching seeded user, derive suggestions from recent or goal-matching activity patterns, and include a focus and reason. Return a deliberate `404` for unknown emails.

## Test plan

- Data tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Purpose: Verify required user, team, activity, and workout fields and Mongoose validation.
  - Run first, then stop and fix only data-model failures before implementation moves upward.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Purpose: Verify activity and team creation/listing, invalid-ID handling, leaderboard ordering, and workout suggestions.
  - Run after the data models pass. Implement the smallest complete feature slice in this order: activities, teams, leaderboard, workout suggestions.
- Frontend command: `npm test --prefix octofit-tracker/frontend -- --run`
  - Purpose: Verify API-backed route rendering and loading, empty, failure, and accessible content states.
  - Run after the API contract passes, starting with shared API behavior and the routes that exercise it.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Purpose: Confirm the completed Express, Mongoose, route, and TypeScript implementation compiles cleanly.
  - Run after API tests pass.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Purpose: Confirm the completed React, Router, API client, and presentation implementation compiles cleanly.
  - Run after frontend tests pass.
