# TWD + Vite+: a mini tutorial

A small Vue 3 app, with todos and a release board, on [Vite+](https://viteplus.dev/guide/), tested with [TWD (Test While Developing)](https://twd.dev/). TWD runs your tests in the browser, next to the app, while you code. Vite+ puts the dev server, linter, formatter and build behind one command, `vp`. This repo shows how the two fit together.

![TWD sidebar next to a Vue todo app served by Vite+: a test moves a task on the release board and retries after an error, and then the whole suite turns green](docs/twd-sidebar.gif)

Those are real tests, clicking through the real app in the browser. No backend is running: TWD mocks every request.

| Step                                                           | What you get                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| [1. Watch tests in the browser](#1-watch-tests-in-the-browser) | A sidebar next to your app, added by one plugin to `vp dev`  |
| [2. Read a test](#2-read-a-test)                               | Mock the API, use the page, check the result                 |
| [3. Lint them with vp check](#3-lint-them-with-vp-check)       | Test mistakes caught by the same command that checks the app |
| [4. Run them headlessly](#4-run-them-headlessly)               | The same tests in the terminal, ready for CI                 |
| [5. Contract testing](#5-contract-testing)                     | Mocks that cannot drift from your OpenAPI spec               |
| [6. Code coverage](#6-code-coverage)                           | Which lines your tests never reach                           |
| [7. Video of a test](#7-video-of-a-test)                       | A clip for whoever reviews your pull request                 |
| [8. All of it in CI](#8-all-of-it-in-ci)                       | Two short GitHub Actions workflows                           |

## Start

You need `vp`. [Install it](https://viteplus.dev/guide/) once, and it brings the right Node.js and pnpm for the project.

```sh
vp install
vp dev
```

Open <http://localhost:5173>. The TWD sidebar is on the left.

There is no API in this repo, so the Todos page shows its error state when you open it by hand. Run the tests to see it working.

## 1. Watch tests in the browser

In the sidebar:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`src/twd-tests/todos.twd.test.ts`](src/twd-tests/todos.twd.test.ts) and save. The page reloads with your change, ready to run again.

All it takes is one plugin in [`vite.config.ts`](vite.config.ts), the same `twd()` plugin you would use with plain Vite:

```ts
import { defineConfig, lazyPlugins } from 'vite-plus'
import { twd } from 'twd-js/vite-plugin'

export default defineConfig({
  plugins: lazyPlugins(() => [
    vue(),
    twd({
      testFilePattern: '/**/*.twd.test.ts',
      open: true,
      position: 'left',
      search: true, // filter box
      pace: true, // speed selector
    }),
  ]),
})
```

The plugin only runs in the dev server. `vp build` output has no test code, and `src/main.ts` does not mention TWD. There is no service worker file to commit either: the plugin serves it.

## 2. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `todos.twd.test.ts`:

```ts
it('should complete a todo', async () => {
  // 1. Mock the API, always before the visit
  await twd.mockRequest('getTodos', {
    method: 'GET',
    url: '/api/todos',
    response: todoList,
    status: 200,
  })
  await twd.mockRequest('completeTodo', {
    method: 'PATCH',
    url: '/api/todos/2',
    response: { ...buildTodoApp, completed: true },
    status: 200,
  })

  // 2. Use the page as a person would
  await twd.visit('/todos')
  const checkbox = await screenDom.findByRole('checkbox', {
    name: 'Mark Build Todo App as completed',
  })
  await userEvent.click(checkbox)

  // 3. Check what the app sent, and what the page shows
  const rule = await twd.waitForRequest('completeTodo')
  expect(rule.request).to.deep.equal({ completed: true })
  const remaining = await screenDom.findByText('1 of 3 remaining')
  twd.should(remaining, 'be.visible')
})
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text.

Two things to know about Vue here:

- **Pinia state survives between tests.** `twd.visit` changes the route without reloading the page, so stores keep their data. Reset them in `beforeEach`. Setup stores have no built-in `$reset()`, so [`src/stores/todos.ts`](src/stores/todos.ts) returns its own.
- **Vue updates the page after the current code finishes.** Use `findBy...`, which waits, for anything that appears after a click.

The board at `/board` moves a task before the API answers, and puts it back if the change fails. [`board.twd.test.ts`](src/twd-tests/board.twd.test.ts) checks both: a `delay` on the mock leaves time to see the task in its new group, and a 500 sends it back.

![On the Vue release board, a TWD test moves a task to In progress, sees the change fail and moves it again with Try again](docs/release-board.gif)

The other tests in `todos.twd.test.ts` show more of `mockRequest`: `delay` to see a loading state, a 500 followed by a good response to test Retry, and `status: 0` for a lost connection.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 3. Lint them with vp check

```sh
vp check
```

This is the Vite+ command that formats, lints and type-checks. The TWD tests go through it too, because `vp lint` is Oxlint and Oxlint can load [`twd-lint`](https://twd.dev/linting) as a plugin. There is no ESLint to install and no second command:

```ts
lint: {
  jsPlugins: [{ name: 'twd', specifier: 'twd-lint' }],
  overrides: [
    {
      files: ['**/*.twd.test.{ts,tsx,js,jsx}'],
      rules: {
        'twd/no-focused-tests': 'error',
        'twd/runner-imports': 'error',
        'twd/no-missing-await': 'error',
        'twd/no-request-body': 'error',
      },
    },
  ],
},
```

Remove the `await` before a `twd.waitForRequest(...)` that stands on its own line, and `vp lint` tells you:

```
error twd(no-missing-await): `twd.waitForRequest()` returns a promise. Add `await`, or the test moves on before it finishes.
```

`vp lint --fix` puts it back. The commit hook runs `vp check --fix`, so this happens before the code leaves your machine.

One gap: `vp check` does not type-check inside `.vue` templates. `vp run type-check` runs `vue-tsc`, which does, and CI runs both.

`vp test` is a different thing: it is Vitest, and by default it would also pick up `*.twd.test.ts` and fail, because those tests need a real browser. One line keeps them apart:

```ts
test: {
  exclude: [...configDefaults.exclude, '**/*.twd.test.ts'],
},
```

## 4. Run them headlessly

```sh
vp run test:ci
```

[`twd-cli`](https://twd.dev/ci-execution) starts the dev server, runs the tests in headless Chrome and stops the server. It writes a report to `.twd/report/index.html`.

Some useful options:

```sh
# Only the tests whose name matches
vp exec twd-cli run --test "Creating a todo"

# Look for flaky tests: slow down the CPU and repeat
vp exec twd-cli run --cpu-throttle 6 --repeat 5
```

With pnpm and Vite+, two details matter:

- **Use `vp exec`, not `npx`.** `devEngines` in `package.json` names pnpm, so npm refuses to run here (`EBADDEVENGINES`).
- **Allow puppeteer's install script.** pnpm blocks them by default. `allowBuilds` in [`pnpm-workspace.yaml`](pnpm-workspace.yaml) lets `vp install` download the Chrome that `twd-cli` uses.

## 5. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against [`contracts/todos-3.0.json`](contracts/todos-3.0.json), the OpenAPI spec of the API.

Try it. In [`src/twd-tests/mocks/todos.ts`](src/twd-tests/mocks/todos.ts), give the last todo a date in the wrong format:

```diff
   title: 'Ship it',
   description: '',
-  dueDate: '',
+  dueDate: '25/10/2026',
```

`vp check` is happy, because the type only says `string`. Run `vp run test:ci`. The tests still pass, but the run now fails:

```
MOCK ✗ GET /todos (200): mock "getTodos"
  → response[2].dueDate: must match pattern "^(\d{4}-\d{2}-\d{2})?$"
```

The setup is in [`twd.config.json`](twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/todos-3.0.json",
    "baseUrl": "/api",
    "mode": "error",
    "strict": true
  }
]
```

You will also see warnings (⚠) for responses the spec does not describe, such as a 204 with no content. They don't fail the run.

More: [contract testing](https://twd.dev/contract-testing).

## 6. Code coverage

`vp run test:ci` also collects coverage. Print it, or open it as a page:

```sh
vp run collect:coverage:text
vp run collect:coverage:html   # then open coverage/index.html
```

If `vp dev` is still running, stop it first. `twd-cli` would use that server, which has no coverage turned on.

`.vue` files need to be named twice: in `extension` of the istanbul plugin, and in `nyc report` with `--extension .ts --extension .vue`. Without the second one, `nyc` leaves them out of the report.

Look at the uncovered lines rather than the total. The one in `src/router/index.ts` is the import of the About page, which no test opens: a good first test to write yourself.

More: [coverage](https://twd.dev/coverage).

## 7. Video of a test

```sh
vp exec twd-cli run --record --test "mark a todo as completed"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar.

In a pull request, add the `record` label. The recording workflow then records the tests the branch added and comments a link to the videos. See it in [#2](https://github.com/BRIKEV/twd-vp-vue/pull/2).

The size and speed of the clips are under `record` in `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 8. All of it in CI

| Workflow                                             | When it runs                           | What it does                                                                                                       |
| ---------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [`twd-tests.yml`](.github/workflows/twd-tests.yml)   | Pushes and pull requests to `main`     | Runs `vp check`, `vue-tsc` and the tests, comments the contract report on the pull request and prints the coverage |
| [`twd-record.yml`](.github/workflows/twd-record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos                                               |

Both use [`setup-vp`](https://github.com/voidzero-dev/setup-vp), which installs Node.js, pnpm and Vite+ in one step.

## Project structure

```
contracts/               # OpenAPI spec the mocks are checked against
src/
├── api/                 # API client
├── stores/              # Pinia stores, each with its own $reset()
├── views/               # Home, Todos, Board and About pages
├── components/          # The home page terminal and the new task form
└── twd-tests/           # TWD tests and their mocks
vite.config.ts           # Dev server, TWD, lint, format, commit hook and coverage
twd.config.json          # twd-cli: dev server, contracts, coverage and recording
```

## Other commands

| Command             | What it does                                       |
| ------------------- | -------------------------------------------------- |
| `vp fmt`            | Formats the project, tests included                |
| `vp run build`      | Type-checks and builds for production, without TWD |
| `vp preview`        | Serves the production build                        |
| `vp run type-check` | Type-checks with `vue-tsc`, templates included     |

## Learn more

- [TWD documentation](https://twd.dev/)
- [Vite+ documentation](https://viteplus.dev/guide/)
- The same idea in other setups: [Vue on plain Vite](https://github.com/BRIKEV/twd-vue-example), [VanJS](https://github.com/BRIKEV/twd-vanjs-example), [Hybrids](https://github.com/BRIKEV/twd-hybrids-example) and [Gea](https://github.com/BRIKEV/twd-gea-example)
