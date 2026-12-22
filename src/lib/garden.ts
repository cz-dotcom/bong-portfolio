import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { fallingMaples, stillCourt } from './gardenMotion'
import { asset } from './asset'
import { shadeGarden, waterSurface, lanterns } from './gardenMaterials'
import { gardenFiles, gardenMaps } from './preloadProducts'

const views = [
  { eye: [0, 1.49, 13.5], target: [0, 1.49, -1], lens: 31.5, shift: .071 },
  { eye: [2.76, 2.35, 8.42], target: [-.60, .94, -1], lens: 30, shift: 0 },
  { eye: [5.55, .69, 4.53], target: [4.78, .52, 2.18], lens: 58, shift: 0 },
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
  // Vite's dependency prebundler relocates the relative decoder URLs in dev.
  const manager = new THREE.LoadingManager()
  if (import.meta.env.DEV) manager.setURLModifier(url =>
    asset(url.endsWith('.wasm') ? 'static/draco_decoder_gltf.wasm' : 'static/draco_wasm_wrapper_gltf.js'))
  const decoder = new DRACOLoader(manager).setWorkerLimit(3)
  const loader = new GLTFLoader().setDRACOLoader(decoder)
  const textures = new THREE.TextureLoader()
  const maps: THREE.Texture[] = []
  const lightMaps = gardenMaps.map(async (url, i) => {
    const tex = await textures.loadAsync(url)
    tex.flipY = i % 3 !== 0
    tex.anisotropy = 4
    maps[i] = tex
  })
  let bytes = 0
  let downloaded = 0
  // The architecture and island use Draco. The foliage uses GPU instances.
  // Decode each part as soon as it arrives, while the others are still in flight.
  const results = await Promise.allSettled([...lightMaps, ...gardenFiles.map(async url => {
    const buffer = await readModel(url, signal, size => {
      bytes += size
      if (!signal.aborted) status('正在载入秋庭  ' + (bytes / 1e6).toFixed(1) + ' / 7.5 MB')
    })
    signal.throwIfAborted()
    if (++downloaded === gardenFiles.length) status('正在解析红枫水庭…')
    const part = await loader.parseAsync(buffer, '')
    model.add(part.scene)
  })])
  decoder.dispose()
  const failure = results.find(r => r.status === 'rejected')
  if (signal.aborted || failure) {
    maps.forEach(t => t.dispose())
    disposeModel(model)
    signal.throwIfAborted()
    throw failure?.reason
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  const scene = new THREE.Scene()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const camera = new THREE.PerspectiveCamera(38, 1, .04, 280)
  const orbit = new OrbitControls(camera, canvas)
  orbit.minPolarAngle = 1.28
  orbit.maxPolarAngle = 1.65
  orbit.enablePan = false
  const night = { value: 0 }
  // Continue the cedar screen beyond the original 16:9 camera on wide displays.
  const cedar = new THREE.MeshStandardMaterial()
  cedar.name = 'Smoked cedar'
  const screen = new THREE.InstancedMesh(new THREE.BoxGeometry(.344, 7.85, .093), cedar, 16)
  for (let i = 0; i < 16; i++) screen.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-7.48, 4.13, -4.6 + (i + 9) * .314))
  model.add(screen)
  shadeGarden(model, maps, night)
  scene.add(model, lanterns(night))
  const leaves = fallingMaples(model, night)
  const { water, seconds } = waterSurface(night, leaves.impacts)
  const { target, background } = stillCourt()
  const motion = new THREE.Scene()
  motion.add(background, water, leaves.mesh)
  const reflect = water.onBeforeRender
  let refreshReflection = true
  water.onBeforeRender = (gl, _scene, eye, geometry, material, group) => {
    if (!refreshReflection) return
    reflect.call(water, gl, scene, eye, geometry, material, group)
    refreshReflection = false
  }

  let current = 0
  let frame = 0
  let dirty = true
  let running = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let last = 0
  let time = 2.7
  function schedule() {
    if (!frame && !document.hidden && !signal.aborted) frame = requestAnimationFrame(tick)
  }
  function draw() {
    dirty = true
    schedule()
  }
  function tick(now: number) {
    frame = 0
    if (document.hidden || signal.aborted) return
    // Camera input renders immediately. The slow wind only needs 30 fps.
    if (!dirty && now-last < 32) {
      if (running) schedule()
      return
    }
    if (running && last) time += Math.min(.1,(now-last)/1000)
    last = now
    if (dirty) {
      dirty = false
      target.setSize(canvas.width, canvas.height)
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      refreshReflection = true
    }
    seconds.value = time
    leaves.update(time)
    renderer.render(motion,camera)
    if (running) schedule()
  }
  function animate(value: boolean) {
    running = value
    last = 0
    if (value) schedule()
  }
  function visibility() {
    last = 0
    if (document.hidden) {
      cancelAnimationFrame(frame)
      frame = 0
    } else draw()
  }
  document.addEventListener('visibilitychange', visibility)
  function light(dusk: boolean) {
    night.value = dusk ? 1 : 0
    scene.background = new THREE.Color(dusk ? 0x284e75 : 0xbbcadb)
    draw()
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    camera.aspect = w / h
    const framing = Math.max(.72, Math.min(current === 0 ? 1.91 : 1.78, camera.aspect))
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(18 / views[current].lens / framing))
    camera.updateProjectionMatrix()
    // Match the Blender lens shift without tilting the moon gate or the columns.
    camera.projectionMatrix.elements[9] = 2 * views[current].shift * framing
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    renderer.setSize(w, h, false)
    draw()
  }
  function view(i: number) {
    current = i
    orbit.maxDistance = [14.7, 10.3, 4.7][i]
    orbit.minDistance = [5.7, 3.3, 1.45][i]
    orbit.minAzimuthAngle = [-.46, -.69, -.81][i]
    orbit.maxAzimuthAngle = [.46, .69, .47][i]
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
    light, view, animate,
    dispose() {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
      observer.disconnect()
      orbit.dispose()
      disposeModel(scene)
      disposeModel(motion)
      target.dispose()
      maps.forEach(t => t.dispose())
      renderer.dispose()
    },
  }
}

export type Garden = Awaited<ReturnType<typeof createGarden>>
