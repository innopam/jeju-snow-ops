import type { CSSProperties } from 'react'
import type { Vehicle } from '../data/dashboard'
import type01 from '../assets/vehicle/type01.svg?raw'
import type02 from '../assets/vehicle/type02.svg?raw'
import type03 from '../assets/vehicle/type03.svg?raw'
import type04 from '../assets/vehicle/type04.svg?raw'

// 차종 아이콘 v3 (Figma 1127:27118) — 측면 뷰 · 우향 44×28. 차종마다 실루엣이 다르고,
// 차체 면(currentColor)에만 차종 색을 칠한다. 외곽선·바퀴·앞유리는 고정.
const TYPE_SVG: Record<string, string> = { 유니목: type01, 임차: type02, 덤프: type03, 다목적: type04 }

// 관할 — 마커가 아니라 라벨 앞 Ø7 점으로 표시
export const JUR_COLORS: Record<string, string> = { 도청: '#202224', 제주시: '#1447E6', 서귀포시: '#7E22CE' }

// 차체 색 = 차종 색 (Figma designSystem '18 Vehicle Icons' · UI-001-01 516:1419).
// 작업상태는 노선 선 색이 담당하고, 지도에는 제설 중인 차량만 표시하므로 차체는 차종만 구분한다.
export const TYPE_COLORS: Record<string, string> = { 유니목: '#00C2E0', 임차: '#FFFFFF', 덤프: '#C6F135', 다목적: '#FF2DB4' }
export const vehicleTypeColor = (type: string): string => TYPE_COLORS[type] ?? TYPE_COLORS.임차

// 라벨 문구 — 번호형은 "유니목 0693", 호차형은 "임차 (11호차)"
export const vehicleLabel = (v: Pick<Vehicle, 'type' | 'name'>) => (v.name.endsWith('호차') ? `${v.type} (${v.name})` : `${v.type} ${v.name}`)

interface Props {
  type: string
  color: string
  className?: string
  style?: CSSProperties
}
export default function VehicleIcon({ type, color, className, style }: Props) {
  return (
    <span
      className={`veh-icon${className ? ` ${className}` : ''}`}
      style={{ color, ...style }}
      aria-hidden
      dangerouslySetInnerHTML={{ __html: TYPE_SVG[type] ?? type02 }}
    />
  )
}
