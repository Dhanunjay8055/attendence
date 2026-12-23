import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/https://github.com/Dhanunjay8055/attendence.git/', // Exact repo name (case-sensitive), with both slashes
})