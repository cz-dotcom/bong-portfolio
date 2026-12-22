import { asset } from './asset'
import { preloadWeb3dScene } from './preloadWeb3d'
import type { ProductCase } from '../data/products'

export const flightPage = asset('experiences/lujiazui.html?v=3')
const textures = ['ground-start', 'day-start', 'surface', 'rooms-start', 'clouds-start', 'sky', 'fire']
const courtResource = (n: string) => asset('experiences/court-light/' + n)
export const gardenFiles = ['court0.glb', 'court1.glb', 'canopy.glb'].map(courtResource)
export const gardenMaps = [1, 2].flatMap(i =>
  ['garden', 'wall', 'step'].map(key => courtResource(key + i + '.webp')))

const hinted = new Set<string>()
function hint(href: string) {
  if (hinted.has(href)) return
  hinted.add(href)
  const link = document.createElement('link')
  link.rel = 'prefetch'
  link.href = href
  link.onerror = () => hinted.delete(href)
  document.head.appendChild(link)
}

export function warmGarden() {
  if (!allowPrefetch()) return
  void import('./garden').catch(() => {})
  gardenFiles.forEach(hint)
  gardenMaps.slice(0, 3).forEach(warmImage)
}

const images = new Map<string, HTMLImageElement>()
export function warmImage(url: string) {
  if (images.has(url)) return
  const image = new Image()
  image.fetchPriority = 'low'
  image.onerror = () => images.delete(url)
  images.set(url, image)
  image.src = url
}

export function allowPrefetch() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !conn?.saveData && !/2g/.test(conn?.effectiveType ?? '')
}

// Only request the largest tower meshes on intent, so they do not compete with the first flight.
const towerMeshes = [
  'ZygXqDVa2zQwIyEbg0Gf1', 'a3TklLDGDMFMb1KhIeOnI', 'AGYxUfWHjh-X6LMNCDR67', '3JJg5s3ZxOxRI1TdFM5IY',
]

export function warmProduct(id: ProductCase['id'], intent = true) {
  if (!allowPrefetch()) return
  if (id === 'flight') {
    hint(flightPage)
    textures.forEach(n => warmImage(asset('experiences/air/' + n + '.webp')))
  }
  if (id === 'tower') {
    void preloadWeb3dScene('11036').catch(() => {})
    if (intent) towerMeshes.forEach(n => hint(asset('static/scenes/11036/meshes/' + n + '.kmb')))
  }
  if (id === 'garden') warmImage(asset('experiences/autumn-court.webp'))
}
