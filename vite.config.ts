import { fileURLToPath, URL } from 'node:url'

import { defineConfig, lazyPlugins } from 'vite-plus'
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
  plugins: lazyPlugins(() => [
    vue(),
    vueDevTools(),
    twd({
      testFilePattern: '/**/*.twd.test.ts',
      open: true,
      position: 'left',
    }),
    istanbul({
      include: 'src/*',
      exclude: ['node_modules', '**/*.twd.test.ts', '**/twd-tests/**'],
      requireEnv: !process.env.CI,
      extension: ['.ts', '.vue'],
      checkProd: false,
    }),
  ]),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
