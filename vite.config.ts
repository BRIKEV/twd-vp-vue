import { fileURLToPath, URL } from 'node:url'

import { configDefaults, defineConfig, lazyPlugins } from 'vite-plus'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { twd } from 'twd-js/vite-plugin'
import istanbul from 'vite-plugin-istanbul'

// https://vite.dev/config/
export default defineConfig({
  staged: {
    '*': 'vp check --fix',
  },
  lint: {
    jsPlugins: [
      { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
      { name: 'twd', specifier: 'twd-lint' },
    ],
    rules: { 'vite-plus/prefer-vite-plus-imports': 'error' },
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
    options: { typeAware: true, typeCheck: true },
  },
  fmt: {
    semi: false,
    singleQuote: true,
  },
  // TWD tests run in the browser. Without this, `vp test` (Vitest) matches
  // *.twd.test.ts too and fails with "window is not defined".
  test: {
    exclude: [...configDefaults.exclude, '**/*.twd.test.ts'],
    passWithNoTests: true,
  },
  plugins: lazyPlugins(() => [
    vue(),
    // Not in CI, so its button stays out of the recordings
    !process.env.CI && vueDevTools(),
    twd({
      testFilePattern: '/**/*.twd.test.ts',
      open: true,
      position: 'left',
      search: true, // filter box
      pace: true, // speed selector
    }),
    istanbul({
      include: 'src/*',
      exclude: ['node_modules', '**/*.twd.test.ts', '**/twd-tests/**'],
      requireEnv: !process.env.CI,
      extension: ['.ts', '.vue'],
      checkProd: false,
    }),
  ]),
  server: {
    // twd-cli and nyc write HTML here, which would reload an open page
    watch: { ignored: ['**/.twd/**', '**/coverage/**', '**/.nyc_output/**'] },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
