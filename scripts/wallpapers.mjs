import { readdir, readFile, writeFile } from 'node:fs/promises'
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
