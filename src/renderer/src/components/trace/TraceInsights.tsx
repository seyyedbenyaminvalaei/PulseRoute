import {
  Activity,
  ArrowRight,
  Compass,
  Lightbulb,
  RadioTower,
  Route,
  ShieldCheck,
  TriangleAlert,
  Zap
} from 'lucide-react'
import type { TraceResult } from '@shared/types'
import { cn, formatMs, shortIp } from '../../lib/utils'
import { useI18n, type Translator } from '../../i18n'
import { SectionHeader } from '../ui/PageHeader'
import { Badge } from '../ui/Badge'

interface TraceInsightsProps {
  trace: TraceResult | null
  recommendedDns?: string
  running: boolean
}

interface Tip {
  tone: 'accent' | 'warning' | 'danger' | 'mint'
  icon: JSX.Element
  title: string
  body: string
}

const toneStyles = {
  accent: {
    text: 'text-accent',
    bg: 'bg-accent/[0.07]',
    border: 'border-accent/15'
  },
  mint: {
    text: 'text-mint',
    bg: 'bg-mint/[0.07]',
    border: 'border-mint/15'
  },
  warning: {
    text: 'text-warning',
    bg: 'bg-warning/[0.07]',
    border: 'border-warning/15'
  },
  danger: {
    text: 'text-danger',
    bg: 'bg-danger/[0.07]',
    border: 'border-danger/15'
  }
}

function buildTips(trace: TraceResult, recommendedDns: string | undefined, t: Translator): Tip[] {
  const tips: Tip[] = []
  const responsive = trace.hops.filter((hop) => hop.avg !== null && hop.ip !== null)

  const jumps = responsive.slice(1).map((hop, index) => ({
    from: responsive[index],
    to: hop,
    delta: (hop.avg ?? 0) - (responsive[index].avg ?? 0)
  }))
  const biggestJump = jumps.sort((a, b) => b.delta - a.delta)[0]
  const unstable = [...responsive]
    .filter((hop) => hop.rtts.length >= 2)
    .map((hop) => ({ hop, spread: (hop.worst ?? 0) - (hop.best ?? 0) }))
    .sort((a, b) => b.spread - a.spread)[0]

  if (trace.trailingTimeouts > 0) {
    tips.push({
      tone: 'warning',
      icon: <RadioTower className="size-3.5" />,
      title: t('Path goes dark after hop {hop}', { hop: trace.lastResponsiveHop ?? '—' }),
      body: t(
        'The last responsive IP was {ip}. Some networks filter ICMP at the edge; validate with a TCP game connection before treating this as downtime.',
        { ip: trace.lastResponsiveIp ?? '—' }
      )
    })
  }

  if (!trace.destinationReached) {
    tips.push({
      tone: 'danger',
      icon: <TriangleAlert className="size-3.5" />,
      title: t('Destination was not confirmed'),
      body: t(
        'No final hop matched {ip}. If your game still connects, the host may rate-limit ICMP probes rather than the route being broken.',
        { ip: trace.target.address }
      )
    })
  }

  if (biggestJump && biggestJump.delta >= 15) {
    tips.push({
      tone: 'accent',
      icon: <Zap className="size-3.5" />,
      title: t('Biggest RTT jump: +{value} ms', { value: formatMs(biggestJump.delta, 0) }),
      body: t(
        'Latency rises between hop {from} ({fromIp}) and hop {to} ({toIp}). That hand-off is the likely peering bottleneck.',
        {
          from: biggestJump.from.hop,
          fromIp: shortIp(biggestJump.from.ip),
          to: biggestJump.to.hop,
          toIp: shortIp(biggestJump.to.ip)
        }
      )
    })
  }

  if (unstable && unstable.spread >= 10) {
    tips.push({
      tone: 'warning',
      icon: <Activity className="size-3.5" />,
      title: t('Jitter pocket at hop {hop}', { hop: unstable.hop.hop }),
      body: t(
        'Probe range {best}–{worst} ms ({spread} ms spread). Wired Ethernet and a quiet background link help isolate local jitter.',
        {
          best: formatMs(unstable.hop.best),
          worst: formatMs(unstable.hop.worst),
          spread: formatMs(unstable.spread, 0)
        }
      )
    })
  }

  if (trace.avgLatency !== null && trace.avgLatency > 80) {
    tips.push({
      tone: 'warning',
      icon: <Compass className="size-3.5" />,
      title: t('High end-to-end latency'),
      body: t(
        '{latency} ms to the last responsive hop is high for competitive play. Try the nearest game server region or check your ISP’s peering.',
        { latency: formatMs(trace.avgLatency) }
      )
    })
  }

  if (tips.length < 2 && trace.timeoutTotal > 0) {
    tips.push({
      tone: 'mint',
      icon: <ShieldCheck className="size-3.5" />,
      title: t('Filtered hops are usually harmless'),
      body: t(
        '{count} probes were filtered. Many core routers drop ICMP by design; only endpoint latency and loss affect gameplay.',
        { count: trace.timeoutTotal }
      )
    })
  }

  if (tips.length < 2) {
    tips.push({
      tone: 'mint',
      icon: <ShieldCheck className="size-3.5" />,
      title: t('Clean path detected'),
      body: trace.destinationReached
        ? t('The destination responded with stable latency and no trailing blackhole. This route is ready for play.')
        : t('No major latency spikes or packet loss pockets were found on the responsive hops.')
    })
  }

  if (recommendedDns) {
    tips.push({
      tone: 'accent',
      icon: <Lightbulb className="size-3.5" />,
      title: t('Pin {name} as your resolver', { name: recommendedDns }),
      body: t('It won the latest DNS benchmark. Faster lookups shorten matchmaking, login, and lobby handshakes without changing the route itself.')
    })
  }

  return tips.slice(0, 4)
}

