import { ArrowUpRight, Radar } from 'lucide-react'
import { cn, formatMs, scoreTone } from '../../lib/utils'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { ResolverGlyph } from '../brand/Glyphs'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { EmptyState, RowSkeleton } from '../ui/EmptyState'
import { SectionHeader } from '../ui/PageHeader'

export function ResolverLeaderboard({ className }: { className?: string }): JSX.Element {
  const scan = useAppStore((state) => state.scan)
  const running = useAppStore((state) => state.running.scan)
  const setPage = useAppStore((state) => state.setPage)
  const { t } = useI18n()
  const results = (scan?.dns?.results ?? []).filter((result) => result.resolverId !== 'system')
  const top = results.slice(0, 6)
  const recommendedId = scan?.dns?.recommendedId

  return (
    <div className={cn('panel flex flex-col p-5', className)}>
      <SectionHeader
        title={t('Fastest resolvers')}
        description={
          scan?.dns
            ? t('{count} resolvers ranked for {target}', {
                count: results.length,
                target: scan.dns.target.hostname
              })
            : t('Latency, lookup speed, and stability — scored together.')
        }
        icon={<Radar className="size-4" />}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPage('dns')}
            rightIcon={<ArrowUpRight className="size-3.5" />}
          >
            {t('Full benchmark')}
          </Button>
        }
      />

      <div className="mt-4 flex-1 space-y-1.5">
        {running && top.length === 0 && <RowSkeleton count={6} />}
        {!running && top.length === 0 && (
          <EmptyState
            className="py-8"
            icon={<Radar className="size-5" />}
            title={t('No resolvers benchmarked')}
            description={t('Scan a target to compare Cloudflare, Google, Quad9, and more.')}
            action={
              <Button size="sm" variant="secondary" onClick={() => setPage('dns')}>
                {t('Open DNS benchmark')}
              </Button>
            }
          />
        )}
        {top.map((result, index) => {
          const tone = scoreTone(result.score)
          const recommended = result.resolverId === recommendedId
          return (
            <div
              key={result.resolverId}
              className={cn(
                'group flex items-center gap-3 rounded-[13px] border px-3 py-2.5 transition-colors',
                recommended
                  ? 'border-accent/[0.14] bg-accent/[0.035]'
                  : 'border-transparent hover:border-white/[0.05] hover:bg-white/[0.025]'
              )}
            >
              <span className="w-4 shrink-0 text-center font-mono text-[10px] text-dim">
                {String(index + 1).padStart(2, '0')}
              </span>
              <ResolverGlyph icon={result.icon} color={result.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[12px] font-medium text-white/88">{t(result.name)}</span>
                  {recommended && <Badge tone="accent">{t('Fastest')}</Badge>}
                  {result.icmpBlocked && <Badge tone="warning">{t('ICMP blocked')}</Badge>}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9.5px] text-dim">
                  <span className="truncate">{result.primary}</span>
                  <span className="size-0.5 rounded-full bg-white/15" />
                  <span>
                    {result.resolveMs === null
                      ? t('no lookup')
                      : t('{value} ms lookup', { value: formatMs(result.resolveMs) })}
                  </span>
                </div>
              </div>

              <div className="hidden w-[140px] shrink-0 items-center justify-end gap-3 lg:flex">
                <div className="text-right">
                  <div className="text-[8px] uppercase tracking-[0.12em] text-dim">{t('Score')}</div>
                  <div className={cn('num mt-0.5 text-[12px]', tone.text)}>{result.score}</div>
                </div>
                <div className="h-[3px] w-[54px] overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(3, result.score)}%`,
                      backgroundColor: tone.hex,
                      boxShadow: `0 0 8px ${tone.hex}30`
                    }}
                  />
                </div>
              </div>

              <div className="w-[58px] shrink-0 border-l border-white/[0.05] pl-3 text-right">
                <div>
                  <span className={cn('num text-[15px] font-medium', result.avgPing === null ? 'text-dim' : 'text-white')}>
                    {formatMs(result.avgPing)}
                  </span>
                  <span className="ml-0.5 text-[9px] text-dim">ms</span>
                </div>
                <div className="mt-0.5 text-[8px] uppercase tracking-[0.1em] text-dim">{t('Ping')}</div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.05] pt-3 text-[9.5px] text-dim">
        <span>{t('Score = 50% latency · 30% lookup · 20% stability')}</span>
        <span className="hidden items-center gap-1 md:flex">
          <span className="size-1 rounded-full bg-accent" />
          {t('recommended')}
        </span>
      </div>
    </div>
  )
}
