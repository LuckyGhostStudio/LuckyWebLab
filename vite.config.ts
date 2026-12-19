import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import garden from './src/wallpapers/windows.json' with { type: 'json' }
import { inlineEntry, inlineOutput, publicSite } from './scripts/entry.ts'

function shareCard(): Plugin {
  const site = publicSite()
  return {
    name: 'gallery-share-card',
    transformIndexHtml(html) {
      return html.replaceAll('__GALLERY_URL__', site)
    },
  }
}

// Let the local development root open the studio without changing either
// public build. The live gallery is still available locally at /index.html.
const studioPreview: Plugin = {
  name: 'studio-preview',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.split('?')[0] === '/') req.url = '/studio.html' + req.url.slice(1)
      next()
    })
  },
}

export default defineConfig({
  base: './',
  plugins: [react(), studioPreview, shareCard(), inlineEntry()],
  build: {
    modulePreload: false,
    cssCodeSplit: false,
    rolldownOptions: {
      output: inlineOutput(garden.version),
    },
  },
})
