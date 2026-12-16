import { readdir, readFile, writeFile } from 'node:fs/promises'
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
const files = await readdir(folder).catch((error) => {
  if (error.code === 'ENOENT') return []
  throw error
})
if (files.includes(release.file)) {
  const exe = await readFile(new URL(release.file, folder))
  if (exe.length !== release.bytes || createHash('sha256').update(exe).digest('hex') !== release.sha256)
    throw new Error('Unexpected Windows binary for Koi Garden ' + release.version)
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
