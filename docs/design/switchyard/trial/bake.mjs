// Render once at authoring time. Only the transparent WebP ships in the game.
import { chromium } from '@playwright/test'
import { existsSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const base = fileURLToPath(new URL('../rust-sea/study/', import.meta.url))
const library = resolve(process.env.THREE_ROOT ?? 'node_modules/three')
assert(existsSync(join(library, 'build/three.module.js')))
const host = 'https://bake.localhost/'
const browser = await chromium.launch({
  ...(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {}),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ offline: true })
  await p.route('**/*', (route) => {
    const u = route.request().url()
    if (!u.startsWith(host)) return route.abort()
    const uri = u.slice(host.length)
    if (!uri)
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/build/three.module.js"}}</script>',
      })
    if (uri === 'breaker.glb') return route.fulfill({ path: join(base, uri), contentType: 'model/gltf-binary' })
    if (uri.endsWith('.js')) return route.fulfill({ path: join(library, uri), contentType: 'text/javascript' })
    return route.abort()
  })
  await p.goto(host)
  const data = await p.evaluate(async () => {
    const T = await import('three')
    const { GLTFLoader } = await import('/examples/jsm/loaders/GLTFLoader.js')
    const { scene: unit } = await new GLTFLoader().loadAsync('breaker.glb')
    const scene = new T.Scene()
    scene.add(unit)
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    const w = 192,
      h = 96
    renderer.setSize(w, h)
    const camera = new T.OrthographicCamera(-2.87, 2.87, 1.435, -1.435, 0.1, 20)
    camera.position.set(-3.0, 1.76, 11)
    camera.lookAt(-0.32, 1, 0)
    scene.add(new T.HemisphereLight(0xfff1db, 0x8aa9e7, 1.74))
    function lamp(x, y, z, color, strength) {
      const l = new T.DirectionalLight(color, strength)
      l.position.set(x, y, z)
      scene.add(l)
    }
    lamp(-4, 3, -3, 0xff9843, 9)
    lamp(-3, 3, 3, 0xffce8e, 2.45)
    lamp(3, 4, 1, 0xb4d7ff, 2.4)
    // Finish on a shared palette. Warm chipped paint on exposed seams.
    unit.traverse((o) => {
      if (!o.isMesh || o.material.emissiveIntensity > 1) return
      const geo = o.geometry
      const pos = geo.attributes.position,
        colors = geo.attributes.color
      const v = new T.Vector3()
      for (let j = 0; j < pos.count; j++) {
        v.fromBufferAttribute(pos, j)
        const n = Math.abs(Math.sin(v.x * 633 + v.z * 448 + v.y * 74) * 493.42) % 1
        const tint = new T.Color().fromBufferAttribute(colors, j)
        if (n > 0.93) tint.lerp(new T.Color(0xca713d), 0.48)
        else if (n > 0.78) tint.multiplyScalar(1.65)
        colors.setXYZ(j, tint.r, tint.g, tint.b)
      }
    })
    const node = (n) => unit.getObjectByName(n)
    const atlas = document.createElement('canvas')
    atlas.width = w * 4
    atlas.height = h * 2
    const ctx = atlas.getContext('2d')
    // Slow load, brace, recoil, then release. The feet stay on the deck.
    for (const [i, load] of [0, 0.17, 0.36, 0.56, 0.82, 1, 0.77, 0.4].entries()) {
      node('Hull').position.y = 0.99 - 0.14 * load
      node('Elevation').rotation.z = 0.085 - load * 0.175
      node('Swivel').position.x = -1.51 + (i === 5 ? 0.14 : 0)
      for (const part of ['PortFore', 'PortAft', 'StarboardFore', 'StarboardAft']) {
        const hip = node(part + 'Hip')
        hip.position.y = 0.14 + 0.14 * load
      }
      renderer.render(scene, camera)
      ctx.drawImage(renderer.domElement, (i % 4) * w, Math.floor(i / 4) * h)
    }
    return atlas.toDataURL('image/webp', 0.97)
  })
  assert(data.startsWith('data:image/webp;base64,'))
  const bytes = Buffer.from(data.split(',')[1], 'base64')
  writeFileSync('src/arcade/switchyard/trial/assets/breaker.webp', bytes)
  console.log('8 poses', bytes.length, 'bytes')
} finally {
  await browser.close()
}
