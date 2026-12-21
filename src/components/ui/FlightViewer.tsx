import { useEffect, useRef, useState } from 'react'
import { flightPage } from '../../lib/preloadProducts'
import { asset } from '../../lib/asset'

export default function FlightViewer({ cover }: { cover: string }) {
  const [mode, setMode] = useState<'flight' | 'video'>('flight')
  const [attempt, retry] = useState(0)
  const [status, setStatus] = useState('正在连接飞行场景…')
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    if (mode === 'video') return
    const timer = window.setTimeout(() => {
      if (frame.current?.contentDocument?.body?.classList.contains('ready')) reveal()
      else setStatus('连接较慢，可继续等待或观看视频')
    }, 25000)
    const observer = new MutationObserver(() => {
      if (frame.current?.contentDocument?.body?.classList.contains('ready')) reveal()
    })
    function reveal() {
      window.clearTimeout(timer)
      observer.disconnect()
      setStatus('')
      frame.current?.focus()
    }
    function observeLoad(event: Event) {
      if (event.target !== frame.current) return
      const body = frame.current?.contentDocument?.body
      if (body?.classList.contains('ready')) reveal()
      else if (body) observer.observe(body, { attributes: true, attributeFilter: ['class'] })
    }
    document.addEventListener('load', observeLoad, true)
    function message(e: MessageEvent) {
      if (!frame.current || e.source !== frame.current.contentWindow || e.origin !== location.origin) return
      if (typeof e.data === 'string' && /^flight-map:[1-9]$/.test(e.data)) {
        setStatus('正在载入城市贴图  ' + e.data.slice(-1) + ' / 9')
      } else if (e.data === 'flight-building') {
        setStatus('正在构建城市与航线…')
      } else if (e.data === 'flight-ready') {
        reveal()
      } else if (e.data === 'flight-failed') {
        window.clearTimeout(timer)
        setStatus('三维场景启动失败，请检查浏览器的硬件加速设置')
      }
    }
    window.addEventListener('message', message)
    if (frame.current?.contentDocument?.body?.classList.contains('ready')) reveal()
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('load', observeLoad, true)
      window.removeEventListener('message', message)
    }
  }, [mode, attempt])

  function restart() {
    setStatus('正在连接飞行场景…')
    setMode('flight')
    retry(n => n + 1)
  }

  if (mode === 'video') return (
    <>
      <video className="tour" playsInline controls autoPlay muted poster={cover} src={asset('experiences/flight-tour.mp4')} />
      <button className="tour-back" onClick={restart}>返回交互飞行</button>
    </>
  )
  return (
    <>
      <iframe key={attempt} ref={frame} title="飞越陆家嘴" src={flightPage} allowFullScreen />
      {status && (
        <div className="scene-wait" style={{ backgroundImage: 'url(' + cover + ')' }}>
          <div>
            <p role="status">{status}</p>
            <button onClick={restart}>重新加载</button>
            <button onClick={() => setMode('video')}>看飞行视频</button>
            <a target="_blank" rel="noopener noreferrer" href={flightPage}>新窗口打开 ↗</a>
          </div>
        </div>
      )}
    </>
  )
}
