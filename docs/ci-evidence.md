# CI Pipeline Failure & Recovery Evidence

## Incident 1: Missing Test Script in Frontend CI (Genuine Failure)

- **Repository:** `real-estate-frontend`
- **Date:** 2026-12-13
- **Workflow / Job:** `Frontend CI` (`build-and-test`)
- **Failed Run URL:** `https://github.com/Ahmetb0/real-estate-frontend/actions/runs/49171988642`
- **Failing Commit:** `https://github.com/Ahmetb0/real-estate-frontend/commit/253ee95ab356432d0046a3d7ee8e2532802ac0ef`
- **Fix Commit:** `https://github.com/Ahmetb0/real-estate-frontend/commit/7655b730ce9c3508e64d13e588274e104c7d3681`
- **Recovered (Green) Run URL:** `https://github.com/Ahmetb0/real-estate-frontend/actions/runs/49172170075`

### Symptom

The `Run Tests` step failed with exit code `1` and the error:
`npm error Missing script: "test"`

### Root Cause

The initial CI workflow (`.github/workflows/ci.yml`) executed `npm test`, while the Vite project's `package.json` did not yet define a `"test"` script or contain an initial Vitest test file.

### Corrective Action

1. Added `"test": "vitest run"` to `package.json`.
2. Added `src/test/setup.ts` and an initial smoke test (`src/smoke.test.ts`).
3. Verified `npm test` locally and pushed the fix to `main`.

### Outcome

The pipeline automatically re-ran and passed all stages (`Install dependencies`, `Build`, `Run Tests`). The failure log archive is preserved under `docs/assets/` (if applicable).
