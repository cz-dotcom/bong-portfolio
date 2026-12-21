import { useCallback, useEffect, useRef, useState } from 'react'
import { loadKingfisherRuntime } from '../../lib/loadKingfisher'
import { preloadWeb3dModule, preloadWeb3dScene } from '../../lib/preloadWeb3d'
import {
  getPerformanceProfile,
  getWeb3dRenderLimits,
  scheduleNonBlocking,
} from '../../lib/wechatEnv'
import type { Web3dManager } from '../../lib/web3d.js'


type Web3dSceneViewerProps = {
  sceneId: string
  className?: string
  fallbackImage?: string
  demoNotice?: string
}

const SCENE_CONTROLS = [
  { event: '侧视图', label: '侧视图' },
  { event: '顶视图', label: '顶视图' },
  { event: '热力', label: '热力' },
  { event: '点位', label: '点位' },
] as const

const LOAD_TIMEOUT_MS = 90_000

function shouldPreloadScene() {
  const params = new URLSearchParams(window.location.search)
  return params.has('web3d') || window.location.hash === '#products'
}

export default function Web3dSceneViewer({
  sceneId,
  className = '',
  fallbackImage,
  demoNotice,
}: Web3dSceneViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const managerRef = useRef<Web3dManager | null>(null)
  const profile = getPerformanceProfile()
  const { limitWidth, limitHeight } = getWeb3dRenderLimits(profile)

  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [inView, setInView] = useState(false)
  const [nearView, setNearView] = useState(false)
  const [loadPhase, setLoadPhase] = useState<'assets' | 'scene'>('assets')
  const [activeControl, setActiveControl] = useState<string>('侧视图')

  const [retry, setRetry] = useState(0)
  const shouldLoad = nearView || inView

  useEffect(() => {
    const el = hostRef.current
    if (!el) return

    if (shouldPreloadScene()) {
      setNearView(true)
      setInView(true)
    }

    void preloadWeb3dScene(sceneId).catch(() => {})

    const nearObserver = new IntersectionObserver(
      ([entry]) => setNearView(entry.isIntersecting),
      { rootMargin: '150% 0px 80% 0px', threshold: 0 },
    )

    const viewObserver = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.12, rootMargin: '80px' },
    )

    nearObserver.observe(el)
    viewObserver.observe(el)

    return () => {
      nearObserver.disconnect()
      viewObserver.disconnect()
    }
  }, [sceneId])

  useEffect(() => {
    if (!shouldLoad) {
      managerRef.current?.destroy()
      managerRef.current = null
      setStatus('idle')
      setLoadPhase('assets')
      setActiveControl('侧视图')
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return

    let cancelled = false

    setStatus('loading')
    setLoadPhase('assets')

    const markReady = () => {
      globalThis.clearTimeout(timeoutId)
      if (!cancelled) setStatus('ready')
    }

    const timeoutId = globalThis.setTimeout(() => {
      if (!cancelled) setStatus('error')
    }, LOAD_TIMEOUT_MS)

    const startLoad = () => {
      if (cancelled) return

      Promise.all([loadKingfisherRuntime(), preloadWeb3dModule()])
        .then(async () => {
          if (cancelled) return
          setLoadPhase('scene')

          const { Web3dManager: Manager } = await preloadWeb3dModule()
          const manager = new Manager(canvas, {
            sceneId: [sceneId],
            limitWidth,
            limitHeight,
          }) as Web3dManager

          if (!manager.getEngine?.()) {
            throw new Error('Kingfisher engine failed to start')
          }

          manager.registerWeb3dListener({
            onLoad: markReady,
            onLoadingHide: markReady,
          })

          managerRef.current = manager
        })
        .catch((error) => {
          console.error('[Web3dSceneViewer]', error)
          if (!cancelled) setStatus('error')
        })
    }

    scheduleNonBlocking(startLoad, 80)

    return () => {
      cancelled = true
      globalThis.clearTimeout(timeoutId)
      managerRef.current?.destroy()
      managerRef.current = null
    }
  }, [shouldLoad, sceneId, limitWidth, limitHeight, retry])

  const triggerSceneEvent = useCallback((event: string) => {
    const manager = managerRef.current
    if (!manager || status !== 'ready') return

    manager.issueEvent(event)
    setActiveControl(event)
  }, [status])

  const showLoading = shouldLoad && status !== 'ready' && status !== 'error'

  return (
    <div ref={hostRef} className={`relative h-full w-full bg-[#070707] ${className}`}>
      {(showLoading || status === 'error') && (
        <div className="scene-wait" style={{ backgroundImage: 'url(' + fallbackImage + ')' }}>
          <div>
            <p role="status">{status === 'error' ? '楼宇场景加载超时或失败' :
              loadPhase === 'scene' ? '正在渲染楼宇与设备…' : '正在加载楼宇资源…'}</p>
            <button onClick={() => setRetry(n => n + 1)}>重新加载</button>
          </div>
        </div>
      )}

      {demoNotice && status !== 'error' ? (
        <div className="pointer-events-none absolute bottom-16 left-3 z-10 sm:bottom-3">
          <p className="rounded-lg border border-amber-200/15 bg-[#1a1508]/85 px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-100/75 backdrop-blur-sm sm:px-3 sm:text-[11px]">
            {demoNotice}
          </p>
        </div>
      ) : null}

      {status === 'ready' ? (
        <div className="absolute bottom-3 right-3 z-20 flex flex-wrap justify-end gap-1.5 sm:gap-2">
          {SCENE_CONTROLS.map(({ event, label }) => {
            const isActive = activeControl === event

            return (
              <button
                key={event}
                type="button"
                onClick={() => triggerSceneEvent(event)}
                className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-medium backdrop-blur-sm transition sm:px-3 sm:py-2 sm:text-[11px] ${
                  isActive
                    ? 'border-[#A855F7]/70 bg-[#A855F7]/25 text-[#E9D5FF]'
                    : 'border-mist/15 bg-dark/75 text-mist/70 hover:border-mist/30 hover:bg-dark/90 hover:text-mist'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      ) : null}

      <canvas
        ref={canvasRef}
        className="relative z-[1] block h-full w-full cursor-grab active:cursor-grabbing"
        style={{ opacity: status === 'ready' ? 1 : 0, touchAction: 'none' }}
      />
    </div>
  )
}
