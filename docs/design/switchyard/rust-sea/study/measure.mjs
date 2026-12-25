// A controlled asset cost comparison, not a benchmark of device frame rates.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

const library = resolve(process.env.THREE_ROOT ?? 'node_modules/three')
const study = fileURLToPath(new URL('.', import.meta.url))
const model = readFileSync(join(study, 'breaker.glb'))
const v1 = readFileSync('offline/switchyard/index.html')
const sample = join(library, 'cost-probe.js')
const modules = await build({
  root: library,
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  plugins: [
    {
      name: 'measure',
      resolveId(id) {
        if (id === sample) return id
      },
      load(id) {
        if (id === sample)
          return `
      import {WebGLRenderer, Scene, OrthographicCamera, Box3, HemisphereLight, DirectionalLight} from 'three'
      import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
      window.probe={WebGLRenderer,Scene,OrthographicCamera,Box3,HemisphereLight,DirectionalLight,GLTFLoader}
    `
      },
    },
  ],
  build: { write: false, minify: true, rolldownOptions: { input: sample } },
})
const chunks = modules.output.filter((m) => m.type === 'chunk')
assert.equal(chunks.length, 1)
const code = Buffer.from(chunks[0].code)
for (const [name, buf] of Object.entries({ v1, code, model }))
  console.log(name, { bytes: buf.length, gzip: gzipSync(buf).length })

const browser = await chromium.launch({
  ...(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {}),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [740, 360],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      offline: true,
    })
    await p.setContent(v1.toString())
    await p.locator('#primary').tap()
    await p.waitForSelector('main[data-mode="playing"]')
    const box = await p.locator('canvas').boundingBox()
    console.log({ width, height, canvas: box.width, enemy22: (22 * box.height) / 270 })
    await p.close()
  }
  const p = await browser.newPage({ offline: true })
  const host = 'https://cost.localhost/'
  await p.route('**/*', (route) => {
    switch (route.request().url()) {
      case host:
        return route.fulfill({
          body: '<script type="module" src="probe.js"></script>',
          contentType: 'text/html',
        })
      case host + 'probe.js':
        return route.fulfill({ body: code, contentType: 'text/javascript' })
      case host + 'unit.glb':
        return route.fulfill({ body: model, contentType: 'model/gltf-binary' })
      default:
        return route.abort()
    }
  })
  await p.goto(host)
  const result = await p.evaluate(async () => {
    const T = window.probe
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    const { scene: unit } = await new T.GLTFLoader().loadAsync('unit.glb')
    const scene = new T.Scene()
    const box = new T.Box3().setFromObject(unit, true)
    const scale = 22 / (box.max.y - box.min.y)
    const width = (box.max.x - box.min.x) * scale
    const center = ((box.max.x + box.min.x) * scale) / 2
    unit.scale.setScalar(scale)
    const sun = new T.DirectionalLight(0xffdbc0, 3)
    sun.position.set(-4, 5, 2)
    scene.add(sun, new T.HemisphereLight(0xf1faff, 0xb6bbc7, 1.6))
    const camera = new T.OrthographicCamera(-240, 240, 135, -135, 1, 256)
    camera.position.z = 128
    renderer.setSize(960, 540)
    const units = []
    const scenes = []
    for (let i = 0; i < 4; i++) {
      const copy = unit.clone()
      copy.position.set((i - 1.5) * 102 - center, -11, 0)
      scene.add(copy)
      units.push(copy)
      if (i === 0 || i === 3) {
        renderer.render(scene, camera)
        const { calls, triangles } = renderer.info.render
        scenes.push({ units: units.length, calls, triangles })
      }
    }
    // Sample the same side view at double logical resolution with eight barrel angles.
    for (const copy of units) scene.remove(copy)
    scene.add(unit)
    unit.position.set(-center, -11, 0)
    const tight = new T.OrthographicCamera(-36, 36, 14, -14, 1, 256)
    tight.position.z = 128
    const atlas = document.createElement('canvas')
    atlas.width = 4 * 144
    atlas.height = 2 * 56
    const g = atlas.getContext('2d')
    renderer.setSize(144, 56)
    for (let i = 0; i < 8; i++) {
      unit.getObjectByName('Elevation').rotation.z = 0.12 - i * 0.04
      renderer.render(scene, tight)
      g.drawImage(renderer.domElement, (i % 4) * 144, Math.floor(i / 4) * 56)
    }
    const blob = await new Promise((resolve) => atlas.toBlob(resolve, 'image/webp', 0.92))
    const rgba = g.getImageData(0, 0, atlas.width, atlas.height).data
    let visible = 0
    for (let j = 3; j < rgba.length; j += 4) if (rgba[j]) visible++
    return { scenes, width, atlas: blob.size, type: blob.type, visible, decoded: rgba.length }
  })
  console.log(result)
  assert.equal(result.type, 'image/webp')
  assert(result.visible > 8000)
  assert.equal(result.scenes[1].calls, result.scenes[0].calls * 4)
} finally {
  await browser.close()
}
