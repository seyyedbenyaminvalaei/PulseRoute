export type PageId = 'dashboard' | 'dns' | 'trace' | 'speed' | 'history' | 'settings'

export type Language = 'en' | 'tr'

export type ResolverIcon =
  | 'cloudflare'
  | 'google'
  | 'quad9'
  | 'opendns'
  | 'adguard'
  | 'nextdns'
  | 'mullvad'
  | 'system'
  | 'custom'

export interface CustomResolver {
  id: string
  name: string
  primary: string
  secondary?: string
  color?: string
  icon?: ResolverIcon
  tag?: string
  note?: string
  isSystem?: boolean
}

export interface TargetInfo {
  input: string
  hostname: string
  address: string
  family: 4 | 6
  isIp: boolean
}

export interface PingOptions {
  target: string
  count?: number
  timeoutMs?: number
}

export interface PingSample {
  seq: number
  rtt: number | null
  ttl?: number
}

export interface PingResult {
  target: TargetInfo
  sent: number
  received: number
  min: number | null
  avg: number | null
  max: number | null
  jitter: number
  loss: number
  samples: PingSample[]
  quality: RouteQuality
  command: string
}

export type RouteQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'unreachable'

export interface DnsBenchmarkOptions {
  target: string
  pingCount?: number
  timeoutMs?: number
  customResolvers?: CustomResolver[]
}

export interface DnsResult {
  resolverId: string
  name: string
  tag: string
  primary: string
  secondary?: string
  color: string
  icon: ResolverIcon
  note: string
  avgPing: number | null
  minPing: number | null
  maxPing: number | null
  jitter: number
  loss: number
  resolveMs: number | null
  addresses: string[]
  score: number
  status: 'online' | 'degraded' | 'offline'
  icmpBlocked: boolean
  samples: number[]
  error?: string
}

export interface DnsBenchmarkResult {
  target: TargetInfo
  results: DnsResult[]
  recommendedId: string | null
  startedAt: number
  durationMs: number
  lookupMethod: 'resolve' | 'reverse'
}

export interface DnsProgress {
  completed: number
  total: number
  result: DnsResult
}

export interface TraceOptions {
  target: string
  maxHops?: number
  timeoutMs?: number
}

export interface TraceHop {
  hop: number
  ip: string | null
  rtts: number[]
  avg: number | null
  best: number | null
  worst: number | null
  timeoutCount: number
  loss: number
  zone: string
}

export interface TraceResult {
  target: TargetInfo
  hops: TraceHop[]
  timeoutTotal: number
  lastResponsiveIp: string | null
  lastResponsiveHop: number | null
  trailingTimeouts: number
  destinationReached: boolean
  maxHopsReached: boolean
  quality: RouteQuality
  avgLatency: number | null
  startedAt: number
  durationMs: number
  error?: string
}

export interface TraceProgress {
  hop: TraceHop
  totalHops: number
}

export type SpeedPreset = 'quick' | 'standard' | 'thorough'

export interface SpeedTestOptions {
  preset?: SpeedPreset
}

export interface SpeedServer {
  ip: string
  colo: string
  city: string
  country: string
  asn?: number
  organization?: string
}

export interface SpeedSample {
  t: number
  mbps: number
}

export interface SpeedResult {
  downloadMbps: number
  uploadMbps: number
  ping: number
  jitter: number
  loss: number
  server: SpeedServer
  downloadSamples: SpeedSample[]
  uploadSamples: SpeedSample[]
  bytesDown: number
  bytesUp: number
  startedAt: number
  durationMs: number
  quality: RouteQuality
  error?: string
}

export interface SpeedProgress {
  phase: 'latency' | 'download' | 'upload' | 'done'
  percent: number
  ping: number | null
  jitter: number | null
  downloadMbps: number
  uploadMbps: number
  currentMbps: number
  sample?: SpeedSample
  message: string
}

export interface AppInfo {
  version: string
  platform: string
  arch: string
  electron: string
  chrome: string
  node: string
}

export type HistoryKind = 'dns' | 'trace' | 'speed'

export interface HistoryRecord {
  id: string
  kind: HistoryKind
  target: string
  targetAddress?: string
  timestamp: number
  bestDns?: string
  avgPing?: number
  jitter?: number
  loss?: number
  resolveMs?: number
  downloadMbps?: number
  uploadMbps?: number
  hops?: number
  timeouts?: number
  quality?: RouteQuality
}

export interface AppSettings {
  pingCount: number
  timeoutMs: number
  maxHops: number
  speedPreset: SpeedPreset
  autoScan: boolean
  liveMonitor: boolean
  reduceMotion: boolean
  language: Language
}

export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: string }
