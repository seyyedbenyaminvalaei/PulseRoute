import { motion } from 'framer-motion'
import { CircleSlash2, MapPin, Router } from 'lucide-react'
import type { TraceHop } from '@shared/types'
import { cn, formatMs, shortIp } from '../../lib/utils'
import { useI18n } from '../../i18n'
import { Badge } from '../ui/Badge'

interface TraceTimelineProps {
  hops: TraceHop[]
  destinationIp: string
  lastResponsiveIp: string | null
  running: boolean
}

export function TraceTimeline({
  hops,
  destinationIp,
  lastResponsiveIp,
  running
}: TraceTimelineProps): JSX.Element {
  const { t } = useI18n()
  if (hops.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="relative mb-5 grid size-14 place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-muted">
          <Router className="size-5" />
          <span className="pulse-ring absolute inset-0 rounded-2xl border border-accent/20" />
        </div>
        <h3 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-white">
          {t('No hops captured yet')}
        </h3>
        <p className="mt-2 max-w-[330px] text-[11.5px] leading-relaxed text-muted">
          {t('Run a trace to probe every router on the way to your target. Filtered hops stay visible instead of disappearing.')}
        </p>
      </div>
    )
  }

  const maxAvg = Math.max(...hops.map((hop) => hop.avg ?? 0), 1)

  return (
    <div className="pt-1">
      {hops.map((hop, index) => {
        const isLast = index === hops.length - 1
        const timeout = hop.ip === null
        const destination = hop.ip === destinationIp
        const lastAlive = hop.ip !== null && hop.ip === lastResponsiveIp
        const loss = Math.round(hop.loss)
        const width = hop.avg ? Math.max(4, (hop.avg / maxAvg) * 100) : 0
        const tone = timeout ? '#ff6464' : destination ? '#c6f432' : '#5eead4'

        return (
          <motion.div
            key={`${hop.hop}-${hop.ip ?? 'timeout'}`}
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="group relative flex gap-4"
          >
            <div className="relative flex w-8 shrink-0 flex-col items-center">
              <div
                className={cn(
                  'relative z-10 grid size-8 place-items-center rounded-full border font-mono text-[10px]',
                  timeout
                    ? 'border-danger/25 border-dashed bg-danger/[0.06] text-danger/70'
                    : destination
                      ? 'border-accent/40 bg-accent/[0.12] text-accent shadow-[0_0_20px_-4px_rgba(198,244,50,0.45)]'
                      : 'border-white/[0.1] bg-[#0f141b] text-white/55 group-hover:border-mint/30'
                )}
              >
                {timeout ? <CircleSlash2 className="size-3.5" /> : hop.hop}
              </div>
              {!isLast && (
                <div
                  className="w-px flex-1"
                  style={{
                    background: timeout
                      ? 'repeating-linear-gradient(to bottom, rgba(255,100,100,0.35) 0 3px, transparent 3px 8px)'
                      : 'linear-gradient(to bottom, rgba(255,255,255,0.13), rgba(255,255,255,0.045))'
                  }}
                />
              )}
            </div>

            <div className={cn('min-w-0 flex-1 pb-5', isLast && 'pb-1')}>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'truncate font-mono text-[11.5px]',
                      timeout ? 'text-danger/65' : destination ? 'text-accent' : 'text-white/82'
                    )}
                  >
                    {timeout ? t('No ICMP response') : hop.ip}
                  </span>
                  <Badge
                    tone={destination ? 'accent' : timeout ? 'danger' : 'neutral'}
                    className="text-[8.5px]"
                  >
                    {destination ? t('Destination') : t(hop.zone)}
                  </Badge>
                  {lastAlive && !destination && (
                    <span className="inline-flex items-center gap-1 text-[8.5px] text-mint/80">
                      <MapPin className="size-2.5" /> {t('last alive')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {loss > 0 && (
                    <span className={cn('text-[8.5px]', timeout ? 'text-danger/70' : 'text-warning/80')}>
                      {t('{value}% filtered', { value: loss })}
                    </span>
                  )}
                  <span className={cn('num text-[12px]', timeout ? 'text-danger/60' : 'text-white/70')}>
                    {timeout ? '*' : `${formatMs(hop.avg)} ms`}
                  </span>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1">
                {hop.rtts.map((rtt, rttIndex) => (
                  <span
                    key={`rtt-${rttIndex}`}
                    className="rounded-md border border-white/[0.07] bg-white/[0.025] px-1.5 py-0.5 font-mono text-[8.5px] text-white/55"
                  >
                    {formatMs(rtt)} ms
                  </span>
                ))}
                {Array.from({ length: hop.timeoutCount }).map((_, timeoutIndex) => (
                  <span
                    key={`timeout-${timeoutIndex}`}
                    title={t('Probe filtered or timed out')}
                    className="rounded-md border border-danger/15 bg-danger/[0.05] px-1.5 py-0.5 font-mono text-[8.5px] text-danger/70"
                  >
                    *
                  </span>
                ))}
                {hop.rtts.length === 0 && hop.timeoutCount === 0 && (
                  <span className="text-[8.5px] text-dim">{t('No probe data')}</span>
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.045]">
                  <div
                    className="h-full rounded-full transition-[width] duration-700"
                    style={{
                      width: `${width}%`,
                      background: `linear-gradient(90deg, ${tone}55, ${tone}cc)`,
                      boxShadow: timeout ? 'none' : `0 0 10px ${tone}33`
                    }}
                  />
                </div>
                <span className="w-9 text-right font-mono text-[7.5px] text-white/20">
                  H{String(hop.hop).padStart(2, '0')}
                </span>
              </div>
            </div>
          </motion.div>
        )
      })}

      {running && (
        <div className="flex gap-4">
          <div className="flex w-8 shrink-0 flex-col items-center">
            <div className="relative grid size-8 place-items-center rounded-full border border-accent/25 bg-accent/[0.06]">
              <span className="size-1.5 animate-ping rounded-full bg-accent" />
            </div>
          </div>
          <div className="flex h-8 items-center gap-2 text-[10px] text-dim">
            {t('Probing next hop')}
            <span className="flex gap-1">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="size-1 animate-pulse rounded-full bg-muted"
                  style={{ animationDelay: `${dot * 160}ms` }}
                />
              ))}
            </span>
          </div>
        </div>
      )}

      {!running && hops.length > 0 && hops[hops.length - 1].ip !== destinationIp && (
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] px-3 py-2.5 text-[10px] text-dim">
          <MapPin className="size-3.5" />
          {t('Target {ip} was not confirmed by the final hop.', { ip: shortIp(destinationIp, 32) })}
        </div>
      )}
    </div>
  )
}
