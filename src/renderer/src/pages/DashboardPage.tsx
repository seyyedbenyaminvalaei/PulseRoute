import { Activity, Clock3, Radar, ShieldCheck, Waves } from 'lucide-react'
import { cn, formatMs, lossTone, timeAgo } from '../lib/utils'
import { useAppStore } from '../store/useAppStore'
import { TargetBar } from '../components/dashboard/TargetBar'
import { QuickTargets } from '../components/dashboard/QuickTargets'
import { ResolverLeaderboard } from '../components/dashboard/ResolverLeaderboard'
import { RouteSnapshot } from '../components/dashboard/RouteSnapshot'
import { SpeedSnapshot } from '../components/dashboard/SpeedSnapshot'
import { InsightBanner } from '../components/dashboard/InsightBanner'
import { PageHeader } from '../components/ui/PageHeader'
import { CountUp } from '../components/ui/CountUp'
import { MetricCard, QualityBadge } from '../components/ui/MetricCard'
import { useI18n } from '../i18n'

export function DashboardPage(): JSX.Element {
  const scan = useAppStore((state) => state.scan)
  const running = useAppStore((state) => state.running.scan)
  const { t } = useI18n()
  const ping = scan?.ping
  const dns = scan?.dns
  const recommended = dns?.results.find((result) => result.resolverId === dns.recommendedId)

  const loss = ping?.loss
  const lossColor = loss == null ? undefined : loss <= 0.5 ? 'text-mint' : loss <= 5 ? 'text-warning' : 'text-danger'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('Command center')}
        title={t('Your route, refined.')}
        description={t('Benchmark DNS resolvers, map every hop, and keep jitter out of your game. All measurements run from this machine.')}
        actions={
          <div className="hidden items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-[10px] text-dim sm:flex">
            {running ? (
              <span className="soft-pulse size-1.5 rounded-full bg-accent" />
            ) : (
              <Clock3 className="size-3" />
            )}
            {running
              ? t('Scanning target…')
              : scan
                ? t('Updated {time}', { time: timeAgo(scan.updatedAt) })
                : t('Awaiting first scan')}
          </div>
        }
      />

      <TargetBar />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          featured
          label={t('Average latency')}
          value={
            ping ? (
              <CountUp value={ping.avg ?? 0} format={(value) => formatMs(value)} />
            ) : (
              <span className="text-white/25">—</span>
            )
          }
          unit="ms"
          tone="#c6f432"
          icon={<Activity className="size-3.5" />}
          hint={
            ping ? (
              <span className="flex items-center gap-2">
                <QualityBadge quality={ping.quality} />
                <span className="num text-dim">
                  {formatMs(ping.min)}–{formatMs(ping.max)} ms
                </span>
              </span>
            ) : running ? (
              t('Measuring target…')
            ) : scan ? (
              t('ICMP filtered by target')
            ) : (
              t('Run a scan to measure')
            )
          }
          data={ping?.samples.map((sample) => sample.rtt)}
        />

        <MetricCard
          label={t('Jitter')}
          value={ping ? <CountUp value={ping.jitter} format={(value) => formatMs(value)} /> : <span className="text-white/25">—</span>}
          unit="ms"
          tone="#5eead4"
          icon={<Waves className="size-3.5" />}
          hint={
            ping ? (
              ping.jitter <= 3 ? t('Tournament-stable') : ping.jitter <= 10 ? t('Slight variation') : t('Spiky connection')
            ) : t('Awaiting packets')
          }
          data={ping?.samples.map((sample) => sample.rtt)}
        />

        <MetricCard
          label={t('Packet loss')}
          value={
            ping ? (
              <span className={lossColor}>
                <CountUp value={ping.loss} format={(value) => value.toFixed(value % 1 === 0 ? 0 : 1)} />
              </span>
            ) : (
              <span className="text-white/25">—</span>
            )
          }
          unit="%"
          tone={loss != null && loss > 5 ? '#ff6464' : '#a78bfa'}
          icon={<ShieldCheck className="size-3.5" />}
          hint={
            ping ? (
              <span className={cn('num', lossTone(ping.loss))}>
                {t('{received}/{sent} packets returned', {
                  received: ping.received,
                  sent: ping.sent
                })}
              </span>
            ) : t('No samples yet')
          }
        />

        <MetricCard
          label={t('Fastest resolver')}
          value={
            recommended ? (
              <CountUp value={recommended.avgPing ?? 0} format={(value) => formatMs(value)} />
            ) : (
              <span className="text-white/25">—</span>
            )
          }
          unit="ms"
          tone="#22d3ee"
          icon={<Radar className="size-3.5" />}
          hint={
            recommended ? (
              <span className="flex items-center gap-1.5 truncate text-dim">
                <span className="truncate text-cyan/80">{t(recommended.name)}</span>
                <span className="size-0.5 rounded-full bg-white/20" />
                <span className="num shrink-0">
                  {t('{value} ms lookup', { value: formatMs(recommended.resolveMs) })}
                </span>
              </span>
            ) : running ? (
              t('Ranking resolvers…')
            ) : (
              t('No benchmark data')
            )
          }
        />
      </section>

      <QuickTargets />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ResolverLeaderboard className="xl:col-span-7" />
        <div className="flex flex-col gap-4 xl:col-span-5">
          <RouteSnapshot />
          <SpeedSnapshot className="flex-1" />
        </div>
      </div>

      <InsightBanner />
    </div>
  )
}
