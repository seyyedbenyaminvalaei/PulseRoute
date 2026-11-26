import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Command,
  Gauge,
  Gamepad2,
  Globe2,
  History,
  LayoutDashboard,
  Radar,
  Route,
  Search,
  Settings2,
  Sparkles,
  Zap
} from 'lucide-react'
import type { PageId } from '@shared/types'
import { GAME_PRESETS, POPULAR_TARGETS } from '@shared/games'
import { runScan, runSpeedTest, runTrace } from '../../lib/actions'
import { cn } from '../../lib/utils'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { GameGlyph } from '../brand/Glyphs'

interface CommandItem {
  id: string
  label: string
  hint?: string
  icon?: ReactNode
  keywords?: string
  run: () => void
}

interface CommandGroup {
  label: string
  items: CommandItem[]
}

const NAV_ICONS: Record<PageId, ReactNode> = {
  dashboard: <LayoutDashboard className="size-4" />,
  dns: <Radar className="size-4" />,
  trace: <Route className="size-4" />,
  speed: <Gauge className="size-4" />,
  history: <History className="size-4" />,
  settings: <Settings2 className="size-4" />
}

const NAV_LABELS: Array<{ page: PageId; label: string; hint: string }> = [
  { page: 'dashboard', label: 'Overview', hint: 'Command center' },
  { page: 'dns', label: 'DNS benchmark', hint: 'Compare resolvers' },
  { page: 'trace', label: 'Route trace', hint: 'Map every hop' },
  { page: 'speed', label: 'Speed test', hint: 'Measure throughput' },
  { page: 'history', label: 'History', hint: 'Past sessions' },
  { page: 'settings', label: 'Settings', hint: 'Preferences' }
]

