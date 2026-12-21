import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { gardenFiles } from './preloadProducts'

const views = [
  { eye: [0, 1.49, 13.5], target: [0, 2.62, -1.1], lens: 31.5 },
  { eye: [3.56, 1.39, 6.76], target: [0, 2.04, -.65], lens: 44 },
  { eye: [5.55, .69, 4.53], target: [4.78, .52, 2.18], lens: 58 },
]

function disposeModel(root: THREE.Object3D) {
  root.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    if (obj instanceof THREE.InstancedMesh) obj.dispose()
    obj.geometry.dispose()
    if (obj instanceof Reflector) obj.dispose()
    else obj.material.dispose()
  })
}

async function readModel(url: string, signal: AbortSignal, received: (size: number) => void) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const reader = response.body?.getReader()
  if (!reader) return response.arrayBuffer()
  const parts: BlobPart[] = []
  while (true) {
    const part = await reader.read()
    if (part.done) break
    parts.push(part.value)
    received(part.value.length)
  }
  return new Blob(parts).arrayBuffer()
}

export async function createGarden(canvas: HTMLCanvasElement, signal: AbortSignal, status: (s: string) => void) {
  const model = new THREE.Group()
  const decoder = new DRACOLoader().setWorkerLimit(3)
  const loader = new GLTFLoader().setDRACOLoader(decoder)
  let bytes = 0
  let downloaded = 0
  // The architecture and water use Draco. The foliage uses GPU instances.
  // Decode each part as soon as it arrives, while the others are still in flight.
  const results = await Promise.allSettled(gardenFiles.map(async url => {
    const buffer = await readModel(url, signal, size => {
      bytes += size
      if (!signal.aborted) status('正在载入秋庭  ' + (bytes / 1e6).toFixed(1) + ' / 7.7 MB')
    })
    signal.throwIfAborted()
    if (++downloaded === gardenFiles.length) status('正在解析红枫水庭…')
    const part = await loader.parseAsync(buffer, '')
    model.add(part.scene)
  }))
  decoder.dispose()
  const failure = results.find(r => r.status === 'rejected')
  if (signal.aborted || failure) {
    disposeModel(model)
    signal.throwIfAborted()
    throw failure?.reason
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0xc9d4de, .018)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const camera = new THREE.PerspectiveCamera(38, 1, .04, 260)
  const orbit = new OrbitControls(camera, canvas)
  orbit.minDistance = 1
  orbit.maxDistance = 14.7
  orbit.minPolarAngle = 1.19
  orbit.maxPolarAngle = 1.68
  orbit.minAzimuthAngle = -.93
  orbit.maxAzimuthAngle = .93
  orbit.enablePan = false
  const sky = new THREE.HemisphereLight(0xfff7ef, 0xe7c8ab, 1.5)
  const sun = new THREE.DirectionalLight(0xffdbad, 3)
  sun.position.set(-8, 11, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: .1, far: 42 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .01
  sun.shadow.bias = -.00012
  scene.add(sky, sun, model)
  for (const [x, z] of [[-6.06, -3.9], [6.06, -3.9], [4.7, -.95], [4.78, 2.18], [-6.17, 3.4]]) {
    const lamp = new THREE.PointLight(0xffaf65, 4.2, 6)
    lamp.position.set(x, .68, z)
    scene.add(lamp)
  }
  model.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    const m = obj.material as THREE.MeshStandardMaterial
    const name = m.name
    if (name.startsWith('Water')) {
      // Reuse the authored wave mesh. The reflector's local normal is +Z.
      obj.visible = false
      const surface = new Reflector(obj.geometry.rotateX(Math.PI / 2), {
        color: 0x607e76, textureWidth: 1536, textureHeight: 1024, clipBias: .002, multisample: 2,
      })
      surface.rotation.x = -Math.PI / 2
      scene.add(surface)
      return
    }
    if (/^(Hills|Cryptomeria)/.test(name)) {
      m.color.lerp(new THREE.Color(0x8c9da9), .65)
      return
    }
    if (/^(Mulberry|Concealed)/.test(name)) {
      m.emissive.set(0xffbf87)
      m.emissiveIntensity = 1.35
      return
    }
    if (name.startsWith('Acer')) m.side = THREE.DoubleSide
    obj.castShadow = !/^(Vein|Long grain|Mortar|Smoked cedar)/.test(name)
    obj.receiveShadow = true
  })

  let current = 0
  let frame = 0
  function draw() {
    if (frame || signal.aborted) return
    frame = requestAnimationFrame(() => {
      frame = 0
      renderer.render(scene, camera)
    })
  }
  function light(dusk: boolean) {
    sun.intensity = dusk ? .48 : 3.1
    sun.color.set(dusk ? 0xff9060 : 0xffdaa3)
    sky.color.set(dusk ? 0x789ce3 : 0xf3f6ff)
    sky.intensity = dusk ? .68 : 1.46
    scene.background = new THREE.Color(dusk ? 0x233f67 : 0xcbd9e5)
    scene.fog!.color.copy(scene.background)
    renderer.shadowMap.needsUpdate = true
    draw()
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    camera.aspect = w / h
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(18 / views[current].lens / Math.max(.78, Math.min(1.78, camera.aspect))))
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    draw()
  }
  function view(i: number) {
    current = i
    orbit.target.fromArray(views[i].target)
    camera.position.fromArray(views[i].eye)
    orbit.update()
    resize()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  orbit.addEventListener('change', draw)
  view(0)
  light(false)
  return {
    light, view,
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      orbit.dispose()
      disposeModel(scene)
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}

export type Garden = Awaited<ReturnType<typeof createGarden>>
