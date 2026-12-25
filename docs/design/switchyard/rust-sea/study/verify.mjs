// Render the exported model in a real offline WebGL2 context. No site or game dependencies.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const study = fileURLToPath(new URL('.', import.meta.url))
const library = resolve(process.env.THREE_ROOT ?? 'node_modules/three')
assert(
  existsSync(join(library, 'build/three.module.js')),
  'Set THREE_ROOT to the local three@0.180.0 directory',
)
const host = 'https://study.localhost/'
const browser = await chromium.launch({
  ...(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {}),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1056, height: 660 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/*', async (route) => {
    const url = route.request().url()
    if (!url.startsWith(host)) return route.abort()
    const uri = url.slice(host.length)
    if (!uri)
      return route.fulfill({
        contentType: 'text/html',
        body: '<style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/build/three.module.js"}}</script>',
      })
    if (uri === 'breaker.glb')
      return route.fulfill({ path: join(study, uri), contentType: 'model/gltf-binary' })
    if (!uri.endsWith('.js')) return route.abort()
    return route.fulfill({ path: join(library, uri), contentType: 'application/javascript' })
  })
  await page.goto(host)
  const result = await page.evaluate(async () => {
    const T = await import('three')
    const { GLTFLoader } = await import('/examples/jsm/loaders/GLTFLoader.js')
    const { RoomEnvironment } = await import('/examples/jsm/environments/RoomEnvironment.js')
    const { scene: model } = await new GLTFLoader().loadAsync('breaker.glb')
    const scene = new T.Scene()
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(innerWidth, innerHeight)
    document.body.appendChild(renderer.domElement)
    scene.add(model)
    const camera = new T.OrthographicCamera(-2.52, 2.52, 1.575, -1.575, 0.1, 50)
    const focus = new T.Vector3(-0.37, 0.845, 0)
    camera.position.set(0, 1.02, 8)
    camera.lookAt(focus)
    renderer.render(scene, camera)
    const { calls, triangles } = renderer.info.render
    const nodes = [
      'Hull',
      'Swivel',
      'Elevation',
      ...['PortFore', 'PortAft', 'StarboardFore', 'StarboardAft'].flatMap((side) =>
        ['Hip', 'Knee', 'Claw'].map((n) => side + n),
      ),
    ]
    const from = (node) => model.getObjectByName(node)
    for (const name of nodes) if (!from(name)) throw Error('Missing pivot ' + name)
    const bounds = new T.Box3().setFromObject(model, true)
    const generator = new T.PMREMGenerator(renderer)
    scene.environment = generator.fromScene(new RoomEnvironment(), 0.03).texture
    scene.environmentIntensity = 0.47
    scene.background = new T.Color(0x8499a4)
    scene.fog = new T.Fog(0x8197a2, 9.4, 14)
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.02
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    function sun(color, intensity, x, y, z) {
      const lamp = new T.DirectionalLight(color, intensity)
      lamp.position.set(x, y, z)
      scene.add(lamp)
      return lamp
    }
    const key = sun(0xffebd6, 2.3, -4, 6, 2)
    key.castShadow = true
    key.shadow.mapSize.set(1536, 1536)
    key.shadow.normalBias = 0.007
    key.shadow.bias = -0.00015
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.1, far: 20 })
    key.shadow.camera.updateProjectionMatrix()
    sun(0xffb77e, 4.5, 1.75, 2.45, -3.75)
    sun(0xa3d7ff, 1.11, 1, 2, 4)
    const floor = new T.Mesh(
      new T.BoxGeometry(60, 7, 1.8),
      new T.MeshStandardMaterial({ color: 0x18232c, roughness: 0.79, metalness: 0.1 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.901
    floor.receiveShadow = true
    scene.add(floor)
    const strip = new T.Mesh(
      new T.BoxGeometry(60, 0.021, 0.01),
      new T.MeshStandardMaterial({ color: 0x83634c }),
    )
    strip.position.set(0, -0.055, 3.5)
    scene.add(strip)
    model.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = o.receiveShadow = true
      if (o.material.emissiveIntensity > 1) o.material.toneMapped = false
    })
    const pose = (angle, el, gunAngle = 0) => {
      const direction = new T.Vector3(
        Math.sin(angle) * Math.cos(el),
        Math.sin(el),
        Math.cos(angle) * Math.cos(el),
      )
      camera.zoom = el > 0.1 ? 1.125 : 1
      camera.updateProjectionMatrix()
      camera.position.copy(focus).addScaledVector(direction, 8)
      camera.lookAt(focus)
      from('Elevation').rotation.z = -gunAngle
      renderer.render(scene, camera)
    }
    const point = () => from('ElevationMesh').localToWorld(new T.Vector3(-2.72, 0.925, 0))
    pose(0, 0)
    const origin = point()
    pose(-0.651, 0.26, 0.14)
    const moved = point().distanceTo(origin)
    window.pose = pose
    return { bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() }, triangles, calls, moved }
  })
  console.log(result)
  assert(result.triangles > 0 && result.triangles < 10000)
  assert(result.calls <= 20)
  // 1.08 is the distance from the muzzle sample to the pitch pivot.
  assert(Math.abs(result.moved - 2 * 1.08 * Math.sin(0.14 / 2)) < 0.0001)
  assert(Math.abs(result.bounds.min[1]) < 0.0001)
  await page.screenshot({ path: join(study, 'turn.png') })
  await page.evaluate(() => window.pose(0, 0.018))
  await page.screenshot({ path: join(study, 'side.png') })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
