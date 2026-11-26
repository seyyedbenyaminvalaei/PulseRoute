import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownUp,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Filter,
  Globe2,
  Plus,
  Radar,
  RefreshCw,
  ShieldCheck,
  Timer,
  TriangleAlert
} from 'lucide-react'
import { toast } from 'sonner'
import type { CustomResolver, DnsResult } from '@shared/types'
import { cn, formatMs, formatNumber, timeAgo } from '../lib/utils'
import { runScan } from '../lib/actions'
import { useAppStore } from '../store/useAppStore'
import { useI18n } from '../i18n'
import { PageHeader, SectionHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input } from '../components/ui/Input'
import { Segmented } from '../components/ui/Segmented'
import { EmptyState, RowSkeleton } from '../components/ui/EmptyState'
import { DnsRow, DNS_GRID } from '../components/dns/DnsRow'
import { ResolverDetail } from '../components/dns/ResolverDetail'
import { AddResolverModal } from '../components/dns/AddResolverModal'
import { ResolverGlyph } from '../components/brand/Glyphs'
import { LiveDot } from '../components/ui/MetricCard'

type SortKey = 'score' | 'ping' | 'lookup' | 'stability'

const SORT_OPTIONS = [
  { value: 'score', label: 'Score' },
  { value: 'ping', label: 'Ping' },
  { value: 'lookup', label: 'Lookup' },
  { value: 'stability', label: 'Stability' }
]

function moveSystemLast(results: DnsResult[]): DnsResult[] {
  return [
    ...results.filter((result) => result.resolverId !== 'system'),
    ...results.filter((result) => result.resolverId === 'system')
  ]
}

function sortResults(results: DnsResult[], sort: SortKey): DnsResult[] {
  const sorted = [...results].sort((a, b) => {
    if (sort === 'ping') return (a.avgPing ?? 9999) - (b.avgPing ?? 9999)
    if (sort === 'lookup') return (a.resolveMs ?? 9999) - (b.resolveMs ?? 9999)
    if (sort === 'stability') {
      const aStability = 100 - a.loss * 4 - a.jitter * 2
      const bStability = 100 - b.loss * 4 - b.jitter * 2
      return bStability - aStability
    }
    return b.score - a.score
  })
  return moveSystemLast(sorted)
}

