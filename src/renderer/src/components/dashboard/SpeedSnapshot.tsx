import { Activity, ArrowDown, ArrowUp, ArrowUpRight, Gauge, MapPin, Timer } from 'lucide-react'
import { cn, formatMbps, mbpsValue, timeAgo } from '../../lib/utils'
import { runSpeedTest } from '../../lib/actions'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { Button } from '../ui/Button'
import { CountUp } from '../ui/CountUp'
import { QualityBadge } from '../ui/MetricCard'
import { SectionHeader } from '../ui/PageHeader'
import { Sparkline } from '../ui/Sparkline'

export function SpeedSnapshot({ className }: { className?: string }): JSX.Element {
  const speed = useAppStore((state) => state.speed)
  const running = useAppStore((state) => state.running.speed)
  const progress = useAppStore((state) => state.speedProgress)
  const setPage = useAppStore((state) => state.setPage)
  const { t } = useI18n()

  const liveDown = progress?.downloadMbps ?? 0
  const liveUp = progress?.uploadMbps ?? 0
  const percent = progress?.percent ?? 0

  return (
    <div className={cn('panel flex flex-col p-5', className)}>
      <SectionHeader
        title={t('Speed snapshot')}
        description={
          running
            ? t(progress?.message ?? 'Testing throughput…')
            : speed
              ? `${speed.server.city} · ${timeAgo(speed.startedAt)}`
              : t('Know your headroom before the match starts.')
        }
        icon={<Gauge className="size-4" />}
        action={
          <button
            type="button"
            onClick={() => setPage('speed')}
            aria-label={t('Open speed test')}
            className="grid size-7 place-items-center rounded-lg text-dim transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            <ArrowUpRight className="size-3.5" />
          </button>
        }
      />

      {running ? (
        <div className="flex flex-1 flex-col justify-center py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted">
                <ArrowDown className="size-3 text-accent" /> {t('Download')}
              </div>
              <div className="mt-1.5 num text-[26px] leading-none text-white">
                {mbpsValue(liveDown)}
                <span className="ml-1 text-[10px] text-dim">Mbps</span>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted">
                <ArrowUp className="size-3 text-mint" /> {t('Upload')}
              </div>
              <div className="mt-1.5 num text-[26px] leading-none text-white">
                {mbpsValue(liveUp)}
                <span className="ml-1 text-[10px] text-dim">Mbps</span>
              </div>
            </div>
          </div>
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-[9px] text-dim">
              <span className="uppercase tracking-[0.14em]">{t(progress?.phase ?? 'preparing')}</span>
              <span className="num">{Math.round(percent)}%</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-mint transition-[width] duration-300"
                style={{ width: `${Math.max(3, percent)}%` }}
              />
            </div>
          </div>
        </div>
      ) : speed ? (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="relative overflow-hidden rounded-xl border border-white/[0.055] bg-white/[0.018] p-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] text-muted">
                  <span className="grid size-5 place-items-center rounded-md bg-accent/10 text-accent">
                    <ArrowDown className="size-3" />
                  </span>
                  {t('Download')}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="num text-[27px] font-medium leading-none text-white">
                  <CountUp value={speed.downloadMbps} format={(value) => Math.round(value).toString()} />
                </span>
                <span className="text-[9px] text-dim">Mbps</span>
              </div>
              <Sparkline
                data={speed.downloadSamples.map((sample) => sample.mbps)}
                color="#c6f432"
                height={24}
                className="mt-2 opacity-70"
              />
            </div>
            <div className="relative overflow-hidden rounded-xl border border-white/[0.055] bg-white/[0.018] p-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] text-muted">
                  <span className="grid size-5 place-items-center rounded-md bg-mint/10 text-mint">
                    <ArrowUp className="size-3" />
                  </span>
                  {t('Upload')}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="num text-[27px] font-medium leading-none text-white">
                  <CountUp value={speed.uploadMbps} format={(value) => Math.round(value).toString()} />
                </span>
                <span className="text-[9px] text-dim">Mbps</span>
              </div>
              <Sparkline
                data={speed.uploadSamples.map((sample) => sample.mbps)}
                color="#5eead4"
                height={24}
                className="mt-2 opacity-70"
              />
            </div>
          </div>
          <div className="mt-auto flex items-center justify-between border-t border-white/[0.05] pt-3.5 text-[10px]">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-muted">
                <Timer className="size-3 text-dim" />
                <span className="num text-white/70">{speed.ping.toFixed(1)} ms</span> {t('latency')}
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <Activity className="size-3 text-dim" />
                <span className="num text-white/70">{speed.jitter.toFixed(1)} ms</span> {t('jitter')}
              </span>
            </div>
            <QualityBadge quality={speed.quality} />
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
          <div className="relative mb-3 flex items-end gap-1.5">
            {[18, 30, 24, 42, 35, 52].map((height, index) => (
              <span
                key={index}
                className="w-2 rounded-t-[2px] bg-gradient-to-t from-white/[0.04] to-white/[0.14]"
                style={{ height }}
              />
            ))}
            <span className="absolute inset-x-0 bottom-0 h-px bg-white/[0.08]" />
          </div>
          <p className="text-[12px] font-medium text-white/75">{t('Unlock your real throughput')}</p>
          <p className="mt-1 max-w-[250px] text-[10.5px] leading-relaxed text-dim">
            {t('A 12-second Cloudflare edge test reveals download, upload, and buffer headroom.')}
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-4"
            leftIcon={<Gauge className="size-3.5" />}
            onClick={() => {
              setPage('speed')
              void runSpeedTest()
            }}
          >
            {t('Run speed test')}
          </Button>
        </div>
      )}

      {speed && !running && (
        <div className="mt-3 flex items-center justify-between text-[9px] text-dim">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-2.5" />
            {speed.server.colo} · {speed.server.city}
          </span>
          <span>{t('{down} down', { down: formatMbps(speed.downloadMbps) })}</span>
        </div>
      )}
    </div>
  )
}
