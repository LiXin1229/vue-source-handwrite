import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@myvue/shared': resolve(__dirname, './packages/myvue/shared/src'),
      '@myvue/reactivity': resolve(__dirname, './packages/myvue/reactivity/src'),
      '@myvue/runtime-dom': resolve(__dirname, './packages/myvue/runtime-dom/src'),
      '@myvue/runtime-core': resolve(__dirname, './packages/myvue/runtime-core/src'),
      '@myvue/compiler-core': resolve(__dirname, './packages/myvue/compiler-core/src'),
      '@myvue/*': resolve(__dirname, './packages/myvue/*/src'),

      '@bedding/reactivity-demo-ii': resolve(
        __dirname,
        './packages/bedding/src/reactivity-demo-ii/src'
      ),
      '@bedding/*': resolve(__dirname, './packages/bedding/src/*/src'),

      '@vue/runtime-core': resolve(
        __dirname,
        './packages/vue3/core-3.4.23/packages/runtime-core/src'
      ),
      '@vue/reactivity': resolve(__dirname, './packages/vue3/core-3.4.23/packages/reactivity/src'),
      '@vue/shared': resolve(__dirname, './packages/vue3/core-3.4.23/packages/shared/src'),
      '@vue/*': resolve(__dirname, './packages/vue3/core-3.4.23/packages/*/src'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['**/*/tests/**/*.spec.ts'],
    exclude: ['**/core-3.4.23/**'],
  },
})
