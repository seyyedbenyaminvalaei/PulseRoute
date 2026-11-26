import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  AppSettings,
  CustomResolver,
  DnsBenchmarkResult,
  HistoryRecord,
  PageId,
  PingResult,
  SpeedProgress,
  SpeedResult,
  TargetInfo,
  TraceHop,
  TraceResult
} from '@shared/types'
import { randomId } from '../lib/utils'
import { detectLanguage, setRuntimeLanguage } from '../i18n/runtime'

export interface ScanSnapshot {
  target: TargetInfo
  ping?: PingResult
  dns?: DnsBenchmarkResult
  updatedAt: number
}

export interface RunningState {
  scan: boolean
  trace: boolean
  speed: boolean
}

export interface AppState {
  page: PageId
  target: string
  settings: AppSettings
  customResolvers: CustomResolver[]
  history: HistoryRecord[]
  scan: ScanSnapshot | null
  trace: TraceResult | null
  speed: SpeedResult | null
  running: RunningState
  dnsProgress: { completed: number; total: number } | null
  traceProgress: TraceHop[]
  speedProgress: SpeedProgress | null
  commandOpen: boolean
  setPage: (page: PageId) => void
  setTarget: (target: string) => void
  updateSettings: (patch: Partial<AppSettings>) => void
  addCustomResolver: (resolver: CustomResolver) => void
  removeCustomResolver: (id: string) => void
  setScan: (scan: ScanSnapshot | null) => void
  setTrace: (trace: TraceResult | null) => void
  setSpeed: (speed: SpeedResult | null) => void
  setRunning: (key: keyof RunningState, value: boolean) => void
  setDnsProgress: (progress: { completed: number; total: number } | null) => void
  setTraceProgress: (hops: TraceHop[]) => void
  appendTraceProgress: (hop: TraceHop) => void
  setSpeedProgress: (progress: SpeedProgress | null) => void
  pushHistory: (record: Omit<HistoryRecord, 'id' | 'timestamp'>) => void
  deleteHistory: (id: string) => void
  clearHistory: () => void
  setCommandOpen: (open: boolean) => void
}

export const DEFAULT_SETTINGS: AppSettings = {
  pingCount: 4,
  timeoutMs: 900,
  maxHops: 18,
  speedPreset: 'standard',
  autoScan: true,
  liveMonitor: true,
  reduceMotion: false,
  language: detectLanguage()
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      page: 'dashboard',
      target: 'cloudflare.com',
      settings: { ...DEFAULT_SETTINGS },
      customResolvers: [],
      history: [],
      scan: null,
      trace: null,
      speed: null,
      running: { scan: false, trace: false, speed: false },
      dnsProgress: null,
      traceProgress: [],
      speedProgress: null,
      commandOpen: false,
      setPage: (page) => set({ page }),
      setTarget: (target) => set({ target }),
      updateSettings: (patch) =>
        set((state) => {
          if (patch.language && patch.language !== state.settings.language) {
            setRuntimeLanguage(patch.language)
          }
          return { settings: { ...state.settings, ...patch } }
        }),
      addCustomResolver: (resolver) =>
        set((state) => ({
          customResolvers: [
            ...state.customResolvers.filter((entry) => entry.id !== resolver.id),
            resolver
          ]
        })),
      removeCustomResolver: (id) =>
        set((state) => ({
          customResolvers: state.customResolvers.filter((entry) => entry.id !== id)
        })),
      setScan: (scan) => set({ scan }),
      setTrace: (trace) => set({ trace }),
      setSpeed: (speed) => set({ speed }),
      setRunning: (key, value) =>
        set((state) => ({ running: { ...state.running, [key]: value } })),
      setDnsProgress: (progress) => set({ dnsProgress: progress }),
      setTraceProgress: (hops) => set({ traceProgress: hops }),
      appendTraceProgress: (hop) =>
        set((state) => ({
          traceProgress: [...state.traceProgress.filter((entry) => entry.hop !== hop.hop), hop].sort(
            (a, b) => a.hop - b.hop
          )
        })),
      setSpeedProgress: (progress) => set({ speedProgress: progress }),
      pushHistory: (entry) =>
        set((state) => ({
          history: [
            { ...entry, id: randomId(), timestamp: Date.now() },
            ...state.history
          ].slice(0, 80)
        })),
      deleteHistory: (id) =>
        set((state) => ({ history: state.history.filter((record) => record.id !== id) })),
      clearHistory: () => set({ history: [] }),
      setCommandOpen: (open) => set({ commandOpen: open })
    }),
    {
      name: 'pulseroute-state-v1',
      version: 1,
      partialize: (state) => ({
        target: state.target,
        settings: state.settings,
        customResolvers: state.customResolvers,
        history: state.history
      }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<AppState>
        return {
          ...current,
          ...stored,
          page: current.page,
          settings: { ...current.settings, ...(stored.settings ?? {}) },
          running: current.running,
          commandOpen: false
        }
      },
      onRehydrateStorage: () => (state) => {
        if (state?.settings.language) {
          setRuntimeLanguage(state.settings.language)
        }
      }
    }
  )
)
