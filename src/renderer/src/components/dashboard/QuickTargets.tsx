import { ArrowUpRight, Plus } from 'lucide-react'
import { GAME_PRESETS } from '@shared/games'
import type { GamePreset } from '@shared/games'
import { cn, formatMs } from '../../lib/utils'
import { runScan } from '../../lib/actions'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { SectionHeader } from '../ui/PageHeader'
import { GameGlyph } from '../brand/Glyphs'
import { Badge } from '../ui/Badge'

function GameCard({ game }: { game: GamePreset }): JSX.Element {
  const scan = useAppStore((state) => state.scan)
  const running = useAppStore((state) => state.running.scan)
  const target = useAppStore((state) => state.target)
  const setTarget = useAppStore((state) => state.setTarget)
  const { t } = useI18n()

  const active = scan?.target.hostname === game.target || target === game.target
  const ping = active ? scan?.ping : undefined
  const isScanning = running && target === game.target

  return (
    <button
      type="button"
      onClick={() => {
        setTarget(game.target)
        void runScan(game.target)
      }}
      className={cn(
        'panel group relative flex items-center gap-3 overflow-hidden p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5',
        active ? 'border-white/[0.12]' : 'hover:border-white/[0.12]'
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-8 -top-10 size-24 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
        style={{ backgroundColor: `${game.color}22` }}
      />
      <GameGlyph icon={game.icon} color={game.color} size="md" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12.5px] font-semibold tracking-[-0.01em] text-white/90">
          {game.title}
        </div>
        <div className="mt-0.5 truncate text-[10px] text-dim" title={t(game.category)}>
          {game.target}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {isScanning ? (
          <span className="soft-pulse size-1.5 rounded-full bg-accent" />
        ) : ping ? (
          <Badge tone="accent" className="hidden sm:inline-flex">
            {formatMs(ping.avg)} ms
          </Badge>
        ) : null}
        <span
          className={cn(
            'grid size-7 place-items-center rounded-full border transition-colors duration-200',
            active
              ? 'border-accent/20 bg-accent/[0.08] text-accent'
              : 'border-white/[0.06] bg-white/[0.025] text-white/25 group-hover:border-white/[0.12] group-hover:text-white/60'
          )}
        >
          <ArrowUpRight className="size-3.5" />
        </span>
      </div>
    </button>
  )
}

export function QuickTargets(): JSX.Element {
  const setCommandOpen = useAppStore((state) => state.setCommandOpen)
  const setPage = useAppStore((state) => state.setPage)
  const { t } = useI18n()

  return (
    <section>
      <SectionHeader
        className="mb-3.5"
        title={t('Quick targets')}
        description={t('One tap sets the endpoint, benchmarks DNS, and measures target latency.')}
        action={
          <button
            type="button"
            onClick={() => setPage('dns')}
            className="group flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-accent"
          >
            {t('DNS leaderboard')}
            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {GAME_PRESETS.slice(0, 7).map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
        <button
          type="button"
          onClick={() => {
            const input = document.getElementById('target-input') as HTMLInputElement | null
            if (input) {
              input.focus()
              input.select()
              input.scrollIntoView({ behavior: 'smooth', block: 'center' })
            } else {
              setCommandOpen(true)
            }
          }}
          className="group flex min-h-[66px] items-center gap-3 rounded-[18px] border border-dashed border-white/[0.09] bg-white/[0.012] p-3.5 text-left transition-all duration-200 hover:border-accent/25 hover:bg-accent/[0.025]"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-[11px] border border-white/[0.07] bg-white/[0.025] text-white/35 transition-colors group-hover:border-accent/20 group-hover:text-accent">
            <Plus className="size-4" />
          </span>
          <div>
            <div className="text-[12.5px] font-semibold text-white/65 transition-colors group-hover:text-white/90">
              {t('Add target')}
            </div>
            <div className="mt-0.5 text-[10px] text-dim">{t('Any domain or IP')}</div>
          </div>
        </button>
      </div>
    </section>
  )
}
