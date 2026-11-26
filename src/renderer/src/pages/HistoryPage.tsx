import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import {
  ArrowUpRight,
  Clock3,
  Download,
  Eraser,
  Gauge,
  History as HistoryIcon,
  Radar,
  Route,
  Search,
  Timer,
  Trash2
} from 'lucide-react'
import { toast } from 'sonner'
import type { HistoryKind, HistoryRecord } from '@shared/types'
import { cn, formatMs, formatTimestamp, timeAgo } from '../lib/utils'
import { useAppStore } from '../store/useAppStore'
import { useI18n, type Translator } from '../i18n'
import { PageHeader, SectionHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Segmented } from '../components/ui/Segmented'
import { EmptyState } from '../components/ui/EmptyState'
import { QualityBadge } from '../components/ui/MetricCard'
import { Input } from '../components/ui/Input'

type ChartTab = 'throughput' | 'latency' | 'routes'
type Filter = 'all' | HistoryKind

const KIND_META: Record<
  HistoryKind,
  { label: string; icon: typeof Radar; color: string; classes: string }
> = {
  dns: { label: 'DNS benchmark', icon: Radar, color: '#c6f432', classes: 'text-accent bg-accent/10 border-accent/15' },
  trace: { label: 'Route trace', icon: Route, color: '#5eead4', classes: 'text-mint bg-mint/10 border-mint/15' },
  speed: { label: 'Speed test', icon: Gauge, color: '#a78bfa', classes: 'text-violet bg-violet/10 border-violet/15' }
}

function recordMetrics(
  record: HistoryRecord,
  t: Translator
): Array<{ label: string; value: string }> {
  if (record.kind === 'dns') {
    return [
      { label: t('Best DNS'), value: record.bestDns ? t(record.bestDns) : '-' },
      { label: t('Ping'), value: record.avgPing != null ? `${formatMs(record.avgPing)} ms` : '—' },
      { label: t('Lookup'), value: record.resolveMs != null ? `${formatMs(record.resolveMs)} ms` : '—' },
      { label: t('Loss'), value: record.loss != null ? `${formatMs(record.loss)}%` : '—' }
    ]
  }
  if (record.kind === 'trace') {
    return [
      { label: t('Hops'), value: String(record.hops ?? '—') },
      { label: t('Timeouts'), value: String(record.timeouts ?? '—') },
      { label: t('Avg latency'), value: record.avgPing != null ? `${formatMs(record.avgPing)} ms` : '—' }
    ]
  }
  return [
    { label: t('Download'), value: record.downloadMbps != null ? `${Math.round(record.downloadMbps)} Mbps` : '—' },
    { label: t('Upload'), value: record.uploadMbps != null ? `${Math.round(record.uploadMbps)} Mbps` : '—' },
    { label: t('Ping'), value: record.avgPing != null ? `${formatMs(record.avgPing)} ms` : '—' }
  ]
}

