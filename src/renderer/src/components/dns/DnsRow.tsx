import { ChevronRight } from 'lucide-react'
import type { DnsResult } from '@shared/types'
import { cn, formatMs, lossTone, scoreTone } from '../../lib/utils'
import { useI18n } from '../../i18n'
import { ResolverGlyph } from '../brand/Glyphs'
import { Badge } from '../ui/Badge'

interface DnsRowProps {
  result: DnsResult
  rank: number
  recommended: boolean
  lookupMethod?: 'resolve' | 'reverse'
  onSelect: () => void
}

export const DNS_GRID =
  'grid grid-cols-[22px_minmax(0,1fr)_60px_20px] items-center gap-3 px-3 md:grid-cols-[22px_minmax(140px,1.5fr)_72px_78px_64px_56px_104px_16px] md:gap-2.5 lg:px-4'

export function DnsRow({
  result,
  rank,
  recommended,
  lookupMethod,
  onSelect
}: DnsRowProps): JSX.Element {
  const { t } = useI18n()
  const tone = scoreTone(result.score)
  const offline = result.status === 'offline'
  const baseline = result.resolverId === 'system'

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group w-full rounded-[13px] border text-left transition-all duration-200',
        recommended
          ? 'border-accent/[0.16] bg-accent/[0.032] shadow-[inset_0_1px_0_rgba(198,244,50,0.05)]'
          : 'border-transparent hover:border-white/[0.06] hover:bg-white/[0.026]',
        offline && 'opacity-60 hover:opacity-85'
      )}
    >
      <div className={DNS_GRID}>
        <span className="text-center font-mono text-[9.5px] text-dim">
          {String(rank).padStart(2, '0')}
        </span>

        <div className="flex min-w-0 items-center gap-2.5">
          <ResolverGlyph icon={result.icon} color={result.color} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[11.5px] font-medium text-white/88">{t(result.name)}</span>
              {recommended && (
                <Badge tone="accent" className="hidden xl:inline-flex">
                  {t('Top pick')}
                </Badge>
              )}
              {baseline && (
                <Badge tone="neutral" className="hidden xl:inline-flex">
                  {t('Baseline')}
                </Badge>
              )}
              {result.icmpBlocked && (
                <span
                  className="hidden size-1.5 shrink-0 rounded-full bg-warning md:block"
                  title={t('ICMP is filtered; lookup timing only')}
                />
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9px] text-dim">
              <span className="truncate">{result.primary}</span>
              {result.secondary && <span className="hidden truncate md:inline">· {result.secondary}</span>}
            </div>
          </div>
        </div>

        <div className="text-right">
          {baseline ? (
            <>
              <div className="text-[11px] text-dim">{t('local')}</div>
              <div className="mt-0.5 text-[8px] uppercase tracking-[0.1em] text-dim">{t('stub')}</div>
            </>
          ) : (
            <>
              <div className={cn('num text-[14px]', result.avgPing === null ? 'text-dim' : 'text-white/90')}>
                {formatMs(result.avgPing)}
                <span className="ml-0.5 text-[8.5px] font-sans text-dim">ms</span>
              </div>
              <div className="num mt-0.5 text-[8px] text-dim">
                {result.minPing !== null ? `${formatMs(result.minPing)}–${formatMs(result.maxPing)}` : t('no ICMP')}
              </div>
            </>
          )}
        </div>

        <div className="hidden text-right md:block">
          <div className={cn('num text-[12px]', result.resolveMs === null ? 'text-danger/80' : 'text-white/75')}>
            {formatMs(result.resolveMs)}
            <span className="ml-0.5 text-[8px] font-sans text-dim">ms</span>
          </div>
          <div className="mt-0.5 text-[8px] uppercase tracking-[0.1em] text-dim">
            {lookupMethod === 'reverse' ? 'PTR' : 'A/AAAA'}
          </div>
        </div>

        <div className="hidden text-right md:block">
          <div className="num text-[12px] text-white/65">{formatMs(result.jitter)}</div>
          <div className="mt-0.5 text-[8px] text-dim">ms</div>
        </div>

        <div className="hidden text-right md:block">
          <div className={cn('num text-[12px]', lossTone(result.loss))}>{formatMs(result.loss)}%</div>
          <div className="mt-0.5 text-[8px] text-dim">
            {result.status === 'online' ? t('stable') : t(result.status)}
          </div>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {baseline ? (
            <span className="text-[9px] uppercase tracking-[0.1em] text-dim">{t('baseline')}</span>
          ) : (
            <>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.055]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(3, result.score)}%`,
                    backgroundColor: tone.hex,
                    boxShadow: `0 0 10px ${tone.hex}40`
                  }}
                />
              </div>
              <span className={cn('num w-5 text-right text-[11px]', tone.text)}>{result.score}</span>
            </>
          )}
        </div>

        <ChevronRight className="size-3.5 text-white/15 transition-all group-hover:translate-x-0.5 group-hover:text-white/45" />
      </div>
    </button>
  )
}
