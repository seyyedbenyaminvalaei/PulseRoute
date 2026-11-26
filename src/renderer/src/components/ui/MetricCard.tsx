import type { ReactNode } from 'react'
import type { RouteQuality } from '@shared/types'
import { cn, QUALITY_META } from '../../lib/utils'
import { useI18n } from '../../i18n'
import { Sparkline } from './Sparkline'

interface MetricCardProps {
  label: string
  value: ReactNode
  unit?: string
  hint?: ReactNode
  icon?: ReactNode
  tone?: string
  data?: Array<number | null | undefined>
  badge?: ReactNode
  featured?: boolean
  className?: string
}

export function MetricCard({
  label,
  value,
  unit,
  hint,
  icon,
  tone = '#c6f432',
  data,
  badge,
  featured = false,
  className
}: MetricCardProps): JSX.Element {
  return (
    <div
      className={cn(
        'panel group relative overflow-hidden p-5 transition-colors duration-300',
        featured && 'border-accent/[0.18]',
        className
      )}
    >
      {featured && (
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-44 rounded-full blur-3xl"
          style={{ background: `${tone}14` }}
        />
      )}
      <div className="relative flex items-start justify-between gap-3">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{label}</span>
        {icon ? (
          <div
            className="grid size-7 shrink-0 place-items-center rounded-lg border"
            style={{
              color: tone,
              borderColor: `${tone}24`,
              backgroundColor: `${tone}10`
            }}
          >
            {icon}
          </div>
        ) : (
          badge
        )}
      </div>

      <div className="relative mt-3 flex items-baseline gap-1.5">
        <span className="num text-[31px] font-medium leading-none tracking-[-0.055em] text-white">
          {value}
        </span>
        {unit && <span className="text-[11px] font-medium text-muted">{unit}</span>}
      </div>

      <div className="relative mt-3 flex min-h-[18px] items-end justify-between gap-3">
        {hint ? <div className="text-[11px] leading-snug text-dim">{hint}</div> : <span />}
        {data && <Sparkline data={data} color={tone} height={24} className="w-[72px] opacity-80" />}
      </div>
    </div>
  )
}

export function QualityBadge({
  quality,
  className,
  withDot = true
}: {
  quality: RouteQuality
  className?: string
  withDot?: boolean
}): JSX.Element {
  const { t } = useI18n()
  const meta = QUALITY_META[quality]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[10px] font-semibold',
        meta.text,
        meta.bg,
        meta.border,
        className
      )}
    >
      {withDot && <span className={cn('size-1.5 rounded-full', meta.dot)} />}
      {t(meta.label)}
    </span>
  )
}

export function LiveDot({ className }: { className?: string }): JSX.Element {
  return (
    <span className={cn('relative flex size-2', className)}>
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
      <span className="relative inline-flex size-2 rounded-full bg-accent" />
    </span>
  )
}
