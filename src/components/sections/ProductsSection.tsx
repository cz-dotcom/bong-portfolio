import { ArrowUpRight, ChevronLeft, Expand, Shrink } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PRODUCT_CASES, type ProductCase } from '../../data/products'
import FlightViewer from '../ui/FlightViewer'
import { allowPrefetch, warmProduct } from '../../lib/preloadProducts'
import Garden from '../ui/GardenViewer'
import Web3dSceneViewer from '../ui/Web3dSceneViewer'
import './products.css'

function Experience({ product, exit }: { product: ProductCase; exit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [full, setFull] = useState(false)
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
            <FlightViewer cover={product.cover} />
          ) : product.id === 'garden' ? (
            <Garden cover={product.cover} />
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
  const gallery = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!allowPrefetch() || !gallery.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      warmProduct('flight')
      warmProduct('garden')
      warmProduct('tower', false)
      observer.disconnect()
    }, { rootMargin: '175% 0px' })
    observer.observe(gallery.current)
    return () => observer.disconnect()
  }, [])
  return (
    <section ref={gallery} id="products" className="relative z-10 -mt-10 rounded-t-[40px] bg-dark sm:-mt-12 md:-mt-14">
      <div className="product-gallery">
        <div className="gallery-heading">
          <h2 className="hero-heading font-black uppercase">Product</h2>
          <p>三维互动作品</p>
        </div>
        <div className="scene-grid">
          {PRODUCT_CASES.map(({ icon: Icon, ...info }, i) => (
            <button className="scene-card" key={info.id} onClick={() => setActive(PRODUCT_CASES[i])}
              onPointerEnter={() => warmProduct(info.id)} onPointerDown={() => warmProduct(info.id)}
              onFocus={() => warmProduct(info.id)}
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
