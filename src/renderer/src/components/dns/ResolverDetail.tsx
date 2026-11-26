import { ArrowUpRight, Copy, RefreshCw, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import type { DnsResult } from '@shared/types'
import { cn, copyText, formatMs, scoreTone } from '../../lib/utils'
import { useI18n } from '../../i18n'
import { ResolverGlyph } from '../brand/Glyphs'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Modal'

interface ResolverDetailProps {
  result: DnsResult | null
  open: boolean
  onClose: () => void
  recommended: boolean
  lookupMethod?: 'resolve' | 'reverse'
  onRerun: () => void
}

function ScoreDial({ score }: { score: number }): JSX.Element {
  const { t } = useI18n()
  const tone = scoreTone(score)
  const radius = 27
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative grid size-[74px] shrink-0 place-items-center">
      <svg viewBox="0 0 72 72" className="absolute inset-0 size-full -rotate-90">
        <circle cx="36" cy="36" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={tone.hex}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
          style={{ filter: `drop-shadow(0 0 6px ${tone.hex}55)`, transition: 'stroke-dashoffset 600ms ease' }}
        />
      </svg>
      <div className="flex flex-col items-center">
        <span className={cn('num text-[19px] font-medium leading-none', tone.text)}>{score}</span>
        <span className="mt-0.5 text-[7px] uppercase tracking-[0.16em] text-dim">{t('score')}</span>
      </div>
    </div>
  )
}

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
function StatCell({ label, value, suffix }: { label: string; value: string; suffix?: string }) {
  return (
    <div className="rounded-xl border border-white/[0.055] bg-white/[0.02] p-3.5">
      <div className="text-[9px] uppercase tracking-[0.14em] text-dim">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="num text-[20px] font-medium leading-none text-white/90">{value}</span>
        {suffix && <span className="text-[9px] text-dim">{suffix}</span>}
      </div>
    </div>
  )
}

