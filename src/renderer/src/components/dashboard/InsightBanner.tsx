import { ArrowRight, Radar, Sparkles } from 'lucide-react'
import { formatMs } from '../../lib/utils'
import { runTrace } from '../../lib/actions'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'

function RouteOrbArt(): JSX.Element {
  const { t } = useI18n()
  return (
    <svg
      viewBox="0 0 460 220"
      fill="none"
      className="h-full w-full"
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="orb-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#c6f432" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#5eead4" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="orb-line" x1="80" y1="40" x2="400" y2="190" gradientUnits="userSpaceOnUse">
          <stop stopColor="#c6f432" stopOpacity="0.1" />
          <stop offset="0.5" stopColor="#c6f432" stopOpacity="0.8" />
          <stop offset="1" stopColor="#5eead4" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id="orb-line-2" x1="120" y1="180" x2="360" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5eead4" stopOpacity="0.05" />
          <stop offset="0.6" stopColor="#5eead4" stopOpacity="0.45" />
          <stop offset="1" stopColor="#c6f432" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <circle cx="300" cy="110" r="165" fill="url(#orb-glow)" />
      <g opacity="0.55">
        <ellipse cx="300" cy="110" rx="152" ry="152" stroke="rgba(255,255,255,0.055)" />
        <ellipse cx="300" cy="110" rx="116" ry="116" stroke="rgba(255,255,255,0.05)" />
        <ellipse cx="300" cy="110" rx="80" ry="80" stroke="rgba(255,255,255,0.045)" />
        <path d="M148 110h304M300-42v304" stroke="rgba(255,255,255,0.035)" />
        <path
          d="M190 36c48 50 78 100 84 156M410 36c-48 50-78 100-84 156"
          stroke="rgba(255,255,255,0.03)"
        />
      </g>

      <path
        d="M86 158C152 158 156 68 230 68s76 70 144 54 52-38 52-38"
        stroke="rgba(255,255,255,0.1)"
        strokeWidth="1"
      />
      <path
        d="M86 158C152 158 156 68 230 68s76 70 144 54 52-38 52-38"
        stroke="url(#orb-line)"
        strokeWidth="1.5"
        className="route-dash"
      />
      <path
        d="M108 196c58 0 70-84 132-96s86 40 146 18"
        stroke="url(#orb-line-2)"
        strokeWidth="1"
        strokeDasharray="2 6"
        opacity="0.7"
      />

      {[
        { x: 86, y: 158, r: 3, fill: '#c6f432' },
        { x: 168, y: 124, r: 2, fill: 'rgba(255,255,255,0.35)' },
        { x: 230, y: 68, r: 2.5, fill: '#c6f432' },
        { x: 308, y: 112, r: 2, fill: 'rgba(255,255,255,0.3)' },
        { x: 426, y: 84, r: 3.5, fill: '#5eead4' }
      ].map((node, index) => (
        <g key={index}>
          <circle cx={node.x} cy={node.y} r={node.r + 5} fill={node.fill} opacity="0.08" />
          <circle cx={node.x} cy={node.y} r={node.r} fill={node.fill} />
        </g>
      ))}

      <circle cx="426" cy="84" r="14" stroke="rgba(94,234,212,0.25)" strokeWidth="1" />
      <circle cx="426" cy="84" r="22" stroke="rgba(94,234,212,0.1)" strokeWidth="1" />

      <g opacity="0.5" fontFamily="monospace" fontSize="7" fill="rgba(255,255,255,0.32)">
        <text x="76" y="145">{t('LOCAL')}</text>
        <text x="214" y="55">{t('ISP CORE')}</text>
        <text x="388" y="62">{t('EDGE')}</text>
      </g>
    </svg>
  )
}

export function InsightBanner(): JSX.Element {
  const scan = useAppStore((state) => state.scan)
  const setPage = useAppStore((state) => state.setPage)
  const { t } = useI18n()

  const recommended = scan?.dns?.results.find(
    (result) => result.resolverId === scan.dns?.recommendedId
  )
  const system = scan?.dns?.results.find((result) => result.resolverId === 'system')
  const delta =
    recommended?.avgPing != null && system?.avgPing != null
      ? Math.max(0, system.avgPing - recommended.avgPing)
      : null

  const title =
    delta !== null && delta >= 0.6
      ? t('{delta} ms recovered on every lookup.', { delta: formatMs(delta, 0) })
      : recommended
        ? t('{name} is your fastest route.', { name: t(recommended.name) })
        : t('The shortest path is not always the fastest.')

  const description = recommended
    ? t(
        '{name} delivered {ping} ms resolver latency and a {lookup} ms lookup for {target}. Trace the full path to spot filtering, jitter, and detours.',
        {
          name: t(recommended.name),
          ping: formatMs(recommended.avgPing),
          lookup: formatMs(recommended.resolveMs),
          target: scan?.dns?.target.hostname ?? ''
        }
      )
    : t(
        'Benchmark public resolvers against your ISP, then trace every hop. PulseRoute shows the last responsive IP when a path goes dark.'
      )

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-white/[0.07] bg-[linear-gradient(115deg,#0c1310_0%,#0a0f12_45%,#0a0d12_100%)]">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
      <div className="pointer-events-none absolute -left-24 top-0 size-72 rounded-full bg-accent/[0.07] blur-[90px]" />
      <div className="pointer-events-none absolute right-0 top-1/2 h-[220px] w-[52%] -translate-y-1/2 opacity-80">
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0e11] via-transparent to-transparent z-10" />
        <RouteOrbArt />
      </div>

      <div className="relative z-10 flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between lg:p-7">
        <div className="max-w-[560px]">
          <div className="flex items-center gap-2">
            <Badge tone="accent" dot>
              {t('Route intelligence')}
            </Badge>
            <span className="flex items-center gap-1 text-[9px] uppercase tracking-[0.16em] text-dim">
              <Sparkles className="size-2.5 text-accent/60" />
              {t('Pulse report')}
            </span>
          </div>
          <h2 className="mt-3.5 font-display text-[24px] font-semibold leading-[1.15] tracking-[-0.035em] text-white lg:text-[27px]">
            {title}
          </h2>
          <p className="mt-2 max-w-[500px] text-[11.5px] leading-relaxed text-muted">{description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Button
              size="md"
              variant="primary"
              leftIcon={<ArrowRight className="size-3.5" />}
              onClick={() => {
                setPage('trace')
                void runTrace()
              }}
            >
              {t('Trace this route')}
            </Button>
            <Button
              size="md"
              variant="ghost"
              leftIcon={<Radar className="size-3.5" />}
              onClick={() => setPage('dns')}
            >
              {t('Compare resolvers')}
            </Button>
          </div>
        </div>

        <div className="hidden w-[210px] shrink-0 flex-col gap-3 rounded-2xl border border-white/[0.07] bg-black/20 p-4 backdrop-blur-sm md:flex">
          <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-dim">
            {t('Benchmark signature')}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="num text-[28px] font-medium leading-none text-white">
              {scan?.ping ? formatMs(scan.ping.avg, 0) : '—'}
            </span>
            <span className="text-[10px] text-muted">{t('ms target')}</span>
          </div>
          <div className="space-y-2 border-t border-white/[0.06] pt-3">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-dim">{t('Jitter')}</span>
              <span className="num text-white/70">{formatMs(scan?.ping?.jitter)} ms</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-dim">{t('Loss')}</span>
              <span className="num text-white/70">{formatMs(scan?.ping?.loss)}%</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-dim">{t('Best resolver')}</span>
              <span className="max-w-[100px] truncate text-accent">
                {recommended ? t(recommended.name) : t('Not scanned')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
