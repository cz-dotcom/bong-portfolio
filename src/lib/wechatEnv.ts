import { useEffect, type RefObject } from 'react'

export type PerformanceProfile = 'default' | 'mobile' | 'wechat'

export function isWeChatBrowser() {
  if (typeof navigator === 'undefined') return false
  return /MicroMessenger/i.test(navigator.userAgent)
}

export function isMobileDevice() {
  if (typeof window === 'undefined') return false
  return (
    window.innerWidth < 640 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  )
}

export function getPerformanceProfile(): PerformanceProfile {
  if (isWeChatBrowser()) return 'wechat'
  if (isMobileDevice()) return 'mobile'
  return 'default'
}

type WeixinBridge = {
  invoke: (method: string, args: Record<string, unknown>, cb?: () => void) => void
}

declare global {
  interface Window {
    WeixinJSBridge?: WeixinBridge
  }
}

/** 微信 X5 内核：同层 H5 内联播放，避免切原生全屏 */
export function applyWeChatVideoAttrs(video: HTMLVideoElement) {
  video.muted = true
  video.defaultMuted = true
  video.playsInline = true
  video.autoplay = true
  video.setAttribute('muted', '')
  video.setAttribute('autoplay', 'autoplay')
  video.setAttribute('playsinline', 'true')
  video.setAttribute('webkit-playsinline', 'true')
  video.setAttribute('x5-playsinline', 'true')
  video.setAttribute('x5-video-player-type', 'h5-page')
  video.setAttribute('x5-video-player-fullscreen', 'false')
}

function invokeWeixinBridge(callback: () => void) {
  const bridge = window.WeixinJSBridge
  if (bridge) {
    bridge.invoke('getNetworkType', {}, callback)
    return
  }

  document.addEventListener('WeixinJSBridgeReady', () => {
    window.WeixinJSBridge?.invoke('getNetworkType', {}, callback)
  }, { once: true })
}

/** 微信内需通过 JSBridge 解锁后才能 autoplay */
export function playWeChatVideo(video: HTMLVideoElement) {
  applyWeChatVideoAttrs(video)

  const tryPlay = () => {
    const result = video.play()
    if (result && typeof result.catch === 'function') {
      void result.catch(() => {})
    }
  }

  if (!isWeChatBrowser()) {
    tryPlay()
    return
  }

  invokeWeixinBridge(tryPlay)
  globalThis.setTimeout(tryPlay, 300)
  globalThis.setTimeout(tryPlay, 1200)
}

export function unlockWeChatVideoAutoplay(selector = 'video.marquee-video') {
  if (!isWeChatBrowser()) return

  const playAll = () => {
    document.querySelectorAll(selector).forEach((node) => {
      if (node instanceof HTMLVideoElement) playWeChatVideo(node)
    })
  }

  invokeWeixinBridge(playAll)
  globalThis.setTimeout(playAll, 400)
}

let weChatTouchUnlockBound = false

/** 首次触摸页面时再尝试播放（Bridge 未就绪时的兜底） */
export function bindWeChatTouchVideoUnlock(selector = 'video.marquee-video') {
  if (!isWeChatBrowser() || weChatTouchUnlockBound) return
  weChatTouchUnlockBound = true

  const onTouch = () => {
    unlockWeChatVideoAutoplay(selector)
  }

  document.addEventListener('touchstart', onTouch, { once: true, passive: true })
}

export function useWeChatVideoAttrs(ref: RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    if (!isWeChatBrowser()) return
    const video = ref.current
    if (video) applyWeChatVideoAttrs(video)
  })
}

export function getWeb3dRenderLimits(profile: PerformanceProfile) {
  switch (profile) {
    case 'wechat':
      return { limitWidth: 854, limitHeight: 480 }
    case 'mobile':
      return { limitWidth: 1024, limitHeight: 576 }
    default:
      return { limitWidth: 1280, limitHeight: 720 }
  }
}

export function scheduleNonBlocking(task: () => void, timeoutMs = 800) {
  if ('requestIdleCallback' in globalThis) {
    globalThis.requestIdleCallback(task, { timeout: timeoutMs })
  } else {
    globalThis.setTimeout(task, 300)
  }
}
