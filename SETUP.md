# Setup Guide (`real-estate-frontend`)

This guide explains how to configure, run, test, and containerize `real-estate-frontend` locally.

## Prerequisites

- **Node.js** `22.x` (LTS) and **npm** `10+`
- **Docker** and **Docker Compose** (v2) for containerized builds and smoke tests

## Environment Configuration

1. Create a local `.env` file from the provided template:

   ```bash
   cp .env.example .env
   ```

   On PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Review the variables in `.env`:

   ```env
   VITE_API_URL=http://localhost:8080
   ```

   - `VITE_API_URL` defines the backend API base URL read by `src/config.ts` (`API_BASE_URL`), defaulting to `http://localhost:8080` when unset.
   - **Never commit `.env`, `.env.local`, or real credentials.** Only `.env.example` should be tracked in Git.

## Local Development Commands

Install dependencies cleanly from the lockfile:

```bash
npm ci
```

Start the Vite development server:

```bash
npm run dev
```

Run the Oxlint linter:

```bash
npm run lint
```

Run the Vitest unit test suite:

```bash
npm test
```

Build the TypeScript and Vite production bundle (`dist/`):

```bash
npm run build
```

## Running with Docker Compose

Build and start the production Nginx container on port `5173`:

```bash
docker compose up --build
```

Optional overrides:

- `FRONTEND_IMAGE_TAG` sets the Docker image tag (defaults to `latest`).
- `VITE_API_URL` sets the API URL baked into the production bundle at build time (defaults to `http://localhost:8080`).

To stop and remove the container:

```bash
docker compose down
```

## Health & Smoke Check

Once the container is running via Docker Compose, verify both the `/health` endpoint and the SPA root route:

```bash
curl -i http://localhost:5173/health
curl -I http://localhost:5173/
```

Expected responses:

- `GET /health` returns `HTTP/1.1 200 OK` with body `OK`.
- `GET /` returns `HTTP/1.1 200 OK` serving `index.html`.
