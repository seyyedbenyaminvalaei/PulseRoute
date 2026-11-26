import { ArrowRight, ArrowUpRight, CircleDot, Route, TriangleAlert } from 'lucide-react'
import type { TraceHop } from '@shared/types'
import { cn, formatMs, timeAgo } from '../../lib/utils'
import { runTrace } from '../../lib/actions'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { Badge } from '../ui/Badge'
import { QualityBadge } from '../ui/MetricCard'
import { SectionHeader } from '../ui/PageHeader'

function sampleHops(hops: TraceHop[], count = 5): TraceHop[] {
  if (hops.length <= count) return hops
  const indices = new Set<number>()
  for (let index = 0; index < count; index++) {
    indices.add(Math.round((index / (count - 1)) * (hops.length - 1)))
  }
  return [...indices].sort((a, b) => a - b).map((index) => hops[index])
}

function RoutePreview({ hops, live }: { hops: TraceHop[]; live: boolean }): JSX.Element {
  const nodes = sampleHops(hops, 5)
  return (
    <div className="relative mt-5 mb-1">
      <div className="absolute left-[6%] right-[6%] top-[25px] h-px bg-gradient-to-r from-white/[0.06] via-white/[0.16] to-white/[0.08]" />
      <div className="relative flex items-start justify-between">
        {nodes.map((hop, index) => {
          const isLast = index === nodes.length - 1
          const timeout = hop.ip === null
          return (
            <div key={hop.hop} className="relative z-10 flex min-w-0 flex-1 flex-col items-center">
              <span className="mb-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
                {idxLabel(hop.hop)}
              </span>
              <span
                className={cn(
                  'relative grid size-[13px] place-items-center rounded-full border-2',
                  timeout
                    ? 'border-danger/40 bg-danger/10'
                    : isLast
                      ? 'border-accent bg-accent/20 shadow-[0_0_16px_rgba(198,244,50,0.35)]'
                      : 'border-mint/60 bg-mint/15'
                )}
              >
                {timeout ? (
                  <span className="size-[3px] rounded-full bg-danger" />
                ) : (
                  <span className={cn('size-[4px] rounded-full', isLast ? 'bg-accent' : 'bg-mint')} />
                )}
                {live && isLast && <span className="pulse-ring absolute size-4 rounded-full border border-accent/60" />}
              </span>
              <span
                className={cn(
                  'mt-2 truncate font-mono text-[9px]',
                  timeout ? 'text-danger/70' : 'text-white/55'
                )}
              >
                {timeout ? '* * *' : `${formatMs(hop.avg)} ms`}
              </span>
              <span className="mt-0.5 max-w-[76px] truncate font-mono text-[7.5px] text-white/22">
                {hop.ip ?? 'timeout'}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function idxLabel(hop: number): string {
  return `H${String(hop).padStart(2, '0')}`
}

export function RouteSnapshot({ className }: { className?: string }): JSX.Element {
  const trace = useAppStore((state) => state.trace)
  const running = useAppStore((state) => state.running.trace)
  const liveHops = useAppStore((state) => state.traceProgress)
  const target = useAppStore((state) => state.target)
  const setPage = useAppStore((state) => state.setPage)
  const { t } = useI18n()

  const hops = trace?.hops ?? liveHops
  const quality = trace?.quality ?? 'fair'

  return (
    <div className={cn('panel flex flex-col p-5', className)}>
      <SectionHeader
        title={t('Route snapshot')}
        description={
          running
            ? t('Probing hop {count} for {target}…', { count: liveHops.length || 1, target })
            : trace
              ? t('{count} hops · {filtered} filtered probes', {
                  count: trace.hops.length,
                  filtered: trace.timeoutTotal
                })
              : t('See every router between you and the target.')
        }
        icon={<Route className="size-4" />}
        action={
          trace && !running ? (
            <QualityBadge quality={quality} />
          ) : running ? (
            <Badge tone="accent" dot>
              {t('Live')}
            </Badge>
          ) : null
        }
      />

      {hops.length > 0 ? (
        <RoutePreview hops={hops} live={running} />
      ) : (
        <div className="relative mt-4 overflow-hidden rounded-xl border border-white/[0.05] bg-white/[0.015] px-4 py-5">
          <svg
            viewBox="0 0 340 64"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
            aria-hidden
          >
            <path
              d="M8 46c46 0 44-28 92-28s58 32 108 32 48-22 124-22"
              stroke="rgba(255,255,255,0.055)"
              strokeWidth="1"
            />
            <path
              d="M8 46c46 0 44-28 92-28s58 32 108 32 48-22 124-22"
              stroke="rgba(198,244,50,0.26)"
              strokeWidth="1"
              className="route-dash"
            />
            {[8, 100, 208, 324].map((x, index) => (
              <circle
                key={x}
                cx={x}
                cy={[46, 18, 50, 28][index]}
                r={index === 3 ? 3 : 2}
                fill={index === 3 ? '#c6f432' : 'rgba(255,255,255,0.35)'}
              />
            ))}
          </svg>
          <div className="relative flex items-center justify-between gap-4">
            <div>
              <p className="text-[12px] font-medium text-white/80">{t('No route mapped yet')}</p>
              <p className="mt-1 max-w-[260px] text-[10.5px] leading-relaxed text-dim">
                {t('Trace the path to reveal hubs, filtered hops, and the last responsive IP.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPage('trace')
                void runTrace()
              }}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-accent/20 bg-accent/[0.08] text-accent transition-all hover:bg-accent hover:text-ink"
              aria-label={t('Trace route')}
            >
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      {running && hops.length === 0 && (
        <div className="mt-4 flex items-center gap-2 text-[10px] text-dim">
          <span className="soft-pulse size-1.5 rounded-full bg-accent" />
          {t('Waiting for the first hop to answer…')}
        </div>
      )}

      {trace?.trailingTimeouts ? (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-warning/15 bg-warning/[0.045] px-3 py-2.5 text-[10px] leading-relaxed text-warning/90">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
          <span>
            {t('Path went dark after hop {hop}. Last visible IP:', {
              hop: trace.lastResponsiveHop ?? '—'
            })}{' '}
            <span className="font-mono">{trace.lastResponsiveIp}</span>
          </span>
        </div>
      ) : null}

      {trace && (
        <div className="mt-auto grid grid-cols-3 divide-x divide-white/[0.055] border-t border-white/[0.05] pt-3.5">
          <div>
            <div className="text-[9px] uppercase tracking-[0.14em] text-dim">{t('Avg latency')}</div>
            <div className="mt-1 num text-[14px] text-white/85">
              {formatMs(trace.avgLatency)} <span className="text-[9px] text-dim">ms</span>
            </div>
          </div>
          <div className="pl-4">
            <div className="text-[9px] uppercase tracking-[0.14em] text-dim">{t('Timeouts')}</div>
            <div
              className={cn(
                'mt-1 num text-[14px]',
                trace.timeoutTotal > 0 ? 'text-warning' : 'text-mint'
              )}
            >
              {trace.timeoutTotal}
            </div>
          </div>
          <div className="pl-4">
            <div className="text-[9px] uppercase tracking-[0.14em] text-dim">{t('Last seen')}</div>
            <div className="mt-1 truncate font-mono text-[11px] text-white/65">
              {trace.lastResponsiveIp ?? '—'}
            </div>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-[9.5px] text-dim">
        <span className="flex items-center gap-1.5">
          <CircleDot className="size-3" />
          {trace ? timeAgo(trace.startedAt) : t('ICMP TTL probe')}
        </span>
        <button
          type="button"
          onClick={() => setPage('trace')}
          className="group flex items-center gap-1 text-muted transition-colors hover:text-accent"
        >
          {t('Open tracer')}
          <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  )
}