export function ResolverDetail({
  result,
  open,
  onClose,
  recommended,
  lookupMethod,
  onRerun
}: ResolverDetailProps): JSX.Element {
  const { t } = useI18n()
  if (!result) {
    return <Sheet open={false} onClose={onClose} title="" children={null} />
  }

  const tone = scoreTone(result.score)
  const baseline = result.resolverId === 'system'
  const latencyScore = Math.max(
    0,
    Math.min(100, 100 - ((result.avgPing ?? result.resolveMs ?? 250) / 120) * 100)
  )
  const lookupScore =
    result.resolveMs === null ? 0 : Math.max(0, Math.min(100, 100 - (result.resolveMs / 250) * 100))
  const stabilityScore = Math.max(0, Math.min(100, 100 - result.loss * 3))
  const samples = result.samples
  const maxSample = samples.length ? Math.max(...samples, 1) : 1

  const copyAddresses = async (): Promise<void> => {
    const text = [result.primary, result.secondary, ...result.addresses]
      .filter(Boolean)
      .join('\n')
    const ok = await copyText(text)
    if (ok) toast.success(t('Resolver details copied'))
    else toast.error(t('Could not access the clipboard'))
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t(result.name)}
      description={`${result.primary}${result.secondary ? ` · ${result.secondary}` : ''}`}
      icon={<ResolverGlyph icon={result.icon} color={result.color} size="md" />}
      footer={
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" leftIcon={<Copy className="size-3.5" />} onClick={() => void copyAddresses()}>
            {t('Copy IPs')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<RefreshCw className="size-3.5" />}
            onClick={() => {
              onClose()
              onRerun()
            }}
          >
            {t('Re-run benchmark')}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.022] p-4">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-14 -top-16 size-44 rounded-full blur-3xl"
            style={{ backgroundColor: `${result.color}12` }}
          />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {recommended && <Badge tone="accent">{t('Top recommendation')}</Badge>}
                {result.resolverId === 'system' && <Badge tone="neutral">{t('System baseline')}</Badge>}
                <Badge tone={result.status === 'online' ? 'mint' : result.status === 'degraded' ? 'warning' : 'danger'} dot>
                  {t(result.status)}
                </Badge>
                {result.icmpBlocked && <Badge tone="warning">{t('ICMP filtered')}</Badge>}
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-muted">{t(result.note)}</p>
              <div className="mt-3 flex items-center gap-2 text-[10px] text-dim">
                <span className="font-mono">{result.primary}</span>
                <span className="size-0.5 rounded-full bg-white/20" />
                <span>
                  {lookupMethod === 'reverse' ? t('PTR reverse lookup') : t('A / AAAA lookup')}
                </span>
              </div>
            </div>
            {baseline ? (
              <div className="grid size-[74px] shrink-0 place-items-center rounded-full border border-white/[0.08] bg-white/[0.025] text-center">
                <div>
                  <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-dim">OS</div>
                  <div className="mt-0.5 text-[8px] uppercase tracking-[0.12em] text-dim">{t('base')}</div>
                </div>
              </div>
            ) : (
              <ScoreDial score={result.score} />
            )}
          </div>
        </div>

        {baseline && (
          <div className="flex items-start gap-2.5 rounded-xl border border-cyan/15 bg-cyan/[0.04] p-3 text-[10.5px] leading-relaxed text-cyan/90">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
            {t('This is the resolver configured by your operating system. Its 0 ms local stub latency is a baseline, so it is not included in the ranked recommendation.')}
          </div>
        )}

        {result.icmpBlocked && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/15 bg-warning/[0.045] p-3 text-[10.5px] leading-relaxed text-warning/90">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
            {t('This resolver does not answer ICMP, so the score relies on its DNS lookup timing. That is normal for some hardened providers.')}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <StatCell label={t('Avg ping')} value={formatMs(result.avgPing)} suffix="ms" />
          <StatCell label={t('DNS lookup')} value={formatMs(result.resolveMs)} suffix="ms" />
          <StatCell label={t('Jitter')} value={formatMs(result.jitter)} suffix="ms" />
          <StatCell label={t('Packet loss')} value={formatMs(result.loss)} suffix="%" />
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              {t('ICMP samples')}
            </span>
            <span className="font-mono text-[9px] text-dim">
              {samples.length > 0 ? t('{count} probes', { count: samples.length }) : t('no replies')}
            </span>
          </div>
          {samples.length > 0 ? (
            <div className="rounded-xl border border-white/[0.055] bg-white/[0.02] p-4">
              <div className="flex h-[64px] items-end gap-1.5">
                {samples.map((sample, index) => (
                  <div key={index} className="group relative flex-1">
                    <div
                      className="w-full rounded-t-[3px] transition-all duration-500"
                      style={{
                        height: `${Math.max(8, (sample / maxSample) * 64)}px`,
                        background: `linear-gradient(180deg, ${result.color}cc, ${result.color}30)`
                      }}
                    />
                    <span className="absolute -top-5 left-1/2 hidden -translate-x-1/2 rounded bg-[#151a23] px-1.5 py-0.5 font-mono text-[8px] text-white/80 group-hover:block">
                      {sample} ms
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between font-mono text-[9px] text-dim">
                <span>{t('min {value} ms', { value: formatMs(result.minPing) })}</span>
                <span>{t('avg {value} ms', { value: formatMs(result.avgPing) })}</span>
                <span>{t('max {value} ms', { value: formatMs(result.maxPing) })}</span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.055] bg-white/[0.02] px-4 py-6 text-center text-[10.5px] text-dim">
              {t('No ICMP replies were returned. Lookup timing remains valid.')}
            </div>
          )}
        </div>

        {!baseline && (
          <div>
            <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              {t('Score composition')}
            </div>
            <div className="space-y-3 rounded-xl border border-white/[0.055] bg-white/[0.02] p-4">
              {[
                { label: 'Latency', value: latencyScore, weight: '50%' },
                { label: 'Lookup speed', value: lookupScore, weight: '30%' },
                { label: 'Stability', value: stabilityScore, weight: '20%' }
              ].map((entry) => (
                <div key={entry.label}>
                  <div className="mb-1.5 flex items-center justify-between text-[10px]">
                    <span className="text-muted">
                      {t(entry.label)} <span className="text-dim">· {entry.weight}</span>
                    </span>
                    <span className="num text-white/60">{Math.round(entry.value)}</span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(2, entry.value)}%`,
                        backgroundColor: tone.hex,
                        opacity: 0.8
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              {lookupMethod === 'reverse' ? t('Reverse answer') : t('Resolved addresses')}
            </span>
            <button
              type="button"
              onClick={() => void copyAddresses()}
              className="flex items-center gap-1 text-[9.5px] text-dim transition-colors hover:text-accent"
            >
              <Copy className="size-2.5" /> {t('copy')}
            </button>
          </div>
          <div className="space-y-1.5">
            {result.addresses.length > 0 ? (
              result.addresses.map((address) => (
                <div
                  key={address}
                  className="flex items-center justify-between rounded-lg border border-white/[0.045] bg-white/[0.018] px-3 py-2 font-mono text-[10px] text-white/60"
                >
                  <span className="truncate">{address}</span>
                  <ArrowUpRight className="size-3 shrink-0 text-dim" />
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-white/[0.045] bg-white/[0.018] px-3 py-2 text-[10px] text-dim">
                {result.error ?? t('No DNS answer recorded.')}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.05] pt-3 text-[9.5px] text-dim">
          <span>{t('Scored locally · no data leaves this device')}</span>
          <span className={cn('num', baseline ? 'text-dim' : '')} style={baseline ? undefined : { color: tone.hex }}>
            {baseline
              ? t('baseline · not ranked')
              : t('rank score {value}', { value: result.score })}
          </span>
        </div>
      </div>
    </Sheet>
  )
}
