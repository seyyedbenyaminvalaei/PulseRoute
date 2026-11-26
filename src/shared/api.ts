import type {
  AppInfo,
  DnsBenchmarkOptions,
  PingOptions,
  SpeedTestOptions,
  TraceOptions
} from '@shared/types'

export interface PulseApi {
  isDesktop: boolean
  platform: string
  getAppInfo: () => Promise<AppInfo>
  ping: (options: PingOptions) => Promise<import('@shared/types').PingResult>
  benchmarkDns: (
    options: DnsBenchmarkOptions
  ) => Promise<import('@shared/types').DnsBenchmarkResult>
  trace: (options: TraceOptions) => Promise<import('@shared/types').TraceResult>
  speedTest: (options: SpeedTestOptions) => Promise<import('@shared/types').SpeedResult>
  onDnsProgress: (callback: (payload: import('@shared/types').DnsProgress) => void) => () => void
  onTraceProgress: (
    callback: (payload: import('@shared/types').TraceProgress) => void
  ) => () => void
  onSpeedProgress: (
    callback: (payload: import('@shared/types').SpeedProgress) => void
  ) => () => void
  window: {
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<boolean>
    close: () => Promise<void>
    isMaximized: () => Promise<boolean>
    onMaximized: (callback: (maximized: boolean) => void) => () => void
  }
}
