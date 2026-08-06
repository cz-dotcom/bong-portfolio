import { useEffect, useState } from 'react'
import type { MapProvinceId } from '../../data/mapProjects'

export const CHINA_MAP_VB = { width: 1000, height: 738 } as const

type MapLocation = { id: string; name: string; path: string; cx?: number; cy?: number }
type SouthSea = {
  id: string
  name: string
  path: string
  frame: { x: number; y: number; w: number; h: number }
}
type ChinaMapPayload = {
  viewBox: string
  width: number
  height: number
  locations: MapLocation[]
  southSea: SouthSea | null
}

type ChinaMapSvgProps = {
  litProvinceIds: Set<string>
  provinceCounts: Record<string, number>
  hoveredProvinceId: string | null
  selectedProvinceId: string | null
  onProvinceEnter: (provinceId: string) => void
  onProvinceLeave: (provinceId: string) => void
  onProvinceClick: (provinceId: string) => void
}

function provinceFill(
  lit: boolean,
  hovered: boolean,
  selected: boolean,
  count: number,
) {
  if (!lit) return '#2a2638'
  if (selected) return '#7C3AED'
  if (hovered) return '#9333EA'
  if (count >= 6) return '#6D28D9'
  if (count >= 3) return '#5B21B6'
  return '#4C1D95'
}

function provinceStroke(
  lit: boolean,
  hovered: boolean,
  selected: boolean,
): { color: string; opacity: number; width: number } {
  if (selected) return { color: '#FF9FFC', opacity: 0.95, width: 1.05 }
  if (hovered && lit) return { color: '#E9D5FF', opacity: 0.88, width: 0.9 }
  if (lit) return { color: '#C084FC', opacity: 0.78, width: 0.7 }
  return { color: '#A78BFA', opacity: 0.4, width: 0.42 }
}

let cachedMap: ChinaMapPayload | null = null
let loadingMap: Promise<ChinaMapPayload> | null = null

function loadChinaMap() {
  if (cachedMap) return Promise.resolve(cachedMap)
  if (!loadingMap) {
    loadingMap = fetch(`${import.meta.env.BASE_URL}data/china-map.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`地图数据加载失败: ${res.status}`)
        return res.json() as Promise<ChinaMapPayload>
      })
      .then((data) => {
        cachedMap = data
        return data
      })
  }
  return loadingMap
}

export default function ChinaMapSvg({
  litProvinceIds,
  provinceCounts,
  hoveredProvinceId,
  selectedProvinceId,
  onProvinceEnter,
  onProvinceLeave,
  onProvinceClick,
}: ChinaMapSvgProps) {
  const [mapData, setMapData] = useState<ChinaMapPayload | null>(cachedMap)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    loadChinaMap()
      .then((data) => {
        if (alive) setMapData(data)
      })
      .catch((err: Error) => {
        if (alive) setError(err.message || '地图加载失败')
      })
    return () => {
      alive = false
    }
  }, [])

  if (error) {
    return (
      <div className="absolute inset-0 flex items-center justify-center text-sm text-mist/40">
        {error}
      </div>
    )
  }

  if (!mapData) {
    return (
      <div className="absolute inset-0 flex items-center justify-center text-sm text-mist/35">
        地图加载中…
      </div>
    )
  }

  const southSea = mapData.southSea

  return (
    <svg
      viewBox={mapData.viewBox}
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMid meet"
      shapeRendering="geometricPrecision"
      aria-hidden
    >
      <defs>
        <radialGradient id="chinaGlow" cx="52%" cy="46%" r="58%">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.1" />
          <stop offset="55%" stopColor="#5227FF" stopOpacity="0.035" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={CHINA_MAP_VB.width} height={CHINA_MAP_VB.height} fill="#06060a" />
      <ellipse cx="520" cy="360" rx="430" ry="300" fill="url(#chinaGlow)" />

      <g>
        {mapData.locations.map((loc) => {
          const lit = litProvinceIds.has(loc.id)
          const hovered = hoveredProvinceId === loc.id
          const selected = selectedProvinceId === loc.id
          const count = provinceCounts[loc.id] ?? 0
          const stroke = provinceStroke(lit, hovered, selected)

          return (
            <path
              key={loc.id}
              id={loc.id}
              d={loc.path}
              fill={provinceFill(lit, hovered, selected, count)}
              stroke={stroke.color}
              strokeOpacity={stroke.opacity}
              strokeWidth={stroke.width}
              strokeLinejoin="round"
              strokeLinecap="round"
              className={lit ? 'cursor-pointer transition-[fill,stroke-opacity] duration-150' : undefined}
              style={{ pointerEvents: lit ? 'auto' : 'none' }}
              onMouseEnter={() => lit && onProvinceEnter(loc.id)}
              onMouseLeave={() => lit && onProvinceLeave(loc.id)}
              onClick={(e) => {
                if (!lit) return
                e.stopPropagation()
                onProvinceClick(loc.id as MapProvinceId)
              }}
            />
          )
        })}
      </g>

      {southSea && (
        <g pointerEvents="none">
          <path
            id={southSea.id}
            d={southSea.path}
            fill="#C4B5FD"
            fillOpacity="0.22"
            stroke="#C084FC"
            strokeOpacity="0.75"
            strokeWidth="0.85"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <text
            x={southSea.frame.x + southSea.frame.w / 2}
            y={southSea.frame.y + southSea.frame.h - 8}
            textAnchor="middle"
            fill="#E9D5FF"
            fillOpacity="0.55"
            fontSize="10"
            letterSpacing="0.12em"
          >
            南海诸岛
          </text>
        </g>
      )}
    </svg>
  )
}