export function CommandPalette(): JSX.Element {
  const open = useAppStore((state) => state.commandOpen)
  const setOpen = useAppStore((state) => state.setCommandOpen)
  const setPage = useAppStore((state) => state.setPage)
  const setTarget = useAppStore((state) => state.setTarget)
  const target = useAppStore((state) => state.target)
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    const timer = setTimeout(() => inputRef.current?.focus(), 50)
    return () => clearTimeout(timer)
  }, [open])

  const groups = useMemo<CommandGroup[]>(() => {
    const needle = query.trim().toLowerCase()
    const matches = (item: CommandItem): boolean => {
      if (!needle) return true
      return `${item.label} ${item.hint ?? ''} ${item.keywords ?? ''}`
        .toLowerCase()
        .includes(needle)
    }

    const navigate: CommandItem[] = NAV_LABELS.map((entry) => ({
      id: `nav-${entry.page}`,
      label: t(entry.label),
      hint: t(entry.hint),
      icon: NAV_ICONS[entry.page],
      run: () => {
        setOpen(false)
        setPage(entry.page)
      }
    }))

    const actions: CommandItem[] = [
      {
        id: 'scan-current',
        label: t('Scan {target}', { target }),
        hint: t('Ping + DNS benchmark'),
        icon: <Radar className="size-4" />,
        keywords: 'benchmark ping resolver',
        run: () => {
          setOpen(false)
          setPage('dashboard')
          void runScan(target)
        }
      },
      {
        id: 'trace-current',
        label: t('Trace route to {target}', { target }),
        hint: t('Map all hops'),
        icon: <Route className="size-4" />,
        keywords: 'traceroute hops timeouts',
        run: () => {
          setOpen(false)
          setPage('trace')
          void runTrace(target)
        }
      },
      {
        id: 'speed-test',
        label: t('Run speed test'),
        hint: t('Cloudflare edge'),
        icon: <Gauge className="size-4" />,
        keywords: 'download upload bandwidth',
        run: () => {
          setOpen(false)
          setPage('speed')
          void runSpeedTest()
        }
      }
    ]

    const customTarget: CommandItem[] = []
    const looksLikeTarget =
      query.includes('.') || /^(\d{1,3}\.){3}\d{1,3}$/.test(query.trim())
    if (looksLikeTarget && needle) {
      customTarget.push({
        id: 'scan-query',
        label: t('Scan “{target}”', { target: query.trim() }),
        hint: t('Run diagnostics'),
        icon: <Globe2 className="size-4" />,
        run: () => {
          setOpen(false)
          setTarget(query.trim())
          setPage('dashboard')
          void runScan(query.trim())
        }
      })
    }

    const popular: CommandItem[] = [...POPULAR_TARGETS]
      .filter((host) => !looksLikeTarget || host.includes(needle))
      .slice(0, 4)
      .map((host) => ({
        id: `popular-${host}`,
        label: host,
        hint: t('Scan target'),
        icon: <Globe2 className="size-4" />,
        keywords: host,
        run: () => {
          setOpen(false)
          setPage('dashboard')
          setTarget(host)
          void runScan(host)
        }
      }))

    const games: CommandItem[] = GAME_PRESETS.filter((game) => {
      if (!needle) return false
      return `${game.title} ${game.target} ${game.category}`.toLowerCase().includes(needle)
    })
      .slice(0, 5)
      .map((game) => ({
        id: `game-${game.id}`,
        label: game.title,
        hint: game.target,
        icon: <GameGlyph icon={game.icon} color={game.color} size="sm" />,
        keywords: `${game.title} ${game.target}`,
        run: () => {
          setOpen(false)
          setPage('dashboard')
          setTarget(game.target)
          void runScan(game.target)
        }
      }))

    return [
      ...(customTarget.length ? [{ label: t('Target'), items: customTarget }] : []),
      { label: t('Navigate'), items: navigate.filter(matches) },
      { label: t('Actions'), items: actions.filter(matches) },
      ...(popular.length ? [{ label: t('Popular targets'), items: popular.filter(matches) }] : []),
      ...(games.length ? [{ label: t('Games'), items: games }] : [])
    ].filter((group) => group.items.length > 0)
  }, [query, setOpen, setPage, setTarget, t, target])

  const flatItems = useMemo(() => groups.flatMap((group) => group.items), [groups])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    if (activeIndex > flatItems.length - 1) setActiveIndex(Math.max(0, flatItems.length - 1))
  }, [flatItems.length, activeIndex])

  useEffect(() => {
    if (!open) return
    const element = listRef.current?.querySelector<HTMLElement>(`[data-command-index="${activeIndex}"]`)
    element?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  useEffect(() => {
    if (!open) return
    const handler = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((index) => (flatItems.length ? (index + 1) % flatItems.length : 0))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((index) =>
          flatItems.length ? (index - 1 + flatItems.length) % flatItems.length : 0
        )
      } else if (event.key === 'Enter') {
        event.preventDefault()
        const item = flatItems[activeIndex]
        if (item) item.run()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, flatItems, activeIndex, setOpen])

  let globalIndex = -1

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-start justify-center px-5 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-black/65 backdrop-blur-[7px]"
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.995 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-[610px] overflow-hidden rounded-[20px] border border-white/[0.1] bg-[#0b0e14] shadow-[0_60px_140px_-30px_rgba(0,0,0,0.95)]"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
              <Search className="size-4 shrink-0 text-dim" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Search pages, actions, games or a target…')}
                className="h-[54px] flex-1 bg-transparent text-[13.5px] text-white outline-none placeholder:text-dim"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-white/[0.08] bg-white/[0.035] px-1.5 py-0.5 font-mono text-[9px] text-white/35 transition-colors hover:text-white/65"
              >
                esc
              </button>
            </div>

            <div ref={listRef} className="max-h-[380px] overflow-y-auto p-2">
              {groups.length === 0 && (
                <div className="px-4 py-10 text-center">
                  <Sparkles className="mx-auto mb-3 size-5 text-dim" />
                  <p className="text-[12.5px] text-muted">
                    {t('No commands match “{query}”.', { query })}
                  </p>
                </div>
              )}
              {groups.map((group) => (
                <div key={group.label} className="mb-1.5 last:mb-0">
                  <div className="px-2.5 pb-1.5 pt-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-dim">
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    globalIndex += 1
                    const index = globalIndex
                    const active = index === activeIndex
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-command-index={index}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => item.run()}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-[10px] px-4 py-2.5 text-left transition-colors',
                          active ? 'bg-white/[0.07]' : 'hover:bg-white/[0.035]'
                        )}
                      >
                        <span
                          className={cn(
                            'grid size-8 shrink-0 place-items-center rounded-lg border',
                            active
                              ? 'border-accent/20 bg-accent/[0.08] text-accent'
                              : 'border-white/[0.06] bg-white/[0.03] text-muted'
                          )}
                        >
                          {item.icon ?? <Command className="size-4" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-medium text-white/90">
                            {item.label}
                          </span>
                          {item.hint && (
                            <span className="block truncate text-[10.5px] text-dim">{item.hint}</span>
                          )}
                        </span>
                        {active ? (
                          <ArrowRight className="size-3.5 text-accent" />
                        ) : (
                          <Zap className="size-3.5 text-white/10" />
                        )}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.015] px-4 py-2.5 text-[9.5px] text-dim">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <kbd className="rounded border border-white/[0.08] bg-white/[0.035] px-1 py-0.5 font-mono text-[8px]">↑↓</kbd>
                  {t('Move')}
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="rounded border border-white/[0.08] bg-white/[0.035] px-1 py-0.5 font-mono text-[8px]">↵</kbd>
                  {t('Run')}
                </span>
              </div>
              <span className="flex items-center gap-1.5">
                <Gamepad2 className="size-3" />
                {t('{count} commands', { count: flatItems.length })}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
