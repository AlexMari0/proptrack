/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    plugins: [
      vue(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    test: {
      environment: 'jsdom',
      environmentOptions: {
        // The test page shares the API's origin, so jsdom sends no CORS
        // preflights and the faked API needs no CORS headers.
        jsdom: { url: env.VITE_API_URL || 'http://localhost:8000' },
      },
      setupFiles: ['./src/test/setup.ts'],
    },
  }
})
