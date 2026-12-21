import { asset } from './asset'
import { preloadWeb3dScene } from './preloadWeb3d'
import type { ProductCase } from '../data/products'

const textures = ['ground', 'day', 'rooms', 'surface', 'clouds', 'sky', 'fire']
const files = ['lujiazui.html', ...textures.map(n => 'air/' + n + '.webp')]
const downloads = new Map<string, Promise<Blob>>()
const progress = new Map<string, number>()
const observers = new Set<(received: number) => void>()

function received(file: string, bytes: number) {
  progress.set(file, bytes)
  const sum = files.reduce((n, f) => n + (progress.get(f) ?? 0), 0)
  observers.forEach(fn => fn(sum))
}

// Keep a single in-flight request per texture, even when the user opens
// the experience while the portfolio is still preloading it.
function download(file: string) {
  const pending = downloads.get(file)
  if (pending) return pending
  const job = (async () => {
    const abort = new AbortController()
    let timer = window.setTimeout(() => abort.abort(), 45000)
    try {
      const r = await fetch(asset('experiences/' + file), { signal: abort.signal })
      if (!r.ok) throw new Error('HTTP ' + r.status)
      const reader = r.body?.getReader()
      if (!reader) return r.blob()
      const parts: BlobPart[] = []
      let size = 0
      while (true) {
        const chunk = await reader.read()
        if (chunk.done) break
        window.clearTimeout(timer)
        timer = window.setTimeout(() => abort.abort(), 45000)
        parts.push(chunk.value)
        size += chunk.value.byteLength
        received(file, size)
      }
      return new Blob(parts, { type: file.endsWith('html') ? 'text/html' : 'image/webp' })
    } finally {
      window.clearTimeout(timer)
    }
  })()
  downloads.set(file, job)
  job.catch(() => { downloads.delete(file); received(file, 0) })
  return job
}

let flightPage: Promise<string> | undefined
export function prepareFlight() {
  if (!flightPage) {
    flightPage = Promise.all(files.map(download)).then(async ([html, ...images]) => {
      let content = await html.text()
      if (!content.includes('flight-ready')) throw new Error('Unexpected flight file')
      images.forEach((image, i) => {
        content = content.replace(files[i + 1], URL.createObjectURL(image))
      })
      return URL.createObjectURL(new Blob([content], { type: 'text/html;charset=utf-8' }))
    }).catch(e => { flightPage = undefined; throw e })
  }
  return flightPage
}

export function watchFlight(fn: (bytes: number) => void) {
  observers.add(fn)
  return () => { observers.delete(fn) }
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

export function warmProduct(id: ProductCase['id']) {
  if (!allowPrefetch()) return
  if (id === 'flight') void prepareFlight().then(() => warmProduct('garden')).catch(() => {})
  if (id === 'tower') void preloadWeb3dScene('11036').catch(() => {})
  if (id === 'garden') warmImage(asset('experiences/autumn-court.png'))
}
