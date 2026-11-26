import { useEffect, useLayoutEffect, useRef } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Toaster } from 'sonner'
import { useAppStore } from './store/useAppStore'
import { runScan, seedDemoHistory } from './lib/actions'
import { useI18n } from './i18n'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { CommandPalette } from './components/layout/CommandPalette'
import { DashboardPage } from './pages/DashboardPage'
import { DnsPage } from './pages/DnsPage'
import { TracePage } from './pages/TracePage'
import { SpeedPage } from './pages/SpeedPage'
import { HistoryPage } from './pages/HistoryPage'
import { SettingsPage } from './pages/SettingsPage'

const PAGES = {
  dashboard: DashboardPage,
  dns: DnsPage,
  trace: TracePage,
  speed: SpeedPage,
  history: HistoryPage,
  settings: SettingsPage
}

function AmbientBackground(): JSX.Element {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute -left-[8%] -top-[22%] h-[560px] w-[680px] rounded-full bg-accent/[0.035] blur-[140px]" />
      <div className="absolute -right-[12%] top-[22%] h-[520px] w-[560px] rounded-full bg-mint/[0.024] blur-[140px]" />
      <div className="absolute bottom-[-30%] left-[28%] h-[460px] w-[620px] rounded-full bg-violet/[0.018] blur-[150px]" />
      <div className="bg-grid absolute inset-0 opacity-[0.5]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,transparent_20%,#07080b_88%)]" />
    </div>
  )
}

export function App(): JSX.Element {
  const page = useAppStore((state) => state.page)
  const settings = useAppStore((state) => state.settings)
  const { t, language } = useI18n()
  const scrollRef = useRef<HTMLDivElement>(null)
  const bootstrapped = useRef(false)
  const PageComponent = PAGES[page]

  useLayoutEffect(() => {
    document.title = t('PulseRoute — Latency Intelligence')
    document.documentElement.lang = language
  }, [language, t])

  useEffect(() => {
    seedDemoHistory()
    if (bootstrapped.current) return
    bootstrapped.current = true
    const state = useAppStore.getState()
    if (state.settings.autoScan && !state.scan && !state.running.scan) {
      void runScan(undefined, { record: false, quiet: true })
    }
  }, [])

  useEffect(() => {
    if (!settings.liveMonitor) return
    const interval = setInterval(() => {
      const state = useAppStore.getState()
      if (
        document.visibilityState === 'visible' &&
        !state.running.scan &&
        !state.running.trace &&
        !state.running.speed
      ) {
        void runScan(undefined, { record: false, quiet: true })
      }
    }, 180_000)
    return () => clearInterval(interval)
  }, [settings.liveMonitor])

  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        const state = useAppStore.getState()
        state.setCommandOpen(!state.commandOpen)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [page])

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'never'}>
      <div className="relative flex h-screen w-screen overflow-hidden bg-ink text-white">
        <AmbientBackground />
        <Sidebar />
        <div className="relative z-10 flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main ref={scrollRef} className="relative flex-1 overflow-y-auto overflow-x-hidden">
            <div className="mx-auto w-full max-w-[1560px] px-5 py-6 pb-16 md:px-7 xl:px-8">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={page}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <PageComponent />
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>
        <CommandPalette />
        <Toaster
          theme="dark"
          position="bottom-right"
          gap={10}
          closeButton
          toastOptions={{
            style: {
              background: '#0f131a',
              border: '1px solid rgba(255,255,255,0.09)',
              color: '#f4f6f8',
              borderRadius: '14px',
              boxShadow: '0 24px 60px -24px rgba(0,0,0,0.95)'
            }
          }}
        />
      </div>
    </MotionConfig>
  )
}
