import {
  Activity,
  Gauge,
  History,
  LayoutDashboard,
  Radar,
  Route,
  Settings2
} from 'lucide-react'
import { motion } from 'framer-motion'
import type { PageId } from '@shared/types'
import { cn } from '../../lib/utils'
import { useAppStore } from '../../store/useAppStore'
import { useI18n } from '../../i18n'
import { BrandMark } from '../brand/Logo'
import { LiveDot } from '../ui/MetricCard'

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'dns', label: 'DNS benchmark', icon: Radar },
  { id: 'trace', label: 'Route trace', icon: Route },
  { id: 'speed', label: 'Speed test', icon: Gauge },
  { id: 'history', label: 'History', icon: History }
]

function RailButton({
  active,
  label,
  onClick,
  children
}: {
  active?: boolean
  label: string
  onClick: () => void
  children: React.ReactNode
}): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative grid size-11 place-items-center rounded-[13px] transition-colors duration-200',
        active ? 'text-accent' : 'text-white/38 hover:bg-white/[0.045] hover:text-white/80'
      )}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active"
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          className="absolute inset-0 rounded-[13px] border border-accent/[0.16] bg-accent/[0.085] shadow-[inset_0_1px_0_rgba(198,244,50,0.08)]"
        />
      )}
      {active && (
        <span className="absolute -left-[17px] h-5 w-[2.5px] rounded-full bg-accent shadow-[0_0_12px_rgba(198,244,50,0.8)]" />
      )}
      <span className="relative">{children}</span>
      <span className="pointer-events-none absolute left-[56px] z-[70] whitespace-nowrap rounded-[9px] border border-white/[0.09] bg-[#11151d] px-2.5 py-1.5 text-[11px] font-medium text-white/85 opacity-0 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.9)] transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100">
        {label}
      </span>
    </button>
  )
}

export function Sidebar(): JSX.Element {
  const page = useAppStore((state) => state.page)
  const setPage = useAppStore((state) => state.setPage)
  const liveMonitor = useAppStore((state) => state.settings.liveMonitor)
  const { t } = useI18n()

  return (
    <aside className="relative z-30 flex h-full w-[84px] shrink-0 flex-col items-center border-r border-white/[0.055] bg-[#080a0e]/85 py-5 backdrop-blur-xl">
      <button
        type="button"
        onClick={() => setPage('dashboard')}
        aria-label={t('PulseRoute home')}
        className="group relative grid place-items-center rounded-2xl transition-transform duration-300 hover:scale-[1.04]"
      >
        <div className="absolute inset-0 rounded-2xl bg-accent/[0.1] blur-xl transition-opacity duration-300 group-hover:opacity-100" />
        <BrandMark size={42} className="relative" />
      </button>

      <div className="mt-9 flex flex-col items-center gap-1.5">
        {NAV_ITEMS.map((item) => (
          <RailButton
            key={item.id}
            active={page === item.id}
            label={t(item.label)}
            onClick={() => setPage(item.id)}
          >
            <item.icon size={19} strokeWidth={page === item.id ? 2.15 : 1.75} />
          </RailButton>
        ))}
      </div>

      <div className="mt-auto flex flex-col items-center gap-4">
        <div className="group relative flex flex-col items-center gap-1.5">
          <span className="flex size-8 items-center justify-center rounded-full border border-white/[0.06] bg-white/[0.025]">
            {liveMonitor ? (
              <LiveDot />
            ) : (
              <span className="size-1.5 rounded-full bg-dim" />
            )}
          </span>
          <span className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/25">
            {liveMonitor ? t('Live') : t('Idle')}
          </span>
          <span className="pointer-events-none absolute bottom-0 left-[46px] z-[70] whitespace-nowrap rounded-[9px] border border-white/[0.09] bg-[#11151d] px-2.5 py-1.5 text-[11px] text-white/80 opacity-0 transition-opacity group-hover:opacity-100">
            {liveMonitor ? t('Monitoring target') : t('Monitor paused')}
          </span>
        </div>

        <div className="h-px w-7 bg-white/[0.07]" />

        <RailButton
          active={page === 'settings'}
          label={t('Settings')}
          onClick={() => setPage('settings')}
        >
          <Settings2 size={19} strokeWidth={page === 'settings' ? 2.15 : 1.75} />
        </RailButton>

        <div className="flex flex-col items-center gap-1 text-white/20">
          <Activity size={13} />
          <span className="text-[8px] font-medium tracking-[0.14em]">V1.0</span>
        </div>
      </div>
    </aside>
  )
}
