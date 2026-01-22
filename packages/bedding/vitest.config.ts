import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@myvue/shared': resolve(__dirname, '../myvue/shared/src'),
      '@myvue/reactivity': resolve(__dirname, '../myvue/reactivity/src'),
      '@myvue/*': resolve(__dirname, '../myvue/*/src'),
      '@bedding/reactivity-demo-ii': resolve(__dirname, './src/reactivity-demo-ii/src'),
      '@bedding/*': resolve(__dirname, './src/*/src'),
    },
  },
})
