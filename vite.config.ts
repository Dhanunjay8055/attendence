import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/attendence/', // Exact repo name (case-sensitive), with both slashes
})