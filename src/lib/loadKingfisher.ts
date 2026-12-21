import { asset } from './asset'

let loaderPromise: Promise<void> | null = null

function injectScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[data-kf-src="${src}"]`)
    if (existing) {
      resolve()
      return
    }

    const script = document.createElement('script')
    script.src = src
    script.charset = 'utf-8'
    script.dataset.kfSrc = src
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      reject(new Error(`Failed to load ${src}`))
    }
    document.body.appendChild(script)
  })
}

/** 动态加载翠鸟 Kingfisher 运行时（仅需加载一次） */
export function loadKingfisherRuntime() {
  if (!loaderPromise) {
    loaderPromise = (async () => {
      // Fetch the dependent script while the larger runtime is being downloaded.
      const hint = document.createElement('link')
      hint.rel = 'preload'
      hint.as = 'script'
      hint.href = asset('static/kingfisher.js')
      document.head.appendChild(hint)
      await injectScript(asset('static/kingfisher.core.js'))
      await injectScript(asset('static/kingfisher.js'))
    })().catch((error) => {
      loaderPromise = null
      throw error
    })
  }

  return loaderPromise
}
