import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Clock3,
  Gauge as GaugeIcon,
  History,
  MapPin,
  Play,
  Server,
  ShieldCheck,
  Timer,
  Wifi,
  Zap
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import type { SpeedSample } from '@shared/types'
import { cn, formatBytes, formatMs, formatTimestamp, timeAgo } from '../lib/utils'
import { runSpeedTest } from '../lib/actions'
import { useAppStore } from '../store/useAppStore'
import { useI18n } from '../i18n'
import { PageHeader, SectionHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Segmented } from '../components/ui/Segmented'
import { Gauge } from '../components/ui/Gauge'
import { ResolverGlyph } from '../components/brand/Glyphs'
import { QualityBadge } from '../components/ui/MetricCard'
import { Badge } from '../components/ui/Badge'

const PRESET_DETAILS = {
  quick: { label: 'Quick', size: '10 MB down · 6 MB up', time: '~5 seconds' },
  standard: { label: 'Standard', size: '30 MB down · 12 MB up', time: '~8 seconds' },
  thorough: { label: 'Thorough', size: '60 MB down · 24 MB up', time: '~12 seconds' }
} as const

interface ChartPoint {
  t: number
  download?: number
  upload?: number
}

export function SpeedPage(): JSX.Element {
  const speed = useAppStore((state) => state.speed)
  const running = useAppStore((state) => state.running.speed)
  const progress = useAppStore((state) => state.speedProgress)
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const setPage = useAppStore((state) => state.setPage)
  const history = useAppStore((state) => state.history)
  const { t } = useI18n()
  const [liveDown, setLiveDown] = useState<SpeedSample[]>([])
  const [liveUp, setLiveUp] = useState<SpeedSample[]>([])

  useEffect(() => {
    if (!running) return
    setLiveDown([])
    setLiveUp([])
  }, [running])

  useEffect(() => {
    if (!running || !progress?.sample) return
    const sample = progress.sample
    if (progress.phase === 'download') {
      setLiveDown((previous) =>
        previous.some((entry) => entry.t === sample.t) ? previous : [...previous, sample].slice(-120)
      )
    } else if (progress.phase === 'upload') {
      setLiveUp((previous) =>
        previous.some((entry) => entry.t === sample.t) ? previous : [...previous, sample].slice(-120)
      )
    }
  }, [progress, running])

  const liveDownload = running ? progress?.downloadMbps ?? 0 : 0
  const liveUpload = running ? progress?.uploadMbps ?? 0 : 0
  const downValue = running ? liveDownload : speed?.downloadMbps ?? 0
  const upValue = running ? liveUpload : speed?.uploadMbps ?? 0
  const peak = Math.max(downValue, upValue, speed?.downloadMbps ?? 0, speed?.uploadMbps ?? 0)
  const gaugeMax = peak > 2400 ? 10000 : peak > 900 ? 2500 : 1000

  const downSamples = running ? liveDown : speed?.downloadSamples ?? []
  const upSamples = running ? liveUp : speed?.uploadSamples ?? []

  const chartData = useMemo<ChartPoint[]>(() => {
    const points = new Map<number, ChartPoint>()
    downSamples.forEach((sample) => {
      const existing: ChartPoint = points.get(sample.t) ?? { t: sample.t }
      existing.download = sample.mbps
      points.set(sample.t, existing)
    })
    const offset = (downSamples.at(-1)?.t ?? 0) + 450
    upSamples.forEach((sample) => {
      const shifted = sample.t + offset
      const existing: ChartPoint = points.get(shifted) ?? { t: shifted }
      existing.upload = sample.mbps
      points.set(shifted, existing)
    })
    return [...points.values()].sort((a, b) => a.t - b.t)
  }, [downSamples, upSamples])

  const speedHistory = history.filter((record) => record.kind === 'speed').slice(0, 5)
  const ping = running ? progress?.ping ?? null : speed?.ping ?? null
  const jitter = running ? progress?.jitter ?? null : speed?.jitter ?? null
  const loss = speed?.loss ?? null
  const preset = PRESET_DETAILS[settings.speedPreset]
  const recommendation =
    speed && speed.ping <= 25 && speed.jitter <= 4 && speed.loss < 1
      ? t('Excellent for competitive play. Keep this path and pin your fastest resolver.')
      : speed && speed.ping <= 60 && speed.jitter <= 10
        ? t('Stable for online games. Watch for jitter spikes during downloads or household streaming.')
        : speed
          ? t('Latency or loss is elevated. Try a wired connection, close background downloads, or use a closer server region.')
          : t('Run a test to generate connection guidance.')

  const metrics = [
    {
      label: t('Latency'),
      value: ping === null ? '—' : `${formatMs(ping)} ms`,
      sub: t('HTTP edge'),
      icon: <Timer className="size-3.5" />,
      tone: 'text-accent'
    },
    {
      label: t('Jitter'),
      value: jitter === null ? '—' : `${formatMs(jitter)} ms`,
      sub: t('Variation'),
      icon: <Activity className="size-3.5" />,
      tone: 'text-mint'
    },
    {
      label: t('Packet loss'),
      value: loss === null ? '—' : `${formatMs(loss)}%`,
      sub: t('Latency probes'),
      icon: <ShieldCheck className="size-3.5" />,
      tone: loss && loss > 1 ? 'text-warning' : 'text-violet'
    },
    {
      label: t('Quality'),
      value: speed ? <QualityBadge quality={speed.quality} /> : '—',
      sub: t('Connection grade'),
      icon: <Zap className="size-3.5" />,
      tone: 'text-accent'
    }
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('Throughput lab')}
        title={t('Speed test')}
        description={t('Measure the pipe your games share. Download, upload, edge latency, jitter, and loss from Cloudflare’s nearest PoP.')}
        actions={
          <>
            <div className="hidden items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-[10px] text-dim sm:flex">
              <Clock3 className="size-3" />
              {speed
                ? t('Tested {time}', { time: timeAgo(speed.startedAt) })
                : running
                  ? t('Test in progress')
                  : t('Ready to test')}
            </div>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<History className="size-3.5" />}
              onClick={() => setPage('history')}
            >
              {t('History')}
            </Button>
          </>
        }
      />

      <div className="panel relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-72 w-[720px] -translate-x-1/2 rounded-full bg-accent/[0.035] blur-[100px]"
        />
        <div className="relative flex flex-col gap-4 border-b border-white/[0.055] p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <ResolverGlyph icon="cloudflare" color="#F6821F" size="md" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-white">
                  {t('Cloudflare Edge')}
                </h2>
                {speed?.server.colo && <Badge tone="neutral">{speed.server.colo}</Badge>}
                {running && <Badge tone="accent" dot>{t('Testing')}</Badge>}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-dim">
                <span className="flex items-center gap-1">
                  <MapPin className="size-3" />
                  {speed
                    ? `${speed.server.city}${speed.server.country ? `, ${speed.server.country}` : ''}`
                    : t('Nearest global PoP')}
                </span>
                {speed?.server.asn && (
                  <>
                    <span className="size-0.5 rounded-full bg-white/20" />
                    <span>AS{speed.server.asn}</span>
                  </>
                )}
                {speed?.server.ip && speed.server.ip !== '—' && (
                  <>
                    <span className="size-0.5 rounded-full bg-white/20" />
                    <span className="font-mono">{speed.server.ip}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-col items-end gap-1">
              <Segmented
                value={settings.speedPreset}
                onChange={(value) => updateSettings({ speedPreset: value as keyof typeof PRESET_DETAILS })}
                options={[
                  { value: 'quick', label: t('Quick') },
                  { value: 'standard', label: t('Standard') },
                  { value: 'thorough', label: t('Thorough') }
                ]}
                size="md"
              />
              <span className="text-[9px] text-dim">
                {t(preset.size)} · {t(preset.time)}
              </span>
            </div>
            <Button
              variant="primary"
              size="lg"
              loading={running}
              leftIcon={!running ? <Play className="size-3.5 fill-current" /> : undefined}
              onClick={() => void runSpeedTest()}
              className="min-w-[160px]"
            >
              {running ? t('Testing…') : speed ? t('Test again') : t('Start test')}
            </Button>
          </div>
        </div>

        <div className="relative grid gap-4 px-4 pb-2 pt-3 md:grid-cols-[1fr_1fr] md:px-8">
          <Gauge
            value={downValue}
            max={gaugeMax}
            label={t('Download')}
            color="#c6f432"
            secondaryColor="#5eead4"
            active={running}
            sublabel={
              <span className="flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-white/[0.025] px-2 py-0.5 text-[9px] text-dim">
                <ArrowDown className="size-2.5 text-accent" />
                {running
                  ? t('Download phase')
                  : speed
                    ? t('{size} transferred', { size: formatBytes(speed.bytesDown) })
                    : t('downstream')}
              </span>
            }
            className="mx-auto"
          />
          <div className="pointer-events-none absolute inset-y-8 left-1/2 hidden w-px bg-gradient-to-b from-transparent via-white/[0.07] to-transparent md:block" />
          <Gauge
            value={upValue}
            max={gaugeMax}
            label={t('Upload')}
            color="#5eead4"
            secondaryColor="#22d3ee"
            active={running}
            sublabel={
              <span className="flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-white/[0.025] px-2 py-0.5 text-[9px] text-dim">
                <ArrowUp className="size-2.5 text-mint" />
                {running
                  ? t('Upload phase')
                  : speed
                    ? t('{size} transferred', { size: formatBytes(speed.bytesUp) })
                    : t('upstream')}
              </span>
            }
            className="mx-auto"
          />
        </div>

        <div className="relative px-5 pb-4">
          {running && (
            <div className="mb-4">
              <div className="mb-1.5 flex items-center justify-between text-[9px] uppercase tracking-[0.13em] text-dim">
                <span>{t(progress?.message ?? 'Preparing the speed test…')}</span>
                <span className="num">{Math.round(progress?.percent ?? 0)}%</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent via-mint to-cyan transition-[width] duration-300"
                  style={{ width: `${Math.max(3, progress?.percent ?? 0)}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 divide-white/[0.055] overflow-hidden rounded-xl border border-white/[0.055] bg-white/[0.018] sm:grid-cols-4 sm:divide-x">
            {metrics.map((metric) => (
              <div key={metric.label} className="flex items-center gap-3 p-3.5">
                <div className={cn('grid size-8 shrink-0 place-items-center rounded-lg border border-white/[0.06] bg-white/[0.025]', metric.tone)}>
                  {metric.icon}
                </div>
                <div>
                  <div className="text-[8.5px] uppercase tracking-[0.13em] text-dim">{metric.label}</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="num text-[13px] text-white/85">{metric.value}</span>
                  </div>
                  <div className="mt-0.5 text-[8px] text-dim">{metric.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] px-5 py-2.5 text-[9px] text-dim">
          <span className="flex items-center gap-1.5">
            <Wifi className="size-3" />
            {t('Test traffic goes to speed.cloudflare.com — no account, no tracking.')}
          </span>
          <span>
            {speed
              ? t('{time}s test · {preset} preset', {
                  time: (speed.durationMs / 1000).toFixed(1),
                  preset: t(preset.label).toLowerCase()
                })
              : t('{preset} preset', { preset: t(preset.label).toLowerCase() })}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="panel p-5 xl:col-span-8">
          <SectionHeader
            title={t('Throughput timeline')}
            description={
              running
                ? t(progress?.message ?? 'Live samples from the active phase.')
                : speed
                  ? t('Download and upload phases · {time}', {
                      time: formatTimestamp(speed.startedAt)
                    })
                  : t('A live trace of every sample from the test.')
            }
            icon={<GaugeIcon className="size-4" />}
            action={
              speed && !running ? (
                <div className="flex items-center gap-3 text-[9px] text-dim">
                  <span className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-accent" /> {t('download')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-mint" /> {t('upload')}
                  </span>
                </div>
              ) : running ? (
                <Badge tone="accent" dot>
                  {t('Streaming')}
                </Badge>
              ) : null
            }
          />

          <div className="mt-4 h-[248px] w-full">
            {chartData.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="speed-down" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#c6f432" stopOpacity={0.34} />
                      <stop offset="100%" stopColor="#c6f432" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="speed-up" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5eead4" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#5eead4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 5" vertical={false} />
                  <XAxis
                    dataKey="t"
                    tickFormatter={(value: number) => `${(value / 1000).toFixed(1)}s`}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9 }}
                    minTickGap={36}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9 }}
                    tickFormatter={(value: number) => `${value}`}
                    width={44}
                  />
                  <Tooltip
                    cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeDasharray: '3 4' }}
                    contentStyle={{
                      background: '#11151d',
                      border: '1px solid rgba(255,255,255,0.09)',
                      borderRadius: 12,
                      fontSize: 11,
                      color: '#f4f6f8',
                      boxShadow: '0 20px 50px -20px rgba(0,0,0,0.9)'
                    }}
                    itemStyle={{ color: '#f4f6f8' }}
                    labelStyle={{ color: 'rgba(139,147,167,0.9)', fontSize: 9 }}
                    labelFormatter={(value) => `${(Number(value) / 1000).toFixed(1)}s`}
                    formatter={(value) => [`${Math.round(Number(value))} Mbps`, '']}
                  />
                  <Area
                    type="monotone"
                    dataKey="download"
                    stroke="#c6f432"
                    strokeWidth={2}
                    fill="url(#speed-down)"
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="upload"
                    stroke="#5eead4"
                    strokeWidth={2}
                    fill="url(#speed-up)"
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.07] bg-white/[0.015]">
                <GaugeIcon className="mb-3 size-6 text-dim" />
                <p className="text-[11.5px] font-medium text-white/60">
                  {running ? t('Collecting the first samples…') : t('No throughput samples yet')}
                </p>
                <p className="mt-1 text-[10px] text-dim">
                  {running
                    ? t(progress?.message ?? 'Measuring…')
                    : t('Start a test to plot download and upload curves.')}
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-3 text-[9px] text-dim">
            <span>
              {t('{count} samples · {state}', {
                count: chartData.length,
                state: running ? t('live') : speed ? t('complete') : t('idle')
              })}
            </span>
            <span>{t('Mbps over test time')}</span>
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:col-span-4">
          <div className="panel p-5">
            <SectionHeader
              title={t('Connection detail')}
              description={t('Server and transfer metadata.')}
              icon={<Server className="size-4" />}
            />
            <div className="mt-4 space-y-2.5">
              {[
                {
                  label: t('Server'),
                  value: speed ? `${speed.server.city} · ${speed.server.colo}` : t('Cloudflare edge'),
                  mono: false
                },
                {
                  label: t('Client IP'),
                  value: speed?.server.ip ?? '—',
                  mono: true
                },
                {
                  label: t('Network'),
                  value: speed?.server.organization ?? (speed?.server.asn ? `AS${speed.server.asn}` : '—'),
                  mono: false
                },
                {
                  label: t('Transferred'),
                  value: speed
                    ? t('{down} down · {up} up', {
                        down: formatBytes(speed.bytesDown),
                        up: formatBytes(speed.bytesUp)
                      })
                    : '—',
                  mono: false
                },
                {
                  label: t('Test duration'),
                  value: speed ? `${(speed.durationMs / 1000).toFixed(2)} s` : '—',
                  mono: false
                },
                {
                  label: t('Preset'),
                  value: `${t(preset.label)} · ${t(preset.size)}`,
                  mono: false
                }
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 border-b border-white/[0.04] pb-2 last:border-0 last:pb-0">
                  <span className="text-[9.5px] uppercase tracking-[0.1em] text-dim">{row.label}</span>
                  <span
                    className={cn(
                      'max-w-[64%] truncate text-right text-[10px] text-white/65',
                      row.mono && 'font-mono text-[9.5px]'
                    )}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel flex flex-1 flex-col p-5">
            <SectionHeader
              title={t('What this means')}
              description={t('Guidance from the latest test.')}
              icon={<Zap className="size-4" />}
              action={speed ? <QualityBadge quality={speed.quality} /> : undefined}
            />
            <p className="mt-4 text-[11px] leading-relaxed text-muted">{recommendation}</p>

            <div className="mt-4 space-y-2.5">
              {[
                {
                  label: t('Low latency'),
                  value: speed && speed.ping <= 30 ? t('pass') : speed ? t('watch') : '—',
                  tone: speed && speed.ping <= 30 ? 'text-accent' : 'text-warning'
                },
                {
                  label: t('Stable jitter'),
                  value: speed && speed.jitter <= 5 ? t('pass') : speed ? t('watch') : '—',
                  tone: speed && speed.jitter <= 5 ? 'text-accent' : 'text-warning'
                },
                {
                  label: t('Zero packet loss'),
                  value: speed && speed.loss < 1 ? t('pass') : speed ? t('watch') : '—',
                  tone: speed && speed.loss < 1 ? 'text-accent' : 'text-warning'
                }
              ].map((check) => (
                <div key={check.label} className="flex items-center justify-between rounded-lg border border-white/[0.05] bg-white/[0.018] px-3 py-2">
                  <span className="text-[10px] text-muted">{check.label}</span>
                  <span className={cn('text-[9px] font-medium uppercase tracking-[0.12em]', check.tone)}>
                    {check.value}
                  </span>
                </div>
              ))}
            </div>

            {speedHistory.length > 0 && (
              <div className="mt-auto pt-4">
                <div className="mb-2 flex items-center justify-between text-[8.5px] uppercase tracking-[0.13em] text-dim">
                  <span>{t('Recent downloads')}</span>
                  <button
                    type="button"
                    onClick={() => setPage('history')}
                    className="text-muted transition-colors hover:text-accent"
                  >
                    {t('all history')}
                  </button>
                </div>
                <div className="flex h-10 items-end gap-1.5">
                  {[...speedHistory].reverse().map((record) => {
                    const max = Math.max(...speedHistory.map((entry) => entry.downloadMbps ?? 1), 1)
                    return (
                      <div key={record.id} className="flex-1" title={`${Math.round(record.downloadMbps ?? 0)} Mbps`}>
                        <div
                          className="w-full rounded-t-[2px] bg-gradient-to-t from-accent/15 to-accent/70"
                          style={{ height: `${Math.max(4, ((record.downloadMbps ?? 0) / max) * 38)}px` }}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.05] bg-white/[0.015] px-4 py-3 text-[9.5px] text-dim">
        <span className="flex items-center gap-2">
          <ShieldCheck className="size-3.5 text-mint/70" />
          {t('Speed tests consume data: {size} per run. Results stay on this device.', {
            size: t(preset.size).toLowerCase()
          })}
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin className="size-3" />
          {speed
            ? `${speed.server.city} (${speed.server.colo})`
            : t('Cloudflare edge location chosen automatically')}
        </span>
      </div>
    </div>
  )
}
