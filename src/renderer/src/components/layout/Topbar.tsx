import { useEffect, useState } from 'react'
import { Copy, FlaskConical, Languages, Minus, Search, Square, X } from 'lucide-react'
import { bridge, isDemo } from '../../bridge'
import { cn } from '../../lib/utils'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { Switch } from '../ui/Switch'

export function Topbar(): JSX.Element {
  const liveMonitor = useAppStore((state) => state.settings.liveMonitor)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const setCommandOpen = useAppStore((state) => state.setCommandOpen)
  const { t, language } = useI18n()
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    if (!bridge.isDesktop) return
    void bridge.window.isMaximized().then(setMaximized)
    return bridge.window.onMaximized(setMaximized)
  }, [])

  const isMac = bridge.platform === 'darwin'

  return (
    <header
      className="drag-region relative z-20 flex h-[66px] shrink-0 items-center gap-4 border-b border-white/[0.05] bg-[#07090c]/60 px-5 backdrop-blur-xl"
      onDoubleClick={(event) => {
        if ((event.target as HTMLElement).closest('.no-drag')) return
        if (bridge.isDesktop) void bridge.window.toggleMaximize().then(setMaximized)
      }}
    >
      <div className="no-drag flex items-center gap-3">
        <div className="flex h-9 items-center gap-3 rounded-full border border-white/[0.06] bg-white/[0.025] pl-3 pr-2 transition-colors hover:border-white/[0.09]">
          <button
            type="button"
            onClick={() => updateSettings({ liveMonitor: !liveMonitor })}
            className="flex items-center gap-2"
            aria-label={t(liveMonitor ? 'Pause live monitor' : 'Resume live monitor')}
          >
            <span className="relative flex size-2">
              {liveMonitor && (
                <span className="pulse-ring absolute inline-flex size-2 rounded-full bg-accent" />
              )}
              <span
                className={cn(
                  'relative inline-flex size-2 rounded-full',
                  liveMonitor ? 'bg-accent' : 'bg-dim'
                )}
              />
            </span>
            <span className="whitespace-nowrap text-[11.5px] font-medium text-white/75">
              {t('Live monitor')}
            </span>
          </button>
          <span
            className={cn(
              'min-w-[24px] text-center text-[9px] font-bold tracking-[0.12em]',
              liveMonitor ? 'text-accent' : 'text-dim'
            )}
          >
            {liveMonitor ? t('ON') : t('OFF')}
          </span>
          <Switch
            checked={liveMonitor}
            onCheckedChange={(checked) => updateSettings({ liveMonitor: checked })}
            label={t('Toggle live monitor')}
          />
        </div>
        {isDemo && (
          <div className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-violet/20 bg-violet/[0.08] px-2.5 py-1.5 text-[10px] font-medium text-violet lg:flex">
            <FlaskConical className="size-3" />
            {t('Demo data')}
          </div>
        )}
        <button
          type="button"
          onClick={() => updateSettings({ language: language === 'en' ? 'tr' : 'en' })}
          aria-label={t('Change language')}
          title={t('Change language')}
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 text-[10px] font-semibold tracking-[0.08em] text-muted transition-colors hover:border-white/[0.12] hover:bg-white/[0.06] hover:text-white"
        >
          <Languages className="size-3" />
          {language === 'en' ? 'EN' : 'TR'}
        </button>
      </div>

      <div className="flex-1" />

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="no-drag group flex h-9 w-[290px] items-center gap-2.5 rounded-[10px] border border-white/[0.06] bg-white/[0.025] px-3 text-left transition-all duration-200 hover:border-white/[0.11] hover:bg-white/[0.045] xl:w-[330px]"
      >
        <Search className="size-3.5 shrink-0 text-dim transition-colors group-hover:text-white/60" />
        <span className="flex-1 truncate text-[11.5px] text-dim">{t('Search targets, pages, actions…')}</span>
        <kbd className="rounded-[5px] border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-white/35">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>

      <div className="no-drag flex items-center gap-1 pl-1">
        <div className="mx-1 h-5 w-px bg-white/[0.07]" />
        <button
          type="button"
          onClick={() => bridge.window.minimize()}
          aria-label={t('Minimize window')}
          className="grid size-8 place-items-center rounded-lg text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white/75"
        >
          <Minus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() =>
            bridge.window.toggleMaximize().then((value) => setMaximized(value))
          }
          aria-label={maximized ? t('Restore window') : t('Maximize window')}
          className="grid size-8 place-items-center rounded-lg text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white/75"
        >
          {maximized ? <Copy className="size-3 rotate-180" /> : <Square className="size-3" />}
        </button>
        <button
          type="button"
          onClick={() => bridge.window.close()}
          aria-label={t('Close window')}
          className="grid size-8 place-items-center rounded-lg text-white/35 transition-colors hover:bg-danger/90 hover:text-white"
        >
          <X className="size-4" />
        </button>
      </div>
    </header>
  )
}
