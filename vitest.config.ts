import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@myvue/shared': resolve(__dirname, './packages/myvue/shared/src'),
      '@myvue/reactivity': resolve(__dirname, './packages/myvue/reactivity/src'),
      '@myvue/*': resolve(__dirname, './packages/myvue/*/src'),
      '@bedding/reactivity-demo-ii': resolve(
        __dirname,
        './packages/bedding/src/reactivity-demo-ii/src'
      ),
      '@bedding/*': resolve(__dirname, './packages/bedding/src/*/src'),
    },
  },
  test: {
    include: ['**/*/tests/**/*.spec.ts'],
    exclude: ['**/core-3.4.23/**'],
  },
})
