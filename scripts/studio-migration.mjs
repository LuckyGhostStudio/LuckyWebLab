import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { publicSite } from './entry.ts'

const cards = [
  {
    page: '', title: 'LuckyWebLab · 秦线线的创意网页实验室',
    summary: '在《退潮以后》出钩捞金，去《水庭》投喂锦鲤，也可以从自己的图片里取色。',
    image: 'studio.png', alt: '纸团和纸飞机乘风飞过白云', width: 1800, height: 920,
  },
  {
    page: 'koi.html', target: './?utm_source=share#/wallpapers', title: '水庭 · LuckyWebLab',
    summary: '轻点莲叶间的水面投喂锦鲤，长按引鱼，画个大圈唤月。',
    image: 'koi-garden.jpg', alt: '阳光穿过睡莲，五尾锦鲤在池中游动', width: 1200, height: 630,
  },
  {
    page: 'low-tide.html', target: './#/arcade/low-tide', title: '退潮以后 · LuckyWebLab',
    summary: '守着旧栈桥上的绞盘，看准时机出钩。两天十六关，能捞起多少宝贝？',
    image: 'low-tide.png', alt: '戴绿帽的女孩和海鸥在栈桥上等着出钩', width: 1448, height: 1086,
  },
]

function metadata(card) {
  const site = publicSite()
  const { title, summary, page, image, alt, width, height } = card
  return `<title>${title}</title>
    <meta name="description" content="${summary}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="LuckyWebLab">
    <meta property="og:url" content="${site + page}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${summary}">
    <meta property="og:image" content="${site + image}">
    <meta property="og:image:alt" content="${alt}">
    <meta property="og:image:width" content="${width}">
    <meta property="og:image:height" content="${height}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${summary}">
    <meta name="twitter:image" content="${site + image}">
    <meta name="twitter:image:alt" content="${alt}">`
}

export async function prepareMigration(dir, release) {
  const index = dir + '/index.html'
  const html = await readFile(index, 'utf8')
  const gallery = await readFile('index.html', 'utf8')
  const stats = gallery.match(/<meta name="umami-website-id"[^>]+>/)?.[0]
  if (!stats || !html.includes('id="arriving"') || !html.trimEnd().endsWith('</html>')) {
    throw new Error('Missing gallery compatibility markers')
  }
  const home = html.replace(/<meta name="robots"[^>]+>/, stats + '\n    <meta name="studio-shell" content="1">')
    .replace(/<title>[^<]+<\/title>/, metadata(cards[0]))
  await writeFile(index, home)
  // Fragments never reach crawlers. Give each work a static card and a relative
  // landing link. Don't forward arbitrary queries to the app or the stats service.
  for (const card of cards.slice(1)) {
    await writeFile(dir + '/' + card.page, `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    ${metadata(card)}</head>
<body><p><a href="${card.target}">打开${card.title}</a></p>
<script>location.replace(${JSON.stringify(card.target)})</script></body></html>`)
  }
  await copyFile('brand/masters/sky-wind.png', dir + '/studio.png')
  await copyFile('docs/design/low-tide/01-title-B.png', dir + '/low-tide.png')
  await copyFile('public/koi-garden.jpg', dir + '/koi-garden.jpg')
  await writeFile(dir + '/.nojekyll', '')
  const downloads = dir + '/downloads/koi-garden/' + release.version + '/'
  await copyFile('windows/releases/' + release.file + '.sha256', downloads + release.file + '.sha256')

  // Keep user-initiated downloads, social cards and large research sheets out
  // of the offline install. Inline JS/CSS and pond work even under the old SW.
  const assets = (await readdir(dir + '/assets')).sort()
    .filter(name => !/^[A-G]-/.test(name) && /\.(webp|jpg|woff2?)$/.test(name))
    .map(name => 'assets/' + name)
  const documents = cards.map(card => card.page || 'index.html')
  const files = [...documents, ...assets]
  const manifest = {}
  for (const file of files) {
    const body = await readFile(dir + '/' + file)
    manifest[file] = 'sha256-' + createHash('sha256').update(body).digest('base64')
  }
  // Cloudflare Pages redirects .html requests. Fetch canonical same-scope paths
  // directly so the atomic install can still reject redirects and verify bytes.
  const routes = new URL(publicSite()).hostname.endsWith('.pages.dev')
    ? Object.fromEntries(documents.map(file => [file, file === 'index.html' ? './' : file.slice(0, -5)]))
    : {}
  const worker = `const htmlRoutes = ${JSON.stringify(routes)}\n` + await readFile('scripts/studio-worker.js', 'utf8')
  const version = createHash('sha256').update(JSON.stringify(manifest)).update(worker).digest('hex').slice(0, 20)
  await writeFile(dir + '/sw.js', `const version = "${version}"\nconst files = ${JSON.stringify(manifest, null, 2)}\n${worker}`)
}
