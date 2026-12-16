import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import garden from './src/wallpapers/windows.json' with { type: 'json' }

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        assetFileNames: ({ names }) =>
          names.some((name) => /^KoiGarden\.(exe|zip)$/.test(name))
            ? `downloads/koi-garden/${garden.version}/[name][extname]`
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
})