export function HistoryPage(): JSX.Element {
  const history = useAppStore((state) => state.history)
  const deleteHistory = useAppStore((state) => state.deleteHistory)
  const clearHistory = useAppStore((state) => state.clearHistory)
  const setPage = useAppStore((state) => state.setPage)
  const setTarget = useAppStore((state) => state.setTarget)
  const { t, locale } = useI18n()
  const [tab, setTab] = useState<ChartTab>('throughput')
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [clearOpen, setClearOpen] = useState(false)

  const counts = useMemo(
    () => ({
      all: history.length,
      dns: history.filter((record) => record.kind === 'dns').length,
      trace: history.filter((record) => record.kind === 'trace').length,
      speed: history.filter((record) => record.kind === 'speed').length
    }),
    [history]
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return history.filter((record) => {
      if (filter !== 'all' && record.kind !== filter) return false
      if (!needle) return true
      return `${record.target} ${record.targetAddress ?? ''} ${record.bestDns ?? ''}`
        .toLowerCase()
        .includes(needle)
    })
  }, [history, filter, query])

  const bestPing = history.reduce<number | null>((best, record) => {
    if (record.kind === 'speed' || record.avgPing == null) return best
    return best === null || record.avgPing < best ? record.avgPing : best
  }, null)
  const bestDownload = history.reduce<number | null>((best, record) => {
    if (record.downloadMbps == null) return best
    return best === null || record.downloadMbps > best ? record.downloadMbps : best
  }, null)

  const chronological = [...history].sort((a, b) => a.timestamp - b.timestamp)
  const axisLabel = (timestamp: number): string => {
    const date = new Date(timestamp)
    const today = new Date()
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
    }
    return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' })
  }
  const throughputData = chronological
    .filter((record) => record.kind === 'speed')
    .slice(-14)
    .map((record) => ({
      label: axisLabel(record.timestamp),
      time: record.timestamp,
      download: record.downloadMbps,
      upload: record.uploadMbps,
      target: record.target
    }))
  const latencyData = chronological
    .filter((record) => record.kind !== 'speed' && record.avgPing != null)
    .slice(-14)
    .map((record) => ({
      label: axisLabel(record.timestamp),
      time: record.timestamp,
      latency: record.avgPing,
      jitter: record.jitter,
      target: record.target
    }))
  const routeData = chronological
    .filter((record) => record.kind === 'trace')
    .slice(-14)
    .map((record) => ({
      label: axisLabel(record.timestamp),
      time: record.timestamp,
      hops: record.hops,
      timeouts: record.timeouts,
      target: record.target
    }))

  const chartData:
    | Array<{ label: string; time: number; download?: number; upload?: number; latency?: number; jitter?: number; hops?: number; timeouts?: number; target?: string }>
    | never[] =
    tab === 'throughput' ? throughputData : tab === 'latency' ? latencyData : routeData
  const hasChartData = chartData.length > 1
  const legend =
    tab === 'throughput'
      ? [
          { label: t('Download'), color: '#c6f432' },
          { label: t('Upload'), color: '#5eead4' }
        ]
      : tab === 'latency'
        ? [
            { label: t('Latency'), color: '#fbbf24' },
            { label: t('Jitter'), color: '#5eead4' }
          ]
        : [
            { label: t('Hops'), color: '#a78bfa' },
            { label: t('Filtered probes'), color: '#ff6464' }
          ]
  const primaryColor = legend[0].color
  const secondaryColor = legend[1].color
  const tabLabel =
    tab === 'throughput' ? t('Throughput') : tab === 'latency' ? t('Latency') : t('Routes')

  const exportHistory = (): void => {
    if (history.length === 0) return
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `pulseroute-history-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    toast.success(t('History exported'), {
      description: t('{count} records saved as JSON.', { count: history.length })
    })
  }

  const openRecord = (record: HistoryRecord): void => {
    if (record.kind !== 'speed') setTarget(record.target)
    setPage(record.kind === 'dns' ? 'dns' : record.kind === 'trace' ? 'trace' : 'speed')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('Archive')}
        title={t('Session history')}
        description={t('Every benchmark, trace, and speed test is stored locally. Track regressions, compare resolvers, and export the raw log.')}
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Download className="size-3.5" />}
              onClick={exportHistory}
              disabled={history.length === 0}
            >
              {t('Export JSON')}
            </Button>
            <Button
              variant="danger"
              size="md"
              leftIcon={<Eraser className="size-3.5" />}
              onClick={() => setClearOpen(true)}
              disabled={history.length === 0}
            >
              {t('Clear')}
            </Button>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: t('Sessions logged'),
            value: String(counts.all),
            hint: t('{dns} DNS · {routes} routes · {speed} speed', {
              dns: counts.dns,
              routes: counts.trace,
              speed: counts.speed
            }),
            icon: <HistoryIcon className="size-3.5" />,
            tone: 'text-accent',
            bg: 'bg-accent/[0.08] border-accent/15'
          },
          {
            label: t('Best target ping'),
            value: bestPing != null ? `${formatMs(bestPing)}` : '—',
            unit: 'ms',
            hint: t('Across DNS and route sessions'),
            icon: <Timer className="size-3.5" />,
            tone: 'text-mint',
            bg: 'bg-mint/[0.08] border-mint/15'
          },
          {
            label: t('Peak download'),
            value: bestDownload != null ? `${Math.round(bestDownload)}` : '—',
            unit: 'Mbps',
            hint: t('Fastest recorded throughput'),
            icon: <Download className="size-3.5" />,
            tone: 'text-violet',
            bg: 'bg-violet/[0.08] border-violet/15'
          },
          {
            label: t('Last activity'),
            value: history[0] ? timeAgo(history[0].timestamp) : '—',
            hint: history[0] ? history[0].target : t('Nothing recorded yet'),
            icon: <Clock3 className="size-3.5" />,
            tone: 'text-cyan',
            bg: 'bg-cyan/[0.08] border-cyan/15'
          }
        ].map((stat) => (
          <div key={stat.label} className="panel p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted">{stat.label}</span>
              <span className={cn('grid size-7 place-items-center rounded-lg border', stat.bg, stat.tone)}>
                {stat.icon}
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="num text-[24px] font-medium leading-none text-white">{stat.value}</span>
              {stat.unit && <span className="text-[9px] text-dim">{stat.unit}</span>}
            </div>
            <div className="mt-1.5 truncate text-[9px] text-dim">{stat.hint}</div>
          </div>
        ))}
      </section>

      <div className="panel p-5">
        <SectionHeader
          title={t('Trends')}
          description={t('Compare recent sessions at a glance.')}
          icon={<HistoryIcon className="size-4" />}
          action={
            <Segmented
              value={tab}
              onChange={(value) => setTab(value as ChartTab)}
              options={[
                { value: 'throughput', label: t('Throughput') },
                { value: 'latency', label: t('Latency') },
                { value: 'routes', label: t('Routes') }
              ]}
            />
          }
        />

        <div className="mt-4 h-[250px]">
          {hasChartData ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="history-primary" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={primaryColor} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={primaryColor} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="history-secondary" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={secondaryColor} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={secondaryColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 5" vertical={false} />
                <XAxis
                  dataKey="time"
                  type="number"
                  scale="time"
                  domain={['dataMin', 'dataMax']}
                  tickFormatter={(value: number) => axisLabel(Number(value))}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9 }}
                  minTickGap={44}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9 }} width={44} />
                <Tooltip
                  contentStyle={{
                    background: '#11151d',
                    border: '1px solid rgba(255,255,255,0.09)',
                    borderRadius: 12,
                    fontSize: 11,
                    color: '#f4f6f8'
                  }}
                  itemStyle={{ color: '#f4f6f8' }}
                  labelStyle={{ color: 'rgba(139,147,167,0.9)', fontSize: 9 }}
                  labelFormatter={(_, payload) => {
                    const time = payload?.[0]?.payload?.time
                    return time ? formatTimestamp(time) : ''
                  }}
                />
                {tab === 'throughput' && (
                  <>
                    <Area type="monotone" dataKey="download" name={t('Download')} stroke={primaryColor} strokeWidth={2} fill="url(#history-primary)" dot={false} />
                    <Area type="monotone" dataKey="upload" name={t('Upload')} stroke={secondaryColor} strokeWidth={2} fill="url(#history-secondary)" dot={false} />
                  </>
                )}
                {tab === 'latency' && (
                  <>
                    <Area type="monotone" dataKey="latency" name={t('Latency')} stroke={primaryColor} strokeWidth={2} fill="url(#history-primary)" dot={false} />
                    <Area type="monotone" dataKey="jitter" name={t('Jitter')} stroke={secondaryColor} strokeWidth={1.5} fill="url(#history-secondary)" dot={false} />
                  </>
                )}
                {tab === 'routes' && (
                  <>
                    <Area type="monotone" dataKey="hops" name={t('Hops')} stroke={primaryColor} strokeWidth={2} fill="url(#history-primary)" dot={false} />
                    <Area type="monotone" dataKey="timeouts" name={t('Filtered probes')} stroke={secondaryColor} strokeWidth={1.5} fill="url(#history-secondary)" dot={false} />
                  </>
                )}
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.07] bg-white/[0.015]">
              <HistoryIcon className="mb-3 size-6 text-dim" />
              <p className="text-[11.5px] text-white/55">
                {t('Not enough {tab} sessions yet', { tab: tabLabel })}
              </p>
              <p className="mt-1 text-[10px] text-dim">
                {t('Two data points are needed to draw a trend.')}
              </p>
            </div>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-white/[0.05] pt-3 text-[9px] text-dim">
          <span>{t('{count} data points · local persistence', { count: chartData.length })}</span>
          <span className="flex items-center gap-3">
            {legend.map((entry) => (
              <span key={entry.label} className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.label}
              </span>
            ))}
          </span>
        </div>
      </div>

      <div className="panel p-5">
        <SectionHeader
          title={t('All sessions')}
          description={t('{shown} of {total} records', {
            shown: filtered.length,
            total: history.length
          })}
          icon={<HistoryIcon className="size-4" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Filter targets…')}
                icon={<Search className="size-3.5" />}
                shellClassName="h-8 w-[190px] rounded-lg bg-white/[0.025]"
              />
              <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-white/[0.03] p-0.5">
                {(
                  [
                    { value: 'all', label: t('All') },
                    { value: 'dns', label: t('DNS') },
                    { value: 'trace', label: t('Routes') },
                    { value: 'speed', label: t('Speed') }
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFilter(option.value)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-[10px] transition-colors',
                      filter === option.value
                        ? 'bg-white/[0.09] text-white'
                        : 'text-muted hover:text-white'
                    )}
                  >
                    {option.label}
                    {option.value !== 'all' && (
                      <span className="ml-1 text-[8px] text-dim">{counts[option.value]}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          }
        />

        <div className="mt-4">
          {history.length === 0 ? (
            <EmptyState
              icon={<HistoryIcon className="size-5" />}
              title={t('Your archive is empty')}
              description={t('Run a DNS benchmark, trace a route, or test your speed. Sessions will appear here automatically.')}
              action={
                <Button variant="secondary" size="sm" onClick={() => setPage('dashboard')}>
                  {t('Go to command center')}
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] px-4 py-10 text-center text-[11px] text-dim">
              {t('No sessions match this filter.')}
            </div>
          ) : (
            <div className="space-y-1.5">
              {filtered.map((record) => {
                const meta = KIND_META[record.kind]
                const Icon = meta.icon
                return (
                  <div
                    key={record.id}
                    className="group flex flex-col gap-3 rounded-[13px] border border-transparent px-3 py-3 transition-colors hover:border-white/[0.06] hover:bg-white/[0.025] md:flex-row md:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className={cn('grid size-9 shrink-0 place-items-center rounded-[10px] border', meta.classes)}>
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[12px] font-medium text-white/85">{record.target}</span>
                          {record.quality && <QualityBadge quality={record.quality} />}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-dim">
                          <span className={meta.classes.split(' ')[0]}>{t(meta.label)}</span>
                          {record.targetAddress && (
                            <>
                              <span className="size-0.5 rounded-full bg-white/15" />
                              <span className="font-mono">{record.targetAddress}</span>
                            </>
                          )}
                          <span className="size-0.5 rounded-full bg-white/15" />
                          <span>{timeAgo(record.timestamp)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pl-12 md:justify-end md:pl-0">
                      {recordMetrics(record, t).map((metric) => (
                        <div
                          key={metric.label}
                          className="flex items-baseline gap-1 rounded-md border border-white/[0.05] bg-white/[0.02] px-2 py-1"
                        >
                          <span className="text-[7.5px] uppercase tracking-[0.1em] text-dim">{metric.label}</span>
                          <span className="num text-[9px] text-white/65">{metric.value}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex shrink-0 items-center gap-1 pl-12 md:pl-0">
                      <span className="mr-1 hidden text-[9px] text-dim xl:block">{formatTimestamp(record.timestamp)}</span>
                      <button
                        type="button"
                        onClick={() => openRecord(record)}
                        aria-label={t('Open {kind} session for {target}', {
                          kind: t(meta.label),
                          target: record.target
                        })}
                        className="grid size-7 place-items-center rounded-lg text-dim transition-colors hover:bg-white/[0.06] hover:text-accent"
                      >
                        <ArrowUpRight className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteHistory(record.id)
                          toast.success(t('Session removed'))
                        }}
                        aria-label={t('Delete session')}
                        className="grid size-7 place-items-center rounded-lg text-dim transition-colors hover:bg-danger/[0.08] hover:text-danger"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title={t('Clear all history?')}
        description={t('This permanently deletes every locally stored benchmark, trace, and speed test. It cannot be undone.')}
        icon={<Trash2 className="size-4" />}
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setClearOpen(false)}>
              {t('Keep history')}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                clearHistory()
                setClearOpen(false)
                toast.success(t('History cleared'))
              }}
            >
              {t('Clear everything')}
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-2 rounded-xl border border-danger/15 bg-danger/[0.045] px-3 py-2.5 text-[10.5px] text-danger/90">
          <Trash2 className="size-3.5 shrink-0" />
          {t(
            history.length === 1
              ? '{count} record will be removed from this device.'
              : '{count} records will be removed from this device.',
            { count: history.length }
          )}
        </div>
      </Modal>
    </div>
  )
}
