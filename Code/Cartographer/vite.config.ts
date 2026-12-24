import { defineConfig } from 'vite'

export default defineConfig({
  server: { open: true },
  // `data/` sits outside src/ so the authored canon stays browsable as plain
  // files. Vite needs explicit permission to serve it in dev.
  resolve: { alias: { '@data': '/data' } },
})
