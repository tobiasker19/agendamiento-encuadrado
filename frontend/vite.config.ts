import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // En desarrollo, las llamadas a /api se reenvían a Flask.
    // Así frontend y backend comparten dominio y la cookie de sesión funciona sin CORS.
    proxy: {
      '/api': 'http://127.0.0.1:5000',
    },
  },
})
