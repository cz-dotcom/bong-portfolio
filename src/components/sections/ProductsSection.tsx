import { ArrowUpRight, ChevronLeft, Expand, Shrink } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { PRODUCT_CASES, type ProductCase } from '../../data/products'
import { asset } from '../../lib/asset'
import Web3dSceneViewer from '../ui/Web3dSceneViewer'
import './products.css'

const Garden = lazy(() => import('../ui/GardenViewer'))

function Experience({ product, exit }: { product: ProductCase; exit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [full, setFull] = useState(false)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const flight = product.id === 'flight'

  useEffect(() => {
    const el = dialog.current!
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    el.showModal()
    const sync = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.documentElement.style.overflow = prev
      el.close()
    }
  }, [])

  const toggleFull = () => {
    const shell = dialog.current!.firstElementChild!
    const change = full ? document.exitFullscreen() : shell.requestFullscreen()
    void change.catch(() => setFull(!!document.fullscreenElement))
  }

  return (
    <dialog ref={dialog} aria-label={product.title} className="experience" onCancel={exit}>
      <div className="experience-shell">
        <header>
          <button onClick={exit}><ChevronLeft size={19} />返回作品</button>
          <strong>{product.title}</strong>
          {!flight && document.fullscreenEnabled && (
            <button onClick={toggleFull} aria-label={full ? '退出全屏' : '全屏'}>
              {full ? <Shrink size={19} /> : <Expand size={19} />}
            </button>
          )}
        </header>
        <div className="experience-view">
          {flight ? (
            <>
              <iframe
                title={product.title}
                src={asset('experiences/lujiazui.html')}
                allowFullScreen
                onLoad={e => {
                  const frame = e.currentTarget
                  setFailed(!frame.contentDocument?.getElementById('view'))
                  setLoading(false)
                  frame.focus()
                }}
              />
              {loading && <div className="scene-loader" role="status">正在加载陆家嘴…</div>}
              {failed && <div className="scene-loader" role="alert">飞行场景加载失败，请返回重试</div>}
            </>
          ) : product.id === 'garden' ? (
            <Suspense fallback={<div className="scene-loader">正在准备庭院…</div>}>
              <Garden />
            </Suspense>
          ) : (
            <Web3dSceneViewer sceneId="11036" fallbackImage={product.cover} demoNotice="个人渲染示意，非实际项目" />
          )}
        </div>
      </div>
    </dialog>
  )
}

export default function ProductsSection() {
  const [active, setActive] = useState<ProductCase | null>(null)
  return (
    <section id="products" className="relative z-10 -mt-10 rounded-t-[40px] bg-dark sm:-mt-12 md:-mt-14">
      <div className="product-gallery">
        <div className="gallery-heading">
          <h2 className="hero-heading font-black uppercase">Product</h2>
          <p>三维互动作品</p>
        </div>
        <div className="scene-grid">
          {PRODUCT_CASES.map(({ icon: Icon, ...info }, i) => (
            <button className="scene-card" key={info.id} onClick={() => setActive(PRODUCT_CASES[i])}
              aria-haspopup="dialog" aria-label={info.title + '，' + info.action}>
              <img src={info.cover} alt="" loading="lazy" decoding="async" />
              <span className="scene-kicker"><Icon size={16} />{info.category}</span>
              <span className="scene-copy">
                <span className="scene-title">{info.title}</span>
                <span className="scene-line">{info.description}</span>
                <span className="scene-action">{info.action}<ArrowUpRight size={20} /></span>
              </span>
            </button>
          ))}
        </div>
      </div>
      {active && <Experience product={active} exit={() => setActive(null)} />}
    </section>
  )
}
