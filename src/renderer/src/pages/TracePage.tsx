import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  Compass,
  Globe2,
  Route,
  TriangleAlert
} from 'lucide-react'
import { toast } from 'sonner'
import { cn, copyText, formatMs, formatNumber, formatTimestamp, QUALITY_META, shortIp } from '../lib/utils'
import { runTrace } from '../lib/actions'
import { MAX_HOP_OPTIONS, TIMEOUT_OPTIONS } from '@shared/network-options'
import { useAppStore } from '../store/useAppStore'
import { useI18n } from '../i18n'
import { PageHeader, SectionHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { QualityBadge } from '../components/ui/MetricCard'
import { TraceTimeline } from '../components/trace/TraceTimeline'
import { TraceInsights } from '../components/trace/TraceInsights'

export function TracePage(): JSX.Element {
  const target = useAppStore((state) => state.target)
  const scan = useAppStore((state) => state.scan)
  const trace = useAppStore((state) => state.trace)
  const liveHops = useAppStore((state) => state.traceProgress)
  const running = useAppStore((state) => state.running.trace)
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const { t } = useI18n()
  const recommendedDns = scan?.dns?.results.find(
    (result) => result.resolverId === scan.dns?.recommendedId
  )?.name
  const [draft, setDraft] = useState(target)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    setDraft(target)
  }, [target])

  useEffect(() => {
    if (!running) {
      setElapsed(0)
      return
    }
    const started = Date.now()
    setElapsed(0)
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - started) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [running])

  const hops = trace?.hops ?? liveHops
  const lastResponsiveLive = [...liveHops].reverse().find((hop) => hop.ip !== null)
  const destinationIp = trace?.target.address ?? scan?.target.address ?? ''
  const lastResponsiveIp = trace?.lastResponsiveIp ?? lastResponsiveLive?.ip ?? null
  const timeoutTotal = trace?.timeoutTotal ?? liveHops.reduce((sum, hop) => sum + hop.timeoutCount, 0)
  const quality = trace?.quality
  const qualityMeta = quality ? QUALITY_META[quality] : null

  const submit = (): void => {
    if (!draft.trim() || running) return
    void runTrace(draft.trim())
  }

  const copyReport = async (): Promise<void> => {
    if (!trace) return
    const lines = [
      t('PulseRoute — route trace'),
      t('Target: {host} ({ip})', { host: trace.target.hostname, ip: trace.target.address }),
      t('Captured: {value}', { value: formatTimestamp(trace.startedAt) }),
      t('Quality: {quality} · {hops} hops · {timeouts} filtered probes', {
        quality: t(QUALITY_META[trace.quality].label),
        hops: trace.hops.length,
        timeouts: trace.timeoutTotal
      }),
      t('Destination reached: {value}', {
        value: trace.destinationReached ? t('yes') : t('no')
      }),
      t('Last responsive IP: {ip} (hop {hop})', {
        ip: trace.lastResponsiveIp ?? '—',
        hop: trace.lastResponsiveHop ?? '—'
      }),
      t('Trailing timeouts: {count}', { count: trace.trailingTimeouts }),
      '',
      ...trace.hops.map((hop) => {
        const rtts = hop.rtts.length ? hop.rtts.map((rtt) => `${rtt} ms`).join(' / ') : '* * *'
        return `${String(hop.hop).padStart(2, '0')}  ${hop.ip ?? t('filtered').padEnd(
          15
        )}  ${rtts}${hop.timeoutCount ? `  (${hop.timeoutCount} ${t('filtered')})` : ''}`
      })
    ]
    const ok = await copyText(lines.join('\n'))
    if (ok) toast.success(t('Trace report copied'), { description: t('Plain text, ready to share.') })
    else toast.error(t('Could not access the clipboard'))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('Path topology')}
        title={t('Route trace')}
        description={t('Map every hub between you and the server, count filtered probes, and pin the last IP that answered when the path goes dark.')}
        actions={
          <>
            <div className="hidden items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-[10px] text-dim sm:flex">
              <Clock3 className="size-3" />
              {trace
                ? `${formatTimestamp(trace.startedAt)} · ${formatNumber(trace.durationMs / 1000, 1)}s`
                : running
                  ? t('Probing · {seconds}s', { seconds: elapsed })
                  : t('No trace yet')}
            </div>
            <Button
              variant="secondary"
              size="md"
              disabled={!trace}
              leftIcon={<ClipboardList className="size-3.5" />}
              onClick={() => void copyReport()}
            >
              {t('Copy report')}
            </Button>
          </>
        }
      />

      <div className="panel overflow-hidden">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
          className="grid grid-cols-1 items-end gap-3 p-4 md:grid-cols-[minmax(0,1fr)_130px_150px_auto]"
        >
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="eyebrow">{t('Destination')}</span>
              {trace && (
                <Badge tone={trace.destinationReached ? 'accent' : 'warning'} dot>
                  {trace.destinationReached ? t('Reached') : t('Partial path')}
                </Badge>
              )}
            </div>
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t('Hostname or IP address')}
              icon={<Globe2 className="size-4" />}
              spellCheck={false}
              autoComplete="off"
              right={<span className="hidden font-mono text-[9px] text-dim sm:block">ICMP TTL</span>}
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[9px] font-medium uppercase tracking-[0.13em] text-dim">
              {t('Max hops')}
            </span>
            <Select
              value={String(settings.maxHops)}
              onChange={(value) => updateSettings({ maxHops: Number(value) })}
              options={MAX_HOP_OPTIONS.map((value) => ({
                value: String(value),
                label: t('{value} hops', { value })
              }))}
              ariaLabel={t('Maximum hops')}
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[9px] font-medium uppercase tracking-[0.13em] text-dim">
              {t('Probe timeout')}
            </span>
            <Select
              value={String(settings.timeoutMs)}
              onChange={(value) => updateSettings({ timeoutMs: Number(value) })}
              options={TIMEOUT_OPTIONS.map((value) => ({
                value: String(value),
                label: `${value} ms`
              }))}
              ariaLabel={t('Probe timeout')}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={running}
            leftIcon={!running ? <Route className="size-4" /> : undefined}
            className="min-w-[142px]"
          >
            {running ? t('Tracing…') : t('Trace route')}
          </Button>
        </form>

        {running && (
          <div className="h-[2px] bg-white/[0.04]">
            <div
              className="h-full bg-gradient-to-r from-accent via-mint to-accent transition-all duration-700"
              style={{ width: `${Math.max(4, (hops.length / settings.maxHops) * 100)}%` }}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] px-4 py-2.5 text-[9.5px] text-dim">
          <span className="flex items-center gap-1.5">
            <Compass className="size-3" />
            {running
              ? t('Probing hop {count} — filtered routers remain visible', {
                  count: Math.min(hops.length + 1, settings.maxHops)
                })
              : t('Windows: tracert · macOS/Linux: traceroute. Each hop receives three ICMP probes.')}
          </span>
          <span>{t('All probes run locally')}</span>
        </div>
      </div>

      <div className="panel grid grid-cols-2 divide-white/[0.055] overflow-hidden lg:grid-cols-4 lg:divide-x">
        <div className="border-b border-white/[0.055] p-4 lg:border-b-0">
          <div className="text-[9px] uppercase tracking-[0.14em] text-dim">{t('Route quality')}</div>
          <div className="mt-2 flex items-center gap-2">
            {qualityMeta ? (
              <>
                <span className={cn('size-2 rounded-full', qualityMeta.dot)} />
                <span className={cn('font-display text-[19px] font-semibold', qualityMeta.text)}>
                  {t(qualityMeta.label)}
                </span>
              </>
            ) : running ? (
              <>
                <span className="soft-pulse size-2 rounded-full bg-accent" />
                <span className="text-[15px] text-muted">{t('Mapping…')}</span>
              </>
            ) : (
              <span className="text-[15px] text-dim">{t('Not traced')}</span>
            )}
          </div>
          <div className="mt-1 text-[9px] text-dim">
            {trace?.destinationReached
              ? t('Destination confirmed')
              : trace
                ? t('Destination not confirmed')
                : t('ICMP TTL probe')}
          </div>
        </div>

        <div className="border-b border-white/[0.055] p-4 lg:border-b-0">
          <div className="text-[9px] uppercase tracking-[0.14em] text-dim">{t('Hops discovered')}</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="num text-[22px] font-medium leading-none text-white/90">{hops.length || '—'}</span>
            <span className="text-[9px] text-dim">/ {settings.maxHops}</span>
          </div>
          <div className="mt-1 text-[9px] text-dim">
            {trace?.maxHopsReached
              ? t('Hop limit reached')
              : lastResponsiveIp
                ? t('Last alive {ip}', { ip: shortIp(lastResponsiveIp, 18) })
                : t('Waiting for replies')}
          </div>
        </div>

        <div className="border-b border-white/[0.055] p-4 lg:border-b-0">
          <div className="text-[9px] uppercase tracking-[0.14em] text-dim">{t('Filtered probes')}</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className={cn('num text-[22px] font-medium leading-none', timeoutTotal > 0 ? 'text-warning' : 'text-mint')}>
              {timeoutTotal || '0'}
            </span>
            <span className="text-[9px] text-dim">{t('timeouts')}</span>
          </div>
          <div className="mt-1 text-[9px] text-dim">
            {timeoutTotal > 0 ? t('Not necessarily packet loss') : t('No probes filtered')}
          </div>
        </div>

        <div className="p-4">
          <div className="text-[9px] uppercase tracking-[0.14em] text-dim">{t('Last responsive IP')}</div>
          <div className="mt-2 flex items-center gap-1.5">
            {trace?.trailingTimeouts ? (
              <TriangleAlert className="size-3.5 shrink-0 text-warning" />
            ) : (
              <CheckCircle2 className="size-3.5 shrink-0 text-mint/70" />
            )}
            <span className="truncate font-mono text-[12px] text-white/80">{lastResponsiveIp ?? '—'}</span>
          </div>
          <div className="mt-1 text-[9px] text-dim">
            {trace?.trailingTimeouts
              ? t(
                  trace.trailingTimeouts > 1
                    ? '{count} trailing hops silent'
                    : '{count} trailing hop silent',
                  { count: trace.trailingTimeouts }
                )
              : trace
                ? t('Hop {hop} gave the last reply', { hop: trace.lastResponsiveHop ?? '—' })
                : t('Awaiting trace')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="panel p-5 xl:col-span-7">
          <SectionHeader
            title={t('Hop timeline')}
            description={
              trace
                ? t('{count} hops captured in {time}s', {
                    count: trace.hops.length,
                    time: formatNumber(trace.durationMs / 1000, 1)
                  })
                : running
                  ? t('Capturing hubs · {count} so far', { count: liveHops.length })
                  : t('Every router that answered — plus the ones that did not.')
            }
            icon={<Route className="size-4" />}
            action={
              trace ? (
                <div className="flex items-center gap-2">
                  {trace.trailingTimeouts > 0 && <Badge tone="warning">{t('blackhole tail')}</Badge>}
                  <QualityBadge quality={trace.quality} />
                </div>
              ) : running ? (
                <Badge tone="accent" dot>
                  {t('Live')}
                </Badge>
              ) : null
            }
          />
          <div className="mt-5">
            <TraceTimeline
              hops={hops}
              destinationIp={destinationIp}
              lastResponsiveIp={lastResponsiveIp}
              running={running}
            />
          </div>
          {trace && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] pt-3.5 text-[9.5px] text-dim">
              <span className="flex items-center gap-1.5">
                <Clock3 className="size-3" />
                {t('Avg end-to-end {latency} ms · {time}s run', {
                  latency: formatMs(trace.avgLatency),
                  time: formatNumber(trace.durationMs / 1000, 1)
                })}
              </span>
              <span>{t('Last responsive: {ip}', { ip: trace.lastResponsiveIp ?? '—' })}</span>
            </div>
          )}
        </div>

        <div className="xl:col-span-5">
          <TraceInsights
            trace={trace}
            recommendedDns={recommendedDns ? t(recommendedDns) : undefined}
            running={running}
          />
        </div>
      </div>
    </div>
  )
}