export function DnsPage(): JSX.Element {
  const target = useAppStore((state) => state.target)
  const scan = useAppStore((state) => state.scan)
  const running = useAppStore((state) => state.running.scan)
  const progress = useAppStore((state) => state.dnsProgress)
  const settings = useAppStore((state) => state.settings)
  const customResolvers = useAppStore((state) => state.customResolvers)
  const addCustomResolver = useAppStore((state) => state.addCustomResolver)
  const setPage = useAppStore((state) => state.setPage)
  const { t } = useI18n()
  const [draft, setDraft] = useState(target)
  const [sort, setSort] = useState<SortKey>('score')
  const [issuesOnly, setIssuesOnly] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    setDraft(target)
  }, [target])

  const dns = scan?.dns
  const results = dns?.results ?? []
  const recommended = results.find((result) => result.resolverId === dns?.recommendedId)
  const system = results.find((result) => result.resolverId === 'system')
  const latencyWinner = [...results]
    .filter((result) => result.avgPing !== null && result.status !== 'offline' && result.resolverId !== 'system')
    .sort((a, b) => (a.avgPing ?? 9999) - (b.avgPing ?? 9999))[0]
  const lookupWinner = [...results]
    .filter((result) => result.resolveMs !== null && result.resolverId !== 'system')
    .sort((a, b) => (a.resolveMs ?? 9999) - (b.resolveMs ?? 9999))[0]
  const stableWinner = [...results]
    .filter((result) => result.status !== 'offline' && result.resolverId !== 'system')
    .sort((a, b) => a.loss * 4 + a.jitter * 2 - (b.loss * 4 + b.jitter * 2))[0]

  const displayResults = useMemo(() => {
    let filtered = results
    if (issuesOnly) {
      filtered = results.filter(
        (result) => result.status !== 'online' || result.icmpBlocked || result.loss > 1
      )
    }
    return sortResults(filtered, sort)
  }, [results, issuesOnly, sort])

  const issueCount = results.filter(
    (result) => result.status !== 'online' || result.icmpBlocked || result.loss > 1
  ).length
  const selected = results.find((result) => result.resolverId === selectedId) ?? null
  const delta =
    recommended?.avgPing != null && system?.avgPing != null
      ? system.avgPing - recommended.avgPing
      : null

  const submit = (): void => {
    if (!draft.trim() || running) return
    void runScan(draft.trim())
  }

  const handleAddResolver = (resolver: CustomResolver): void => {
    addCustomResolver(resolver)
    setAddOpen(false)
    toast.success(t('Resolver saved'), {
      description: t('{name} will be included in the next benchmark.', { name: resolver.name })
    })
    if (!running) void runScan()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('Resolver lab')}
        title={t('DNS benchmark')}
        description={t('Measure the resolver that actually answers your lookups. ICMP latency, real A/AAAA timing, jitter, and loss — scored together.')}
        actions={
          <>
            <div className="hidden items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-[10px] text-dim sm:flex">
              {running ? <LiveDot /> : <Clock3 className="size-3" />}
              {running
                ? t('Scanning resolvers…')
                : dns
                  ? t('{time} · {count} resolvers', {
                      time: timeAgo(dns.startedAt),
                      count: results.length
                    })
                  : t('No benchmark yet')}
            </div>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Plus className="size-3.5" />}
              onClick={() => setAddOpen(true)}
            >
              {t('Add resolver')}
            </Button>
          </>
        }
      />

      <div className="panel overflow-hidden">
        <form
          className="flex flex-col gap-3 p-4 md:flex-row md:items-end"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="eyebrow">{t('Benchmark target')}</span>
              {dns && (
                <Badge tone="neutral">
                  {dns.lookupMethod === 'reverse' ? t('PTR benchmark') : t('A / AAAA benchmark')}
                </Badge>
              )}
            </div>
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t('Hostname or IP address')}
              icon={<Globe2 className="size-4" />}
              shellClassName="h-11"
              spellCheck={false}
              autoComplete="off"
              right={
                <span className="hidden font-mono text-[9px] text-dim sm:block">{t('↵ to run')}</span>
              }
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="mr-1 hidden flex-col items-end gap-0.5 text-[9px] text-dim lg:flex">
              <span>
                {t('{count} probes · {timeout} ms timeout', {
                  count: settings.pingCount,
                  timeout: settings.timeoutMs
                })}
              </span>
              <span>
                {customResolvers.length > 0
                  ? t(
                      customResolvers.length > 1 ? '{count} custom resolvers' : '{count} custom resolver',
                      { count: customResolvers.length }
                    )
                  : t('Includes your system resolver')}
              </span>
            </div>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={running}
              leftIcon={!running ? <Radar className="size-4" /> : undefined}
              className="min-w-[160px]"
            >
              {running ? t('Benchmarking…') : t('Run benchmark')}
            </Button>
          </div>
        </form>
        {running && (
          <div className="h-[2px] bg-white/[0.04]">
            <div
              className="h-full bg-gradient-to-r from-accent via-mint to-accent transition-all duration-500"
              style={{
                width: `${
                  progress && progress.total > 0
                    ? Math.max(4, (progress.completed / progress.total) * 100)
                    : 8
                }%`
              }}
            />
          </div>
        )}
        <div className="flex items-center justify-between border-t border-white/[0.05] px-4 py-2.5 text-[9.5px] text-dim">
          <span className="flex items-center gap-1.5">
            {running ? <LiveDot /> : <ShieldCheck className="size-3" />}
            {running
              ? t('{completed} of {total} resolvers measured', {
                  completed: progress?.completed ?? 0,
                  total: progress?.total ?? '—'
                })
              : t('Tests run directly from this device — private and local')}
          </span>
          <span className="hidden sm:block">{t('ICMP to edge · DNS query end-to-end')}</span>
        </div>
      </div>

      {recommended ? (
        <div className="relative overflow-hidden rounded-[22px] border border-accent/[0.14] bg-[linear-gradient(115deg,rgba(198,244,50,0.045),rgba(94,234,212,0.02)_45%,rgba(9,12,17,0)_75%)] p-5">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-25" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <ResolverGlyph icon={recommended.icon} color={recommended.color} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="eyebrow text-accent/70">{t('Recommended resolver')}</span>
                  <Badge tone="accent">{t('Top pick')}</Badge>
                  {delta !== null && delta > 0.4 && (
                    <Badge tone="mint">
                      {t('−{value} ms vs system', { value: formatMs(delta, 0) })}
                    </Badge>
                  )}
                </div>
                <h2 className="mt-1.5 font-display text-[24px] font-semibold leading-none tracking-[-0.03em] text-white">
                  {t(recommended.name)}
                </h2>
                <p className="mt-1.5 text-[10.5px] text-dim">
                  {recommended.primary}
                  {recommended.secondary ? ` · ${recommended.secondary}` : ''} — {t(recommended.note)}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-muted">
                  <span>
                    <span className="num text-[13px] text-white/90">{formatMs(recommended.avgPing)}</span>{' '}
                    ms {t('latency')}
                  </span>
                  <span>
                    <span className="num text-[13px] text-white/90">{formatMs(recommended.resolveMs)}</span>{' '}
                    ms {t('lookup')}
                  </span>
                  <span>
                    <span className="num text-[13px] text-white/90">{formatMs(recommended.jitter)}</span>{' '}
                    ms {t('jitter')}
                  </span>
                  <span className="flex items-center gap-1 text-accent">
                    <CheckCircle2 className="size-3" /> {t('score')} {recommended.score}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  label: t('Lowest latency'),
                  name: latencyWinner ? t(latencyWinner.name) : '—',
                  value: `${formatMs(latencyWinner?.avgPing)} ms`,
                  icon: <ArrowDownUp className="size-3" />
                },
                {
                  label: t('Fastest lookup'),
                  name: lookupWinner ? t(lookupWinner.name) : '—',
                  value: `${formatMs(lookupWinner?.resolveMs)} ms`,
                  icon: <Timer className="size-3" />
                },
                {
                  label: t('Most stable'),
                  name: stableWinner ? t(stableWinner.name) : '—',
                  value: `${formatMs(stableWinner?.jitter)} ms ${t('jitter')}`,
                  icon: <ShieldCheck className="size-3" />
                }
              ].map((entry) => (
                <div
                  key={entry.label}
                  className="min-w-0 rounded-xl border border-white/[0.06] bg-black/15 px-3 py-2.5 backdrop-blur-sm"
                >
                  <div className="flex items-center gap-1.5 text-[8.5px] uppercase tracking-[0.12em] text-dim">
                    {entry.icon}
                    {entry.label}
                  </div>
                  <div className="mt-1.5 truncate text-[11px] font-medium text-white/75">{entry.name}</div>
                  <div className="mt-0.5 num text-[10px] text-accent/80">{entry.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="panel relative overflow-hidden p-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-4">
              <div className="grid size-12 place-items-center rounded-[14px] border border-white/[0.08] bg-white/[0.035] text-muted">
                <Radar className="size-5" />
              </div>
              <div>
                <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-white">
                  {running ? t('Ranking resolvers…') : t('No benchmark loaded yet')}
                </h2>
                <p className="mt-1 max-w-[500px] text-[11px] text-muted">
                  {running
                    ? t('Measuring ICMP latency and real DNS lookups. Results stream in as each resolver completes.')
                    : t('Run a benchmark to compare Cloudflare, Google, Quad9, your ISP, and custom resolvers.')}
                </p>
              </div>
            </div>
            {!running && (
              <Button variant="secondary" size="md" onClick={() => void runScan()} leftIcon={<RefreshCw className="size-3.5" />}>
                {t('Benchmark {target}', { target })}
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="panel p-5">
        <SectionHeader
          title={t('Resolver leaderboard')}
          description={
            dns
              ? t('Ranked for {target} · {time} s total test time', {
                  target: dns.target.hostname,
                  time: formatNumber(dns.durationMs / 1000, 1)
                })
              : t('Each resolver is probed and queried directly.')
          }
          icon={<Radar className="size-4" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIssuesOnly((value) => !value)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] transition-colors',
                  issuesOnly
                    ? 'border-warning/25 bg-warning/[0.08] text-warning'
                    : 'border-white/[0.07] bg-white/[0.03] text-muted hover:text-white'
                )}
              >
                <Filter className="size-3" />
                {t('Issues')} {issueCount > 0 ? `(${issueCount})` : ''}
              </button>
              <Segmented
                value={sort}
                onChange={(value) => setSort(value as SortKey)}
                options={SORT_OPTIONS.map((option) => ({ ...option, label: t(option.label) }))}
              />
            </div>
          }
        />

        <div className="mt-5 overflow-hidden">
          {results.length > 0 && (
            <div className={cn(DNS_GRID, 'hidden border-b border-white/[0.05] pb-2.5 md:grid')}>
              <span />
              <span className="text-[8.5px] font-semibold uppercase tracking-[0.15em] text-dim">{t('Resolver')}</span>
              <span className="text-right text-[8.5px] font-semibold uppercase tracking-[0.15em] text-dim">{t('Ping')}</span>
              <span className="text-right text-[8.5px] font-semibold uppercase tracking-[0.15em] text-dim">{t('Lookup')}</span>
              <span className="text-right text-[8.5px] font-semibold uppercase tracking-[0.15em] text-dim">{t('Jitter')}</span>
              <span className="text-right text-[8.5px] font-semibold uppercase tracking-[0.15em] text-dim">{t('Loss')}</span>
              <span className="px-1 text-[8.5px] font-semibold uppercase tracking-[0.15em] text-dim">{t('Score')}</span>
              <span />
            </div>
          )}

          <div className="mt-2 space-y-1">
            {running && results.length === 0 && <RowSkeleton count={7} />}

            {!running && results.length === 0 && (
              <EmptyState
                icon={<Radar className="size-5" />}
                title={t('Ready when you are')}
                description={t('Enter a target above and run the benchmark. The fastest resolver will be highlighted automatically.')}
              />
            )}

            {displayResults.map((result, index) => (
              <DnsRow
                key={result.resolverId}
                result={result}
                rank={index + 1}
                recommended={result.resolverId === dns?.recommendedId}
                lookupMethod={dns?.lookupMethod}
                onSelect={() => setSelectedId(result.resolverId)}
              />
            ))}

            {results.length > 0 && issuesOnly && displayResults.length === 0 && (
              <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] px-4 py-8 text-center text-[11px] text-dim">
                {t('No resolvers with issues. Every measured resolver is answering cleanly.')}
              </div>
            )}
          </div>
        </div>

        {results.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] pt-3 text-[9.5px] text-dim">
            <span className="flex items-center gap-1.5">
              <TriangleAlert className="size-3 text-warning/60" />
              {t('Filtered ICMP hops are common; DNS resolution is scored independently.')}
            </span>
            <button
              type="button"
              onClick={() => {
                setPage('trace')
              }}
              className="group flex items-center gap-1 text-muted transition-colors hover:text-accent"
            >
              {t('Trace the network path')}
              <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          {
            title: t('Latency · 50%'),
            body: t('Round-trip ICMP timing to the resolver edge. Lower is better for every query your games make.'),
            icon: <Timer className="size-4" />
          },
          {
            title: t('Lookup · 30%'),
            body: t('A real A/AAAA resolution through each server, measured from first query to final answer.'),
            icon: <Globe2 className="size-4" />
          },
          {
            title: t('Stability · 20%'),
            body: t('Jitter and loss across multiple probes. A fast resolver that drops packets still ruins sessions.'),
            icon: <ShieldCheck className="size-4" />
          }
        ].map((entry) => (
          <div key={entry.title} className="panel-quiet flex items-start gap-3 p-4">
            <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-muted">
              {entry.icon}
            </div>
            <div>
              <div className="text-[11px] font-semibold text-white/75">{entry.title}</div>
              <p className="mt-1 text-[10px] leading-relaxed text-dim">{entry.body}</p>
            </div>
          </div>
        ))}
      </div>

      <ResolverDetail
        result={selected}
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        recommended={selected?.resolverId === dns?.recommendedId}
        lookupMethod={dns?.lookupMethod}
        onRerun={() => void runScan()}
      />

      <AddResolverModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={handleAddResolver}
        existingCount={customResolvers.length}
      />
    </div>
  )
}
