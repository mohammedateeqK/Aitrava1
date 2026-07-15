import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // In dev mode we proxy through Vite to avoid CORS.
      // Target = your GCP Cloud Run n8n instance.
      //
      // IMPORTANT: Use /webhook/ for activated workflows (production).
      //            Use /webhook-test/ ONLY when the n8n editor is open in test mode.
      '/api/travel': {
        target: 'https://n8n-68173140252.europe-west1.run.app',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/travel/, '/webhook/travel-assistant'),
      },
      '/api/price-watch': {
        target: 'https://n8n-68173140252.europe-west1.run.app',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/price-watch/, '/webhook/price-watch'),
      },
      '/api/calendar-sync': {
        target: 'https://n8n-68173140252.europe-west1.run.app',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/calendar-sync/, '/webhook/calendar-sync'),
      },
      '/api/ingest': {
        target: 'https://n8n-68173140252.europe-west1.run.app',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/ingest/, '/webhook/travel-knowledge-ingest'),
      },
    },
  },
})