function RouteProfile({ trace }: { trace: TraceResult }): JSX.Element {
  const { t } = useI18n()
  const maxAvg = Math.max(...trace.hops.map((hop) => hop.avg ?? 0), 1)
  const responsive = trace.hops.filter((hop) => hop.avg !== null)
  const average = responsive.length
    ? responsive.reduce((sum, hop) => sum + (hop.avg ?? 0), 0) / responsive.length
    : 0
  const jumps = responsive.slice(1).map((hop, index) => ({
    from: responsive[index],
    to: hop,
    delta: (hop.avg ?? 0) - (responsive[index].avg ?? 0)
  }))
  const biggestJump = jumps.sort((a, b) => b.delta - a.delta)[0]

  return (
    <div className="panel p-5">
      <SectionHeader
        title={t('Latency profile')}
        description={t('Round-trip time at each visible hub.')}
        icon={<Activity className="size-4" />}
        action={
          <Badge tone="neutral">
            {t('avg {value} ms', { value: formatMs(average, 0) })}
          </Badge>
        }
      />

      <div className="relative mt-6 rounded-xl border border-white/[0.055] bg-white/[0.016] px-4 pb-3 pt-5">
        <div className="relative flex h-[92px] items-end gap-[3px]">
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/[0.09]"
            style={{ bottom: `${(average / maxAvg) * 100}%` }}
          />
          {trace.hops.map((hop) => {
            const height = hop.avg ? Math.max(4, (hop.avg / maxAvg) * 92) : 3
            const timeout = hop.ip === null
            const destination = hop.ip === trace.target.address
            return (
              <div key={hop.hop} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="w-full rounded-t-[3px] transition-all duration-550"
                  style={{
                    height: `${height}px`,
                    background: timeout
                      ? 'repeating-linear-gradient(135deg, rgba(255,100,100,0.35) 0 2px, transparent 2px 5px)'
                      : `linear-gradient(180deg, ${destination ? '#c6f432' : '#5eead4'}cc, ${
                          destination ? '#c6f432' : '#5eead4'
                        }18)`,
                    opacity: timeout ? 0.7 : 0.9
                  }}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-white/[0.08] bg-[#12161e] px-1.5 py-0.5 font-mono text-[8px] text-white/75 group-hover:block">
                  H{hop.hop} · {timeout ? t('filtered') : `${formatMs(hop.avg)} ms`}
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-2 flex items-center justify-between font-mono text-[8px] text-dim">
          <span>H01</span>
          <span>H{String(trace.hops.length).padStart(2, '0')}</span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-white/[0.055] bg-white/[0.018] p-3">
          <div className="text-[8.5px] uppercase tracking-[0.12em] text-dim">{t('Biggest jump')}</div>
          <div className="mt-1.5 num text-[16px] text-white/85">
            {biggestJump && biggestJump.delta > 0 ? `+${formatMs(biggestJump.delta, 0)}` : '±0'}
            <span className="ml-1 text-[8px] text-dim">ms</span>
          </div>
          <div className="mt-0.5 truncate font-mono text-[8px] text-dim">
            {biggestJump
              ? t('hop {from} → {to}', { from: biggestJump.from.hop, to: biggestJump.to.hop })
              : t('No latency rise')}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.055] bg-white/[0.018] p-3">
          <div className="text-[8.5px] uppercase tracking-[0.12em] text-dim">{t('Visible hubs')}</div>
          <div className="mt-1.5 num text-[16px] text-white/85">
            {responsive.length}
            <span className="ml-1 text-[8px] text-dim">/ {trace.hops.length}</span>
          </div>
          <div className="mt-0.5 truncate text-[8px] text-dim">
            {t('{count} filtered probes', { count: trace.timeoutTotal })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-3 text-[8.5px] text-dim">
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-mint" /> {t('responsive')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-accent" /> {t('destination')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-sm bg-danger/60" /> {t('filtered')}
        </span>
      </div>
    </div>
  )
}

export function TraceInsights({ trace, recommendedDns, running }: TraceInsightsProps): JSX.Element {
  const { t } = useI18n()
  if (!trace) {
    return (
      <div className="panel p-5">
        <SectionHeader
          title={running ? t('Reading the path…') : t('How to read a trace')}
          description={
            running
              ? t('Hops, latency deltas, and filtered routers will be summarized instantly.')
              : t('Filters are not failures. The end-to-end picture is what matters.')
          }
          icon={<Route className="size-4" />}
        />
        <div className="mt-5 space-y-3">
          {[
            {
              title: t('Filtered ≠ broken'),
              body: t('Core routers deprioritize ICMP. A row of stars can still carry your traffic perfectly.'),
              marker: '*'
            },
            {
              title: t('Watch the last hop'),
              body: t('The final responsive IP and trailing timeouts tell you where the path actually goes dark.'),
              marker: 'IP'
            },
            {
              title: t('Read the jumps'),
              body: t('A sudden RTT rise at one hub points to peering or transit congestion, not your PC.'),
              marker: 'Δ'
            }
          ].map((item) => (
            <div key={item.title} className="flex gap-3 rounded-xl border border-white/[0.05] bg-white/[0.018] p-3.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] font-mono text-[10px] text-accent/80">
                {item.marker}
              </span>
              <div>
                <div className="text-[11px] font-medium text-white/75">{item.title}</div>
                <p className="mt-1 text-[10px] leading-relaxed text-dim">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
        {!running && (
          <div className="mt-4 flex items-center gap-2 text-[9.5px] text-dim">
            <ArrowRight className="size-3 text-accent/50" />
            {t('Run a trace above to unlock route-specific insights.')}
          </div>
        )}
      </div>
    )
  }

  const tips = buildTips(trace, recommendedDns, t)

  return (
    <div className="space-y-4">
      <RouteProfile trace={trace} />

      <div className="panel p-5">
        <SectionHeader
          title={t('Optimization playbook')}
          description={t('Generated from this route, locally.')}
          icon={<Lightbulb className="size-4" />}
          action={<Badge tone="accent">{t('Route IQ')}</Badge>}
        />
        <div className="mt-4 space-y-2.5">
          {tips.map((tip, index) => {
            const style = toneStyles[tip.tone]
            return (
              <div
                key={`${tip.title}-${index}`}
                className={cn('flex gap-3 rounded-xl border p-3.5', style.bg, style.border)}
              >
                <div className={cn('mt-0.5 shrink-0', style.text)}>{tip.icon}</div>
                <div>
                  <div className={cn('text-[11px] font-medium', style.text)}>{tip.title}</div>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">{tip.body}</p>
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-4 flex items-center gap-1.5 border-t border-white/[0.05] pt-3 text-[9px] text-dim">
          <ShieldCheck className="size-3 text-mint/60" />
          {t('Route tips are heuristics, not a substitute for in-game telemetry.')}
        </div>
      </div>
    </div>
  )
}
