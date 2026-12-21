import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { asset } from './asset'

// Model origins and viewpoints use Blender's Z-up to glTF Y-up conversion.
export const views = [
  { name: '鸟瞰', photo: 'aerial', eye: [-26, 29, 32], target: [0, .4, -1] },
  { name: '前庭', photo: 'front', eye: [-19, 7, 29], target: [0, 3.6, .5] },
  { name: '后院', photo: 'rear', eye: [-11.8, 4.2, -20.6], target: [0, 3.3, -9] },
  { name: '黑松', photo: 'front', eye: [-5, 2.6, 10.7], target: [-8.15, 2.3, 3.3] },
  { name: '红枫', photo: 'rear', eye: [-2.3, 2.4, -17.6], target: [-6.9, 2.2, -13.92] },
]

// Match the actual pool boundary, including the cut-outs for the paving.
function poolReflection(mesh: THREE.Mesh) {
  const points = mesh.geometry.getAttribute('position')
  const positions = []
  const p = new THREE.Vector3()
  for (let i = 0; i < points.count; i++) {
    p.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld)
    positions.push(p.x, -p.z, 0)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(mesh.geometry.index)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const reflection = new Reflector(geometry, {
    textureWidth: 512, textureHeight: 512, multisample: 0, color: 0x426360, clipBias: .002,
  })
  reflection.rotation.x = -Math.PI / 2
  reflection.position.y = p.y
  mesh.visible = false
  return reflection
}

function disposeModel(root: THREE.Object3D) {
  root.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    obj.geometry.dispose()
    if (obj instanceof Reflector) return obj.dispose()
    const materials: THREE.Material[] = Array.isArray(obj.material) ? obj.material : [obj.material]
    materials.forEach(m => m.dispose())
    if (obj instanceof THREE.InstancedMesh) obj.dispose()
  })
}

export function createGarden(canvas: HTMLCanvasElement, ready: () => void, fail: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0xdce5e7, 51, 110)
  const skyStrip = document.createElement('canvas')
  skyStrip.width = 1
  skyStrip.height = 256
  const backdrop = new THREE.CanvasTexture(skyStrip)
  backdrop.colorSpace = THREE.SRGBColorSpace
  scene.background = backdrop
  // Extend the photographed plot into the fog at high camera angles.
  const horizon = new THREE.Mesh(
    new THREE.PlaneGeometry(660, 660),
    new THREE.MeshBasicMaterial({ fog: false }),
  )
  horizon.position.y = -1.25
  horizon.rotation.x = -Math.PI / 2
  scene.add(horizon)
  const grain = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < grain.length; i += 4) {
    const tone = 108 + Math.random() * 147
    grain.set([tone, tone, tone, 255], i)
  }
  const grass = new THREE.DataTexture(grain, 256, 256)
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping
  grass.generateMipmaps = true
  grass.minFilter = THREE.LinearMipmapLinearFilter
  grass.magFilter = THREE.LinearFilter
  grass.needsUpdate = true
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const camera = new THREE.PerspectiveCamera(45, 1, .06, 240)
  const orbit = new OrbitControls(camera, canvas)
  orbit.minDistance = 1.5
  orbit.maxDistance = 65
  orbit.maxPolarAngle = Math.PI * .493
  orbit.maxTargetRadius = 23
  orbit.zoomSpeed = .85
  const sky = new THREE.HemisphereLight()
  const sun = new THREE.DirectionalLight()
  sun.castShadow = true
  const resolution = window.innerWidth < 700 ? 1024 : 2048
  sun.shadow.mapSize.set(resolution, resolution)
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: .5, far: 115 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .025
  sun.shadow.bias = -.00015
  sun.shadow.radius = 2
  scene.add(sky, sun)

  let disposed = false
  let loaded = false
  let frame = 0
  let current = 0
  function draw() {
    if (!loaded || disposed || frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      renderer.render(scene, camera)
    })
  }
  function light(evening: boolean) {
    sun.position.fromArray(evening ? [-42, 16, 8] : [24, 36, 18])
    sun.color.set(evening ? 0xffb16b : 0xffefd4)
    sun.intensity = evening ? 3.5 : 2.55
    sky.color.set(evening ? 0xe6d6ff : 0xe0efff)
    sky.groundColor.set(evening ? 0x9a7861 : 0xd6c4a7)
    sky.intensity = evening ? 1.05 : 1.75
    scene.fog!.color.set(evening ? 0xf6d1b1 : 0xdce5e7)
    horizon.material.color.copy(scene.fog!.color)
    const ctx = skyStrip.getContext('2d')!
    const gradient = ctx.createLinearGradient(0, 0, 0, 135)
    gradient.addColorStop(0, evening ? '#827e9a' : '#95b7d3')
    gradient.addColorStop(1, evening ? '#f6d1b1' : '#dce5e7')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 1, skyStrip.height)
    backdrop.needsUpdate = true
    renderer.shadowMap.needsUpdate = true
    draw()
  }
  function view(i: number) {
    current = i
    const { eye, target } = views[i]
    orbit.target.fromArray(target)
    camera.position.fromArray(eye)
    if (camera.aspect < 1 && i < 2) {
      camera.position.sub(orbit.target).multiplyScalar(1.33).add(orbit.target)
    }
    orbit.update()
    draw()
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    const portrait = camera.aspect < 1
    camera.aspect = w / h
    camera.fov = camera.aspect < 1 ? 68 : 45
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    if (portrait !== (camera.aspect < 1)) view(current)
    draw()
  }
  function failed() {
    if (!disposed) fail()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  canvas.addEventListener('webglcontextlost', failed)
  orbit.addEventListener('change', draw)
  resize()
  view(0)
  light(false)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.load(asset('experiences/garden.glb'), ({ scene: model }) => {
    if (disposed) return disposeModel(model)
    model.updateMatrixWorld()
    model.traverse(obj => {
      if (!(obj instanceof THREE.Mesh)) return
      const m = obj.material as THREE.MeshStandardMaterial
      const code = m.name.slice(0, 2)
      obj.castShadow = code !== '11' && code !== '12' && code !== '17'
      obj.receiveShadow = true
      if (code === '11') {
        m.color.set(0x34484e)
        m.transparent = true
        m.opacity = .48
        m.depthWrite = false
        m.roughness = .16
      } else if (code === '12') {
        if (window.innerWidth >= 800 && renderer.extensions.has('EXT_color_buffer_float')) {
          scene.add(poolReflection(obj))
        }
        m.color.set(0x335959)
        m.roughness = .13
      } else if (code === '17') {
        const pos = obj.geometry.getAttribute('position')
        const uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2)
        const p = new THREE.Vector3()
        for (let i = 0; i < pos.count; i++) {
          p.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld)
          uv.setXY(i, p.x / 18, p.z / 18)
        }
        obj.geometry.setAttribute('uv', uv)
        m.map = grass
        m.color.set(0x6d7b47)
      } else if (['20', '21', '22'].includes(code)) {
        m.side = THREE.DoubleSide
      }
    })
    scene.add(model)
    loaded = true
    renderer.render(scene, camera)
    ready()
  }, undefined, failed)

  return {
    light, view,
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost', failed)
      orbit.dispose()
      disposeModel(scene)
      backdrop.dispose()
      grass.dispose()
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
export type Garden = ReturnType<typeof createGarden>
