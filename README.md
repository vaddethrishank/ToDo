# ToDo — Minimal, Production-Grade Demo

>A compact but feature-rich ToDo application showcasing modern backend and frontend engineering, containerization, streaming events, and caching.

## Highlights
- Small, focused ToDo app designed to demonstrate full-stack skills.
- Backend: Go (idiomatic, fast HTTP API).
- Frontend: React + TypeScript with Vite for fast development.
- Infrastructure: Docker + Docker Compose for reproducible environments.
- Data & messaging: Redis for fast caching/state, Kafka for event streaming and decoupled processing.
- Extras: Middleware, authentication scaffolding, and Redis-backed session/cache patterns.

## Architecture (what I built)

- Lightweight REST API in `backend` powering the app and exposing secure endpoints.
- Single-page frontend in `frontend` built with React + TypeScript and Vite.
- Redis provides low-latency caching and quick task lookups.
- Kafka is integrated to publish task events (created/updated/deleted) so other services or processors can subscribe.
- All components are containerized and orchestrated via `docker-compose.yml` for easy local demos or staging deployment.

Diagram placeholders

If you included design images and diagrams, place them in `frontend/public` (or a `docs/images` folder) and reference them here. Example filenames I recommend:

- `frontend/public/architecture.png` — overall system diagram
- `frontend/public/sequence.png` — sequence diagram for create/update flows

## Tech Stack

- Go (backend) — clean, concurrent HTTP API and business logic
- Redis — caching / ephemeral task store / sessions
- Apache Kafka — event streaming for task lifecycle events
- Docker & Docker Compose — local orchestration and reproducible environments
- React + TypeScript + Vite — fast frontend iteration and typesafe UI
- Axios / TanStack Query — data fetching and caching on the client

## Quickstart

Prerequisites

- Docker & Docker Compose installed
- (Optional for local dev) Go toolchain (1.18+ recommended)
- (Optional for frontend dev) Node.js (18+) and npm or pnpm

Run everything with Docker Compose (recommended):

```bash
docker-compose up --build
```

This will build and start the backend, frontend (if configured), Redis, and Kafka containers as defined in `docker-compose.yml`.

Run backend locally (dev):

```bash
cd backend
go run .
```

Run frontend locally (dev):

```bash
cd frontend
npm install
npm run dev
```

The frontend `package.json` includes the following scripts:

- `dev` — starts Vite dev server
- `build` — compiles TypeScript + builds production assets
- `preview` — serves the build locally

## Environment & Configuration

- Use `.env` files or Docker Compose environment sections to pass service endpoints (Redis URL, Kafka brokers, backend port, etc.).
- Example env vars:

- `REDIS_URL=redis://redis:6379`
- `KAFKA_BROKERS=kafka:9092`
- `BACKEND_PORT=8080`

## Design & Implementation Notes

- Event-driven: Task operations publish events to Kafka so you can plug in analytics, notification services, or background processors without changing the core API.
- Cache-first patterns: Redis is used to reduce load and speed up reads; invalidation happens on write operations.
- Containerized development: Docker Compose makes it trivial to spin up Redis and Kafka locally for demos.
- Small codebase: The app intentionally focuses on core concepts (API design, messaging, caching, containerization) rather than feature bloat — great for interviews and demos.

## Where to look in the repo

- `backend` — Go server, handlers, middleware, Redis/Kafka integrations
- `docker-compose.yml` — service definitions for local stack
- `frontend` — React + TypeScript app (Vite)

## Screenshots & Design Assets

Add your polished screenshots, UI mockups, and diagrams to `frontend/public` and reference them here to highlight your design work. Images and symbolic diagrams communicate architecture decisions quickly — include arrows, labels, and short captions.

## Next steps / Improvements (ideas to show during interviews)

- Add end-to-end tests (Cypress / Playwright) to prove frontend/backend integration
- Add CI pipeline to run linters, unit tests, and build artifacts
- Harden auth (JWT rotation, refresh tokens, and secure cookie handling)
- Add observability: Prometheus metrics and Grafana dashboards for request rates and Kafka consumer lag

---

If you'd like, I can:

- Insert your actual architecture images into this README and commit them for you
- Add example `.env.example` and expand `docker-compose.yml` service labels

Enjoy showcasing this app — it's compact, technically rich, and easy to demo.
