import type { Plugin } from 'vite'

// Cloudflare gives each preview a deployment subdomain. Shared cards should
// point at the permanent project URL, even when a preview becomes production.
export function publicSite() {
  const deployment = process.env.CF_PAGES_URL
  if (!deployment) return 'https://luckyghoststudio.github.io/LuckyWebLab/'
  const site = new URL(deployment)
  const project = site.hostname.match(/^(?:[a-z0-9-]+\.)?([a-z0-9-]+)\.pages\.dev$/)
  if (site.protocol !== 'https:' || !project) throw new Error('Invalid CF_PAGES_URL')
  return 'https://' + project[1] + '.pages.dev/'
}

// Keep the first interactive view in the HTML. Leave large downloads on demand.
export function inlineEntry(): Plugin {
  return {
    name: 'inline-entry',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const files = Object.values(bundle)
        const html = files.find(file => file.fileName.endsWith('.html'))
        const js = files.find(file => file.type === 'chunk' && file.isEntry)
        const css = files.find(file => file.fileName.endsWith('.css'))
        if (html?.type !== 'asset' || js?.type !== 'chunk' || css?.type !== 'asset') {
          this.error('Expected an entry, script and stylesheet')
        }
        const page = String(html.source)
          .replace(/<script [^>]+src="[^"]+"[^>]*><\/script>/, '')
          .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css.source + '</style>')
          .replace('</body>', () => '<script type="module">' + js.code.replace(/<\/script/gi, '<\\/script') + '</script>\n</body>')
        if (page.includes(js.fileName) || page.includes(css.fileName) || !page.includes(String(css.source))) {
          this.error('Could not inline entry assets')
        }
        html.source = page
        delete bundle[js.fileName]
        delete bundle[css.fileName]
      },
    },
  }
}

// Both the current gallery and the migration build keep old download URLs.
// Inline JS and CSS resolve asset references relative to index.html.
export function inlineOutput(version: string) {
  return {
    codeSplitting: false,
    entryFileNames: '[name]-[hash].js',
    assetFileNames: ({ names }: { names: readonly string[] }) => {
      if (names.some(name => /^KoiGarden\.(exe|zip)$/.test(name))) {
        return 'downloads/koi-garden/' + version + '/[name][extname]'
      }
      return names.some(name => name.endsWith('.css')) ? '[name]-[hash][extname]' : 'assets/[name]-[hash][extname]'
    },
  }
}
