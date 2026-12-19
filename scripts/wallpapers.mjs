import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { zipSync } from 'fflate'

// Generate the Lively download from the same self-contained page as the live preview.
const root = new URL('../src/wallpapers/', import.meta.url)
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const dir = new URL(entry.name + '/', root)
  const files = {}
  for (const file of await readdir(dir, { withFileTypes: true })) {
    if (!file.isFile() || file.name.startsWith('.')) continue
    files[file.name] = await readFile(new URL(file.name, dir))
  }
  const info = JSON.parse(files['LivelyInfo.json'])
  for (const name of [info.FileName, info.Preview, info.Thumbnail, 'LivelyProperties.json']) {
    if (name && !files[name]) throw new Error('Missing wallpaper file ' + name)
  }
  const archive = zipSync(files, { level: 6, mtime: new Date(2025, 0, 1) })
  await writeFile(new URL(entry.name + '.zip', root), archive)
}

// Only stage the tested binary. A clean source checkout links to the published Pages copy.
const release = JSON.parse(await readFile(new URL('windows.json', root), 'utf8'))
const folder = new URL('../windows/releases/', import.meta.url)
const target = new URL(release.file, folder)
const local = await readFile(target).catch(error => {
  if (error.code !== 'ENOENT') throw error
})

// Stage the published Windows release on Cloudflare's build host, so visitors
// only need to reach the mirror. Never execute it or publish an unverified copy.
const rehearsal = process.argv.includes('--rehearsal')
async function publishedRelease() {
  const path = 'downloads/koi-garden/' + release.version + '/' + release.file
  if (rehearsal) {
    // Use a read-only copy of the published release for a local rehearsal.
    // A missing Git snapshot falls back to Pages. A bad binary always fails validation below.
    try {
      return execFileSync('git', ['show', 'refs/remotes/origin/gh-pages:' + path],
        { maxBuffer: release.bytes + 1, stdio: ['ignore', 'pipe', 'ignore'] })
    } catch { /* shallow checkout */ }
  }
  const response = await fetch('https://luckyghoststudio.github.io/LuckyWebLab/' + path, {
    signal: AbortSignal.timeout(30000), redirect: 'error',
  })
  if (!response.ok) throw new Error('Windows release fetch failed: ' + response.status)
  return Buffer.from(await response.arrayBuffer())
}

if (local || rehearsal || process.env.CF_PAGES === '1' || process.env.CF_PAGES_URL) {
  const exe = local ?? await publishedRelease()
  if (exe.length !== release.bytes || createHash('sha256').update(exe).digest('hex') !== release.sha256)
    throw new Error('Unexpected Windows binary for Koi Garden ' + release.version)
  if (!local) {
    await mkdir(folder, { recursive: true })
    await writeFile(target, exe, { flag: 'wx' })
  }
  const checksum = release.sha256 + '  ' + release.file + '\n'
  const guide = await readFile(new URL('../guide.txt', folder), 'utf8')
  const zip = zipSync({
    [release.file]: exe,
    [release.file + '.sha256']: Buffer.from(checksum),
    'KoiGarden-Guide.txt': Buffer.from('\uFEFF' + guide.replace(/\r?\n/g, '\r\n')),
  }, { level: 9, mtime: new Date(2025, 0, 1) })
  await writeFile(new URL(release.file + '.sha256', folder), checksum)
  await writeFile(new URL('KoiGarden.zip', folder), zip)
}
