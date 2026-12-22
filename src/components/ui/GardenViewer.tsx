import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { asset } from '../../lib/asset'
import { allowPrefetch, warmImage, warmGarden } from '../../lib/preloadProducts'
import type { Garden } from '../../lib/garden'

const views = [
  ['月门', 'court'], ['暮色', 'dusk'], ['苔岛', 'shore'], ['灯影', 'lantern'], ['白模', 'clay'],
] as const
const originals = views.map(([, name]) => asset('experiences/autumn-' + name + '.png'))

const photos = originals.map(url => url.replace('.png', '.webp'))

type Mode = 'photos' | 'video' | 'model'

export default function GardenViewer({ cover }: { cover: string }) {
  const [mode, setMode] = useState<Mode>(() => allowPrefetch() ? 'model' : 'photos')
  const [moving, setMoving] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [photo, setPhoto] = useState(0)
  const [display, setDisplay] = useState(cover)
  const [error, setError] = useState(false)
  const [angle, setAngle] = useState(0)
  const [dusk, setDusk] = useState(false)
  const [status, setStatus] = useState('')
  const [attempt, retry] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const garden = useRef<Garden | null>(null)

  useEffect(() => {
    if (mode === 'video') return
    setError(false)
    const image = new Image()
    image.onload = () => {
      setDisplay(image.src)
      if (mode === 'photos') warmGarden()
    }
    image.onerror = () => { if (mode === 'photos') setError(true) }
    image.src = photos[photo]
    return () => { image.onload = image.onerror = null }
  }, [photo, mode, attempt])

  useEffect(() => {
    if (mode !== 'model') return
    let active = true
    const abort = new AbortController()
    const timeout = window.setTimeout(() => abort.abort(), 120000)
    setAngle(0)
    setDusk(false)
    setError(false)
    setStatus('正在准备三维场景…')
    import('../../lib/garden').then(async ({ createGarden }) => {
      if (!active) return
      const viewer = await createGarden(canvas.current!, abort.signal, setStatus)
      if (!active) return viewer.dispose()
      garden.current = viewer
      setStatus('')
    }).catch(() => {
      if (active) {
        setError(true)
        setStatus('三维加载失败，可重试或切换到原画')
      }
    }).finally(() => window.clearTimeout(timeout))
    return () => {
      active = false
      window.clearTimeout(timeout)
      abort.abort()
      garden.current?.dispose()
      garden.current = null
    }
  }, [mode, attempt])

  useEffect(() => {
    if (mode === 'model' && !status) garden.current?.animate(moving)
  }, [moving, mode, status])

  const loadingPhoto = mode === 'photos' && !display.endsWith(photos[photo])
  return (
    <div className="garden">
      {mode === 'model' && <canvas ref={canvas} aria-label="红枫水庭，拖动旋转，滚轮或双指缩放" />}
      {mode === 'video' ? (
        <video className="tour" autoPlay muted playsInline controls poster={display} src={asset('experiences/autumn-tour.mp4')} />
      ) : mode === 'photos' || status ? (
        <img src={display} alt="秋庭 · Blender 渲染" />
      ) : null}
      <div className="garden-tools">
        {mode === 'model' && !status && (
          <button aria-label={moving ? '暂停水波和落叶' : '播放水波和落叶'}
            title={moving ? '暂停水波和落叶' : '播放水波和落叶'} onClick={() => setMoving(v => !v)}
            style={{ paddingInline: 10 }}>
            {moving ? <Pause size={15} /> : <Play size={15} />}
          </button>
        )}
        <button aria-pressed={mode === 'photos'} onClick={() => setMode('photos')}>原画</button>
        <button aria-pressed={mode === 'video'} onClick={() => setMode('video')}>运镜视频</button>
        <button aria-pressed={mode === 'model'} onPointerEnter={() => {
          warmGarden()
        }} onClick={() => setMode('model')}>3D 交互</button>
      </div>
      {mode !== 'video' && (
        <div className="garden-bottom">
          <p role="status">{mode === 'model' ? status || '拖动旋转 · 滚轮或双指缩放'
            : error ? '图片加载失败' : loadingPhoto ? '正在载入高清图…' :
              <a href={originals[photo]} target="_blank" rel="noopener noreferrer" className="pointer-events-auto underline underline-offset-4">查看原始 PNG ↗</a>}</p>
          <div>
            {error && <button onClick={() => retry(a => a + 1)}>重试</button>}
            {mode === 'photos' ? views.map(([name], i) =>
              <button key={name} onPointerEnter={() => { if (allowPrefetch()) warmImage(photos[i]) }}
                aria-pressed={photo === i} onClick={() => setPhoto(i)}>{name}</button>
            ) : status ? <button onClick={() => setMode('photos')}>返回原画</button> : <>
              {['月门', '池畔', '灯影'].map((name, i) => <button key={name} aria-pressed={angle === i}
                onClick={() => { garden.current?.view(i); setAngle(i) }}>{name}</button>)}
              <button onClick={() => { garden.current?.light(!dusk); setDusk(!dusk) }}>{dusk ? '日景' : '暮色'}</button>
            </>}
          </div>
        </div>
      )}
    </div>
  )
}
