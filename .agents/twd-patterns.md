# TWD Project Patterns

## Project Configuration

- **Framework**: Vue 3 (vue-router, Vite+ toolchain)
- **Vite base path**: /
- **Dev server port**: 5173
- **App URL**: http://localhost:5173
- **Dev command**: vp dev
- **Default branch**: main
- **Entry point**: src/main.ts
- **Public folder**: public/
- **Type-check command**: vp run type-check
- **Test lint**: twd-lint rules in `vp lint` (oxlint jsPlugin, `vite.config.ts`)
- **Closing run**: full suite

### Runner Commands

twd-cli drives its own headless browser and starts the app with `vp run dev:ci --strictPort` (`webServer` in `twd.config.json`). A dev server that is already up is used and left running, without coverage. Use `vp`, never `npx` or `npm`: `devEngines` pins pnpm.

```bash
# Run all tests
vp run test:ci

# Run specific tests by name (matches "suite > test", case-insensitive; repeatable)
vp exec twd-cli run --test "should render the list"
vp exec twd-cli run --test "should create" --test "should show the error"

# Only the tests this branch added or changed
vp exec twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
vp exec twd-cli run --record --test "should render the list"

# Lint, applying the safe fixes (twd-lint rules run inside vp lint; no dev server needed)
vp lint --fix src
```

Every run writes `.twd/report/`: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

## Standard Imports

```typescript
import { twd, userEvent, screenDom, expect } from 'twd-js'
import { describe, it, beforeEach, afterEach } from 'twd-js/runner'
// Project-specific imports go here (added by user)
```

## Visit Paths

```typescript
await twd.visit('/')
await twd.visit('/todos')
await twd.visit('/board')
await twd.visit('/about')
```

## Standard beforeEach / afterEach

```typescript
import { useTodosStore } from '@/stores/todos'
import { useTasksStore } from '@/stores/tasks'

beforeEach(() => {
  twd.clearRequestMockRules()
  twd.clearComponentMocks()
  useTodosStore().$reset()
  useTasksStore().$reset()
})

afterEach(() => {
  twd.clearRequestMockRules()
})
```

## Client State (Pinia)

Stores are setup stores, so Pinia's built-in `$reset()` is not available — each store
exposes its own `$reset()` that restores its initial state. When adding a new store,
add a `$reset()` to it and call it in `beforeEach`.

## Portals and Dialogs

Use `screenDomGlobal` instead of `screenDom` for elements rendered in portals (modals, dropdowns, tooltips):

```typescript
import { screenDomGlobal } from 'twd-js'
const modal = await screenDomGlobal.findByRole('dialog')
```

## Contract Validation

`twd.config.json` validates mocks under `/api` against `contracts/todos-3.0.json` in strict `error` mode: a mock response that does not match the spec fails the run. Add new endpoints and their error responses to the contract first.

## Vitest

`vp test` is Vitest. `test.exclude` in `vite.config.ts` keeps `*.twd.test.ts` out of it. Run TWD tests with `vp run test:ci`.
