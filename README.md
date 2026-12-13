# EventDesk — Event Ticket Booking System

Full-stack Event Ticket Booking System built for the **Incubyte TDD Kata**. EventDesk provides a RESTful Node.js + TypeScript + PostgreSQL API, JWT authentication with role-based access control (`user` / `admin`), transactional seat locking (`SELECT ... FOR UPDATE`), live Socket.IO updates, and a responsive React + Material UI + Tailwind CSS single-page application featuring category-custom pictorial seat maps.

---

## Key Features

- **Authentication & RBAC:** User registration (with password confirmation), login, `scrypt` salted password hashing, and JWT bearer authentication (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`).
- **Upcoming Events & Multi-Criteria Search:** Browse upcoming events and filter by name, venue, category, date range, and price range (`GET /api/events`, `GET /api/events/search`).
- **Transactional Booking & Cancellation:**
  - Enforces whole-number ticket counts `>= 1`, available seat bounds, and blocks bookings on past or started events (`POST /api/events/:id/book`).
  - Snapshots `unitPrice` and `totalPrice` on the booking record at purchase time.
  - Row-level locking (`FOR UPDATE`) inside PostgreSQL transactions prevents overselling under concurrent requests.
  - Owners can cancel confirmed bookings before the event starts (`POST /api/bookings/:id/cancel`), atomically restoring seats; duplicate cancellations and non-owner cancellations are rejected.
- **Admin Events Desk:** Admin-only endpoints and UI to create, update, and delete events and replenish seat capacity (`POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats`).
- **Real-Time Socket.IO Sync:** Authenticated WebSocket rooms broadcast `event:created`, `event:updated`, `event:deleted`, `event:seats`, and `booking:changed` so seat counts update live across open browser tabs.
- **Category-Custom Pictorial Seat Maps & Responsive UI:** Black-and-pink (`2–4px` border radius) sans/mono design with tailored interactive SVG seat layouts for `movie` / `theatre` screens, `sports` stadium ovals with selectable stands, `comedy` cabaret stages, `concert` fan pits, and `conference` halls.

---

## Project Structure

```text
.
├── backend/
│   ├── migrations/          # SQL schema migrations (0001_init.sql)
│   ├── src/
│   │   ├── cli/             # migrate, seed, and admin promotion scripts
│   │   ├── config/          # Zod-validated environment configuration
│   │   ├── controllers/     # Express controllers & Zod request schemas
│   │   ├── db/              # PostgreSQL pool, transaction wrapper, migrator, UUID helpers
│   │   ├── domain/          # Pure business rules (money, time, event, booking invariants)
│   │   ├── http/            # Error classes & Express middlewares (auth, validation, logging)
│   │   ├── realtime/        # JWT-authenticated Socket.IO server & notifier
│   │   ├── repositories/    # PostgreSQL repositories
│   │   ├── routes/          # Express route definitions
│   │   └── services/        # Application services decoupled via interfaces
│   └── test/
│       ├── unit/            # Domain, service, and HTTP contract tests
│       └── integration/     # Live PostgreSQL, concurrency stampede, and Socket.IO tests
├── frontend/
│   └── src/
│       ├── api/             # RTK Query base & endpoint slices
│       ├── components/      # AppShell, Logo, Footer, Reveal
│       ├── features/        # landing, auth, events (SeatMapPicker), bookings, admin
│       ├── sockets/         # Socket.IO client & RTK Query cache invalidation hook
│       ├── store/           # Redux Toolkit store, authSlice, themeSlice
│       └── theme/           # MUI + Tailwind black/pink theme configuration
├── prompts/                 # Raw AI chat session exports
└── README.md
```

---

## Local Setup & Running

### Prerequisites

- **Node.js** `24.x` (see `.nvmrc`)
- **Yarn** `1.22.x`
- **PostgreSQL** `16+` (tested with PostgreSQL 18)

### 1. Database Setup

Create two PostgreSQL databases locally:

```sql
CREATE DATABASE event_booking;
CREATE DATABASE event_booking_test;
```

### 2. Backend Setup

```bash
cd backend
yarn install
cp .env.example .env
```

Update `backend/.env` with your local PostgreSQL credentials and a strong `JWT_SECRET`:

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgres://postgres:<your-password>@localhost:5432/event_booking
TEST_DATABASE_URL=postgres://postgres:<your-password>@localhost:5432/event_booking_test
JWT_SECRET=replace-with-at-least-32-chars-secret-key
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
```

Run migrations, seed sample accounts/events, and start the API server:

```bash
yarn migrate
yarn seed
yarn dev
```

The backend API and Socket.IO server run at `http://localhost:4000`.

**Seeded Local Accounts (`yarn seed`):**
- **Admin:** `admin@eventdesk.local` / `Admin123!`
- **Attendee:** `demo@eventdesk.local` / `Demo123!`

You can also promote or create an admin user via CLI:

```bash
yarn admin:promote user@example.com [passwordIfNew] [name]
```

### 3. Frontend Setup

In a separate terminal:

```bash
cd frontend
yarn install
yarn dev
```

Open `http://localhost:5173/` in your browser (Vite proxies `/api` and `/socket.io` to `http://localhost:4000`).

---

## API Endpoints Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Application & database readiness check |
| `POST` | `/api/auth/register` | Public | Register a new attendee account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Protected | Get current user profile |
| `GET` | `/api/events` | Protected | List upcoming events (`?includePast=true` for Admin) |
| `GET` | `/api/events/search` | Protected | Search by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | Protected | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel booking before event start & restore seats |

---

## Test Report

### Backend (`cd backend && yarn test:coverage --runInBand`)

- **Result:** **21 test suites passed, 58 tests passed** (15 unit suites + 6 PostgreSQL/Socket.IO integration suites)
- **Coverage:** `84.03%` statements · `86.37%` lines · `100%` across `src/domain/*` (`booking.ts`, `event.ts`, `money.ts`, `time.ts`) · `93.47%` in `src/realtime/*`
- **Highlights:**
  - `test/unit/edge-cases.test.ts` & `test/unit/api-edge-cases.test.ts`: floating-point money invariants, exact start-time boundaries, malformed tokens/hashes, invalid UUIDs, price-snapshot preservation, and search bound validation.
  - `test/integration/stress.test.ts`: 10-way concurrent booking stampede for 4 remaining seats (`4` succeeded `201`, `6` rejected `409`, `0` seats left), SQL multi-filter search, and cascade deletion.
  - `test/integration/realtime.test.ts`: JWT Socket.IO handshake enforcement and live `event:created`, `event:seats`, and `booking:changed` broadcasts.
- **Static Checks:** `yarn lint`, `yarn typecheck`, `yarn format:check`, and `yarn build` all passed.

### Frontend (`cd frontend && yarn test`)

- **Result:** **10 test files passed, 29 tests passed** (Vitest + React Testing Library)
- **Coverage (`vitest run --coverage` on the 28-test run prior to the confirm-password test):** `87.16%` statements/lines overall (`97%` in `features/events`, `96.42%` in `features/admin`, `97.75%` in `features/auth`, `96.23%` in `features/landing`); followed by `yarn test` passing **29/29** tests after adding password-mismatch validation on signup.
- **Static Checks:** `yarn lint`, `yarn typecheck`, and `yarn build` (`tsc -b && vite build`) all passed.

---

## Screenshots

> Add screenshots of the running application under `docs/screenshots/` before final submission:
> - `docs/screenshots/landing-hero.png` — Public landing page & live seat matrix
> - `docs/screenshots/seat-map-cinema.png` — Category-custom pictorial seat selection
> - `docs/screenshots/seat-map-sports.png` — Interactive sports stadium oval & stands
> - `docs/screenshots/my-bookings.png` — Attendee bookings & cancellation view
> - `docs/screenshots/admin-desk.png` — Admin events desk & seat replenishment

---

## My AI Usage

### AI Tools Used
- **Antigravity (AI Coding Assistant):** Used throughout development in a structured Red → Green → Refactor workflow.

### How AI Was Used
- **Architecture & Scaffolding:** Used to scaffold the `backend/` and `frontend/` folder layouts, TypeScript/ESLint/Prettier/Jest/Vitest configurations, PostgreSQL schema migration (`0001_init.sql`), and RTK Query + Socket.IO wiring based on my chosen stack and project structure preferences.
- **TDD & Edge-Case Testing:** Used to draft failing unit, HTTP contract, PostgreSQL concurrency/integration, and React Testing Library test suites prior to implementing domain rules, services, and UI components — including catching native HTML5 form validation blocking custom error alerts in modal dialogs.
- **UI Iteration & Visual Direction:** Directed the AI with explicit design constraints (zero serif fonts, `2–4px` max border radius, black-and-pink palette, custom SVG ticket logo, mobile-friendly drawers/dialogs, and category-specific pictorial seat maps for movies, sports, and comedy).
- **Manual Review & Verification:** Selected all tools/libraries, set up and verified local PostgreSQL credentials/databases, ran manual browser QA across desktop and mobile viewports, and reviewed/refined navigation, signup confirmation validation, and footer interactions.

### Reflection on Workflow Impact
- Writing tests before implementation kept API contracts and domain invariants (such as integer-cents arithmetic, row-level `FOR UPDATE` locking, and pre-start cancellation rules) explicit and verifiable as features evolved.
- Separating repositories behind interfaces (`UserRepository`, `EventRepository`, `BookingRepository`, `RealtimeNotifier`) allowed both fast isolated unit tests and real PostgreSQL/Socket.IO integration tests to run reliably.
- Combining automated suites with hands-on browser testing caught UX gaps quickly — such as missing `Confirm password` validation on signup, redundant header anchors, unlinked footer venue labels, and overly generic typography — allowing rapid targeted fixes.

*(Raw exported AI session logs are stored unedited in `prompts/`.)*
