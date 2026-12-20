import { useState } from 'react'
import type { FtpPoint } from '../../domain/athletes'
import { shortDate } from '../../domain/dates'

const W = 340
const H = 170
const PAD = { top: 28, right: 16, bottom: 28, left: 40 }

/** Single-series FTP line: one hue, direct labels on first/last point, tap a point for its value. */
export function FtpChart({ points }: { points: FtpPoint[] }) {
  const [active, setActive] = useState<number | null>(null)
  if (points.length === 0) return <p className="py-6 text-center text-sm text-mute">Sem FTP registado.</p>

  const values = points.map((p) => p.ftp)
  const lo = Math.floor((Math.min(...values) - 20) / 20) * 20
  const hi = Math.ceil((Math.max(...values) + 20) / 20) * 20
  const iw = W - PAD.left - PAD.right
  const ih = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw)
  const y = (v: number) => PAD.top + ih - ((v - lo) / (hi - lo)) * ih
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.ftp)}`).join(' ')
  const ticks = [lo, Math.round((lo + hi) / 2 / 10) * 10, hi]
  const label = (p: FtpPoint) => (p.date ? shortDate(p.date) : p.label)
  const shown = active ?? null

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`FTP: ${points.map((p) => `${label(p)} ${p.ftp} W`).join(', ')}`}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#252c36" strokeWidth={1} />
          <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#8b95a3">
            {t}
          </text>
        </g>
      ))}
      <path d={path} fill="none" stroke="#4b8df8" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => {
        const first = i === 0
        const last = i === points.length - 1
        return (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.ftp)} r={5} fill="#4b8df8" stroke="#13171c" strokeWidth={2} />
            {(first || last || shown === i) && (
              <text
                x={x(i)}
                y={y(p.ftp) - 10}
                textAnchor={points.length === 1 || (!first && !last) ? 'middle' : last ? 'end' : 'start'}
                dx={points.length === 1 || (!first && !last) ? 0 : last ? -4 : 4}
                fontSize={13}
                fontWeight={700}
                fill="#fff"
              >
                {p.ftp} W
              </text>
            )}
            {(first || last) && (
              <text x={x(i)} y={H - 8} textAnchor={points.length === 1 ? 'middle' : last ? 'end' : 'start'} fontSize={11} fill="#8b95a3">
                {label(p)}
              </text>
            )}
            {/* larger invisible hit target */}
            <circle
              cx={x(i)}
              cy={y(p.ftp)}
              r={18}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onClick={() => setActive(active === i ? null : i)}
            >
              <title>{`${label(p)}: ${p.ftp} W${p.weight ? ` · ${p.weight} kg` : ''}`}</title>
            </circle>
          </g>
        )
      })}
      {shown != null && shown !== 0 && shown !== points.length - 1 && (
        <text x={x(shown)} y={H - 8} textAnchor="middle" fontSize={11} fill="#fff">
          {label(points[shown])}
        </text>
      )}
    </svg>
  )
}
