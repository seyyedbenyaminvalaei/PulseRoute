import { useId } from 'react'
import { cn } from '../../lib/utils'

interface SparklineProps {
  data: Array<number | null | undefined>
  color?: string
  height?: number
  className?: string
  fill?: boolean
  showDot?: boolean
  strokeWidth?: number
}

export function Sparkline({
  data,
  color = '#c6f432',
  height = 40,
  className,
  fill = true,
  showDot = true,
  strokeWidth = 1.6
}: SparklineProps): JSX.Element {
  const gradientId = useId()
  const clean = data.map((value) => (typeof value === 'number' && Number.isFinite(value) ? value : null))
  const values = clean.filter((value): value is number => value !== null)

  if (values.length === 0) {
    return (
      <div
        className={cn('flex w-full items-center', className)}
        style={{ height }}
        aria-hidden
      >
        <div className="h-px w-full bg-gradient-to-r from-white/[0.03] via-white/[0.09] to-white/[0.03]" />
      </div>
    )
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const spread = max - min || 1
  const width = 100
  const pad = 2
  const usableHeight = 100 - pad * 2
  const points = clean.map((value, index) => {
    const x = clean.length === 1 ? width : (index / (clean.length - 1)) * width
    const normalized = value === null ? 0.5 : (value - min) / spread
    const y = 100 - pad - normalized * usableHeight
    return { x, y, value }
  })

  // A single drawable path with gaps for missing samples.
  const segments: string[] = []
  let current: string[] = []
  for (const point of points) {
    if (point.value === null) {
      if (current.length > 1) segments.push(current.join(' '))
      current = []
    } else {
      current.push(`${current.length === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    }
  }
  if (current.length > 1) segments.push(current.join(' '))
  const linePath = segments.join(' ')
  const last = [...points].reverse().find((point) => point.value !== null)
  const lastYPercent = last ? last.y : 50

  return (
    <div className={cn('relative w-full', className)} style={{ height }} aria-hidden>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="block overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {fill && linePath && (
          <path
            d={`${linePath} L100,100 L0,100 Z`}
            fill={`url(#${gradientId})`}
            stroke="none"
          />
        )}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      {showDot && last && (
        <span
          className="absolute right-0 size-1.5 -translate-y-1/2 rounded-full"
          style={{
            top: `${lastYPercent}%`,
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}`
          }}
        />
      )}
    </div>
  )
}
