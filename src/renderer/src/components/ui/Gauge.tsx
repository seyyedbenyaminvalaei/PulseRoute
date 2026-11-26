import { useId, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface GaugeProps {
  value: number
  max?: number
  label: string
  unit?: string
  color?: string
  secondaryColor?: string
  active?: boolean
  sublabel?: ReactNode
  className?: string
}

export function Gauge({
  value,
  max = 1000,
  label,
  unit = 'Mbps',
  color = '#c6f432',
  secondaryColor = '#5eead4',
  active = false,
  sublabel,
  className
}: GaugeProps): JSX.Element {
  const gradientId = useId()
  const glowId = useId()
  const pct = Math.max(0, Math.min(1, value / max))
  const center = { x: 120, y: 122 }
  const radius = 94
  const angle = Math.PI + pct * Math.PI
  const dotX = center.x + radius * Math.cos(angle)
  const dotY = center.y + radius * Math.sin(angle)

  const ticks = Array.from({ length: 13 }, (_, index) => {
    const tickAngle = Math.PI + (index / 12) * Math.PI
    const inner = 80
    const outer = index % 3 === 0 ? 88 : 84
    return {
      x1: center.x + inner * Math.cos(tickAngle),
      y1: center.y + inner * Math.sin(tickAngle),
      x2: center.x + outer * Math.cos(tickAngle),
      y2: center.y + outer * Math.sin(tickAngle),
      lit: index / 12 <= pct
    }
  })

  return (
    <div className={cn('relative w-full max-w-[300px]', className)}>
      <svg viewBox="0 0 240 138" className="block w-full overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="26" y1="122" x2="214" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor={color} />
            <stop offset="1" stopColor={secondaryColor} />
          </linearGradient>
          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {ticks.map((tick, index) => (
          <line
            key={index}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={tick.lit ? color : 'rgba(255,255,255,0.11)'}
            strokeOpacity={tick.lit ? 0.45 : 1}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        ))}

        <path
          d="M26 122 A94 94 0 0 1 214 122"
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="9"
          strokeLinecap="round"
          pathLength={100}
        />
        <path
          d="M26 122 A94 94 0 0 1 214 122"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="9"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${pct * 100} 100`}
          style={{
            transition: 'stroke-dasharray 700ms cubic-bezier(0.22, 1, 0.36, 1)',
            filter: active ? `url(#${glowId})` : undefined
          }}
        />
        {pct > 0.005 && (
          <circle
            cx={dotX}
            cy={dotY}
            r="4"
            fill="#07080b"
            stroke={`url(#${gradientId})`}
            strokeWidth="2.5"
            style={{ filter: `drop-shadow(0 0 5px ${color})` }}
          />
        )}

        <text x="26" y="134" fill="rgba(139,147,167,0.6)" fontSize="8" textAnchor="middle">
          0
        </text>
        <text x="214" y="134" fill="rgba(139,147,167,0.6)" fontSize="8" textAnchor="middle">
          {max >= 1000 ? `${max / 1000}G` : max}
        </text>
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-[12%] flex flex-col items-center text-center">
        <span className="eyebrow mb-1.5">{label}</span>
        <div className="flex items-baseline gap-1.5">
          <span className="num text-[38px] font-medium leading-none tracking-[-0.055em] text-white">
            {value <= 0 ? '—' : value >= 1000 ? (value / 1000).toFixed(2) : value.toFixed(value >= 100 ? 0 : 1)}
          </span>
          <span className="text-[11px] font-medium text-muted">{value >= 1000 ? 'Gbps' : unit}</span>
        </div>
        {sublabel && <div className="mt-2">{sublabel}</div>}
      </div>
    </div>
  )
}
