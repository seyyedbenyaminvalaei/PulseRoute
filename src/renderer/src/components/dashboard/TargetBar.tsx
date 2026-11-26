import { useEffect, useState } from 'react'
import { ArrowRight, Globe2, Radar, Sparkles } from 'lucide-react'
import { cn, formatMs, timeAgo } from '../../lib/utils'
import { runScan } from '../../lib/actions'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'

export function TargetBar(): JSX.Element {
  const target = useAppStore((state) => state.target)
  const scan = useAppStore((state) => state.scan)
  const running = useAppStore((state) => state.running.scan)
  const progress = useAppStore((state) => state.dnsProgress)
  const { t } = useI18n()
  const [draft, setDraft] = useState(target)

  useEffect(() => {
    setDraft(target)
  }, [target])

  const submit = (): void => {
    const value = draft.trim()
    if (!value || running) return
    void runScan(value)
  }

  const currentScan =
    scan &&
    (scan.target.input === target ||
      scan.target.hostname === target.replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
      ? scan
      : null
  const recommended = currentScan?.dns?.results.find(
    (result) => result.resolverId === currentScan.dns?.recommendedId
  )

  return (
    <div className="panel relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 -top-28 size-64 rounded-full bg-accent/[0.055] blur-[80px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/25 to-transparent"
      />

      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="relative flex flex-col gap-4 p-4 md:flex-row md:items-center md:p-5"
      >
        <div className="grid size-12 shrink-0 place-items-center rounded-[14px] border border-accent/15 bg-accent/[0.07] text-accent shadow-[inset_0_1px_0_rgba(198,244,50,0.08)]">
          <Globe2 className="size-5" strokeWidth={1.8} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="eyebrow">{t('Target endpoint')}</span>
            {currentScan && (
              <Badge tone="accent" dot>
                {currentScan.target.family === 6 ? 'IPv6' : 'IPv4'}
              </Badge>
            )}
          </div>
          <div className="relative mt-1">
            <input
              id="target-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              spellCheck={false}
              autoComplete="off"
              placeholder={t('Enter a hostname or IP address…')}
              aria-label={t('Target hostname or IP address')}
              className="h-9 w-full bg-transparent pr-8 font-display text-[20px] font-medium tracking-[-0.025em] text-white outline-none placeholder:text-white/20 md:text-[22px]"
            />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-dim">
            {currentScan ? (
              <>
                <span className="num text-white/55">{currentScan.target.address}</span>
                <span className="size-0.5 rounded-full bg-white/20" />
                <span>
                  {recommended
                    ? t('Fastest DNS · {name}', { name: t(recommended.name) })
                    : t('Scanning resolvers…')}
                </span>
                <span className="size-0.5 rounded-full bg-white/20" />
                <span>{timeAgo(currentScan.updatedAt)}</span>
              </>
            ) : (
              <span>
                {t('Resolves over your OS stack · ICMP + DNS across {count} resolvers', {
                  count: progress?.total ?? 8
                })}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="mr-1 hidden items-center gap-1.5 text-[10px] text-dim lg:flex">
            <Sparkles className="size-3 text-accent/70" />
            {t('Press')}
            <kbd className="rounded border border-white/[0.08] bg-white/[0.035] px-1.5 py-0.5 font-mono text-[9px] text-white/40">
              ↵
            </kbd>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={running}
            leftIcon={!running ? <Radar className="size-4" /> : undefined}
            className="min-w-[140px]"
          >
            {running ? t('Scanning…') : t('Scan route')}
          </Button>
        </div>
      </form>

      {running && (
        <div className="relative h-[2px] overflow-hidden bg-white/[0.04]">
          <div
            className={cn(
              'h-full bg-gradient-to-r from-accent via-mint to-accent transition-all duration-500',
              progress && progress.completed > 0 ? '' : 'animate-pulse'
            )}
            style={{
              width: `${
                progress && progress.total > 0
                  ? Math.max(6, (progress.completed / progress.total) * 100)
                  : 12
              }%`
            }}
          />
        </div>
      )}

      <div className="relative flex items-center justify-between border-t border-white/[0.05] px-5 py-2.5 text-[10px] text-dim">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'size-1.5 rounded-full',
              running ? 'bg-accent soft-pulse' : currentScan ? 'bg-mint' : 'bg-white/20'
            )}
          />
          {running && progress
            ? t('Benchmarked {completed} of {total} resolvers', {
                completed: progress.completed,
                total: progress.total || '—'
              })
            : currentScan?.ping
              ? t('{received}/{sent} packets returned · {jitter} ms jitter', {
                  received: currentScan.ping.received,
                  sent: currentScan.ping.sent,
                  jitter: formatMs(currentScan.ping.jitter)
                })
              : t('Telemetry is collected locally, never uploaded')}
        </div>
        <div className="hidden items-center gap-1 text-white/25 sm:flex">
          ICMP
          <ArrowRight className="size-2.5" />
          DNS
          <ArrowRight className="size-2.5" />
          {t('Route')}
        </div>
      </div>
    </div>
  )
}
