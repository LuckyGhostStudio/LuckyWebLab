import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import garden from './src/wallpapers/windows.json' with { type: 'json' }

// Cloudflare gives each preview a deployment subdomain. Shared cards should
// point at the permanent project URL, even when a preview becomes production.
function publicSite() {
  const deployment = process.env.CF_PAGES_URL
  if (!deployment) return 'https://luckyghoststudio.github.io/LuckyWebLab/'
  const site = new URL(deployment)
  const project = site.hostname.match(/^(?:[a-z0-9-]+\.)?([a-z0-9-]+)\.pages\.dev$/)
  if (site.protocol !== 'https:' || !project) throw new Error('Invalid CF_PAGES_URL')
  return 'https://' + project[1] + '.pages.dev/'
}

function shareCard(): Plugin {
  const site = publicSite()
  return {
    name: 'gallery-share-card',
    transformIndexHtml(html) {
      return html.replaceAll('__GALLERY_URL__', site)
    },
  }
}

// Keep the first interactive view in the HTML. Leave large downloads on demand.
function inlineEntry(): Plugin {
  return {
    name: 'inline-gallery',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['tide.html'] ?? bundle['studio.html'] ?? bundle['index.html']
        const files = Object.values(bundle)
        const js = files.find(file => file.type === 'chunk' && file.isEntry)
        const css = files.find(file => file.fileName.endsWith('.css'))
        if (html?.type !== 'asset' || js?.type !== 'chunk' || css?.type !== 'asset') {
          this.error('Expected a gallery entry, script and stylesheet')
        }
        const page = String(html.source)
          .replace(/<script [^>]+src="[^"]+"[^>]*><\/script>/, '')
          .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css.source + '</style>')
          .replace('</body>', () => '<script type="module">' + js.code.replace(/<\/script/gi, '<\\/script') + '</script>\n</body>')
        if (page.includes(js.fileName) || page.includes(css.fileName) || !page.includes(String(css.source))) {
          this.error('Could not inline the gallery assets')
        }
        html.source = page
        delete bundle[js.fileName]
        delete bundle[css.fileName]
      },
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
      output: {
        codeSplitting: false,
        // Inline JS and CSS resolve asset references relative to index.html.
        entryFileNames: '[name]-[hash].js',
        assetFileNames: ({ names }) => {
          if (names.some(name => /^KoiGarden\.(exe|zip)$/.test(name))) {
            return 'downloads/koi-garden/' + garden.version + '/[name][extname]'
          }
          return names.some(name => name.endsWith('.css')) ? '[name]-[hash][extname]' : 'assets/[name]-[hash][extname]'
        },
      },
    },
  },
})
