import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa + HashRouter: o build funciona em qualquer hospedagem estática.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
