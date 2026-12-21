import { useEffect, useRef, useState } from 'react'
import { prepareFlight, watchFlight } from '../../lib/preloadProducts'
import { asset } from '../../lib/asset'

export default function FlightViewer({ cover }: { cover: string }) {
  const [mode, setMode] = useState<'flight' | 'video'>('flight')
  const [attempt, retry] = useState(0)
  const [status, setStatus] = useState('正在连接飞行场景…')
  const [url, setUrl] = useState('')
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    if (mode === 'video') return
    let active = true
    let timer = 0
    const unwatch = watchFlight(bytes => {
      if (active) setStatus('正在下载原画质场景  ' + (bytes / 1e6).toFixed(1) + ' / 8.4 MB')
    })
    async function start() {
      setStatus('正在连接飞行场景…')
      const page = await prepareFlight()
      if (!active) return
      unwatch()
      setStatus('正在构建城市与航线…')
      setUrl(page)
      timer = window.setTimeout(() => {
        if (frame.current?.contentDocument?.body.classList.contains('ready')) setStatus('')
        else setStatus('三维初始化较慢，可继续等待或观看视频')
      }, 25000)
    }
    const observer = new MutationObserver(() => {
      if (frame.current?.contentDocument?.body.classList.contains('ready')) reveal()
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
      if (e.data === 'flight-ready') {
        reveal()
      } else if (e.data === 'flight-failed') {
        window.clearTimeout(timer)
        setStatus('三维场景启动失败，请检查浏览器的硬件加速设置')
      }
    }
    window.addEventListener('message', message)
    start().catch(() => {
      unwatch()
      window.clearTimeout(timer)
      if (active) setStatus('下载失败，请重试或观看飞行视频')
    })
    return () => {
      active = false
      unwatch()
      window.clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('load', observeLoad, true)
      window.removeEventListener('message', message)
    }
  }, [mode, attempt])

  function restart() {
    setUrl('')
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
      {url && <iframe ref={frame} title="飞越陆家嘴" src={url} allowFullScreen />}
      {status && (
        <div className="scene-wait" style={{ backgroundImage: 'url(' + cover + ')' }}>
          <div>
            <p role="status">{status}</p>
            <button onClick={restart}>重新加载</button>
            <button onClick={() => setMode('video')}>看飞行视频</button>
            <a target="_blank" rel="noopener noreferrer" href={asset('experiences/lujiazui.html')}>新窗口打开 ↗</a>
          </div>
        </div>
      )}
    </>
  )
}
