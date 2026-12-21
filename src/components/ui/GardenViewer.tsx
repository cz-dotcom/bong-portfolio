import { useEffect, useRef, useState } from 'react'
import { Box, Image, RotateCcw, Sun, Sunset } from 'lucide-react'
import { asset } from '../../lib/asset'
import { createGarden, views, type Garden } from '../../lib/garden'

export default function GardenViewer() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const garden = useRef<Garden | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [index, setIndex] = useState(0)
  const [evening, setEvening] = useState(false)
  const [photo, setPhoto] = useState(false)
  const still = state === 'error' || photo

  useEffect(() => {
    const failed = () => {
      setIndex(0)
      setState('error')
    }
    try {
      garden.current = createGarden(canvas.current!, () => setState('ready'), failed)
    } catch {
      failed()
    }
    return () => {
      garden.current?.dispose()
      garden.current = null
    }
  }, [])

  function goTo(i: number) {
    garden.current?.view(i)
    setIndex(i)
  }

  function showPhoto() {
    if (index > 2) goTo(index === 3 ? 1 : 2)
    setPhoto(!photo)
  }

  return (
    <div className="garden">
      <canvas ref={canvas} aria-label="松间庭院三维模型，拖动旋转，滚轮或双指缩放" />
      {(still || state === 'loading') && (
        <img src={asset('experiences/' + views[index].photo + '.webp')} alt={views[index].name + ' · Blender 渲染图'} />
      )}
      {state === 'loading' ? (
        <div className="scene-loader" role="status">正在加载庭院模型…</div>
      ) : (
        <>
          {state === 'ready' && (
            <div className="garden-tools">
              {!photo && <>
                <button onClick={() => goTo(index)} aria-label="重置视角"><RotateCcw size={17} /></button>
                <button onClick={() => {
                  garden.current?.light(!evening)
                  setEvening(!evening)
                }}>
                  {evening ? <Sun size={17} /> : <Sunset size={17} />}{evening ? '日光' : '夕照'}
                </button>
              </>}
              <button onClick={showPhoto}>
                {photo ? <Box size={17} /> : <Image size={17} />}{photo ? '返回 3D' : '渲染图'}
              </button>
            </div>
          )}
          <div className="garden-bottom">
            <p>{state === 'error' ? '此设备未能加载 3D，已切换为渲染图' :
              photo ? 'Blender 原始渲染' : '拖动旋转 · 滚轮或双指缩放'}</p>
            <div>
              {views.slice(0, still ? 3 : views.length).map((v, i) =>
                <button key={v.name} aria-pressed={index === i} onClick={() => goTo(i)}>{v.name}</button>)}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
