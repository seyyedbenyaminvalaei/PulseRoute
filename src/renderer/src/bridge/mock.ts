import type { PulseApi } from '@shared/api'
import type {
  CustomResolver,
  DnsBenchmarkOptions,
  DnsBenchmarkResult,
  DnsProgress,
  DnsResult,
  PingResult,
  PingSample,
  RouteQuality,
  SpeedPreset,
  SpeedProgress,
  SpeedResult,
  SpeedSample,
  TargetInfo,
  TraceHop,
  TraceProgress,
  TraceResult
} from '@shared/types'
import { BUILTIN_RESOLVERS, SYSTEM_RESOLVER } from '@shared/resolvers'

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

const dnsListeners = new Set<(payload: DnsProgress) => void>()
const traceListeners = new Set<(payload: TraceProgress) => void>()
const speedListeners = new Set<(payload: SpeedProgress) => void>()

const KNOWN_ADDRESSES: Record<string, string> = {
  'cloudflare.com': '104.16.132.229',
  'google.com': '142.250.186.68',
  'discord.com': '162.159.135.232',
  'steamcommunity.com': '23.52.74.140',
  'valorant.com': '104.18.36.194',
  'fortnite.com': '23.215.0.138',
  'leagueoflegends.com': '104.18.42.132',
  'rockstargames.com': '104.18.35.106',
  'ea.com': '23.215.0.136',
  'minecraft.net': '13.107.246.40',
  'riotgames.com': '104.18.33.56',
  'epicgames.com': '23.215.0.138'
}

function hostnameFrom(raw: string): string {
  let value = raw.trim()
  if (!value) return 'cloudflare.com'
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    try {
      return new URL(value).hostname.replace(/^\[|\]$/g, '')
    } catch {
      value = 'cloudflare.com'
    }
  }
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(value)) return value
  return value.split('/')[0].split(':')[0].replace(/^www\./, '')
}

function hashString(value: string): number {
  let hash = 0
  for (let index = 0; index < value.length; index++) {
    hash = (hash << 5) - hash + value.charCodeAt(index)
    hash |= 0
  }
  return Math.abs(hash)
}

function mockTarget(raw: string): TargetInfo {
  const hostname = hostnameFrom(raw)
  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)
  const h = hashString(hostname)
  const address = isIp
    ? hostname
    : KNOWN_ADDRESSES[hostname] ??
      `104.${16 + (h % 16)}.${(h >> 3) % 255}.${20 + (h % 200)}`
  return {
    input: raw.trim() || hostname,
    hostname,
    address,
    family: 4,
    isIp
  }
}

function baseLatencyFor(target: TargetInfo): number {
  const h = hashString(target.hostname)
  if (target.hostname.includes('cloudflare')) return 12
  if (target.hostname.includes('google')) return 15
  if (target.hostname.includes('riot') || target.hostname.includes('valorant')) return 28
  if (target.hostname.includes('steam')) return 24
  if (target.hostname.includes('epic') || target.hostname.includes('fortnite')) return 26
  return 18 + (h % 18)
}

function makeRtt(base: number, spread = 3): number {
  return Math.max(0.6, Math.round((base + (Math.random() * 2 - 1) * spread) * 10) / 10)
}

function scoreFor(avgPing: number | null, resolveMs: number | null, loss: number): number {
  const latency = avgPing ?? resolveMs ?? 250
  const latencyScore = Math.max(0, Math.min(100, 100 - (latency / 120) * 100))
  const resolveScore = resolveMs === null ? 0 : Math.max(0, Math.min(100, 100 - (resolveMs / 250) * 100))
  const stability = Math.max(0, Math.min(100, 100 - loss * 3))
  return Math.round(latencyScore * 0.5 + resolveScore * 0.3 + stability * 0.2)
}

function quality(avg: number | null, loss: number): RouteQuality {
  if (avg === null || loss >= 100) return 'unreachable'
  if (avg <= 25 && loss < 2) return 'excellent'
  if (avg <= 60 && loss < 5) return 'good'
  if (avg <= 120 && loss < 15) return 'fair'
  return 'poor'
}

function mockPing(rawTarget: string, count = 4): PingResult {
  const target = mockTarget(rawTarget)
  const base = baseLatencyFor(target)
  const rtts = Array.from({ length: count }, () => makeRtt(base, 2.6))
  const samples: PingSample[] = rtts.map((rtt, index) => ({ seq: index + 1, rtt }))
  const avg = rtts.reduce((sum, value) => sum + value, 0) / rtts.length
  const jitter =
    rtts.length > 1
      ? rtts.slice(1).reduce((sum, value, index) => sum + Math.abs(value - rtts[index]), 0) /
        (rtts.length - 1)
      : 0

  return {
    target,
    sent: count,
    received: count,
    min: Math.min(...rtts),
    avg: Math.round(avg * 10) / 10,
    max: Math.max(...rtts),
    jitter: Math.round(jitter * 10) / 10,
    loss: 0,
    samples,
    quality: quality(avg, 0),
    command: `ping -n ${count} ${target.address}`
  }
}

function makeDnsResult(
  resolver: CustomResolver,
  target: TargetInfo,
  multiplier: number
): DnsResult {
  const base =
    resolver.id === 'system'
      ? 22
      : ({
          cloudflare: 13,
          google: 16,
          quad9: 18,
          opendns: 34,
          adguard: 17,
          nextdns: 19,
          mullvad: 27
        } as Record<string, number>)[resolver.id] ?? 22
  const avgPing = Math.round((base * multiplier + Math.random() * 1.8) * 10) / 10
  const resolveMs = Math.round((4 + Math.random() * 9) * 10) / 10
  const jitter = Math.round(Math.random() * 2.4 * 10) / 10
  const loss = Math.random() > 0.92 ? 1 : 0
  const score = scoreFor(avgPing, resolveMs, loss)

  return {
    resolverId: resolver.id,
    name: resolver.name,
    tag: resolver.tag ?? '',
    primary: resolver.isSystem ? '10.0.0.1' : resolver.primary,
    secondary: resolver.secondary,
    color: resolver.color ?? '#c6f432',
    icon: resolver.icon ?? 'custom',
    note: resolver.note ?? '',
    avgPing,
    minPing: Math.max(1, Math.round((avgPing - jitter) * 10) / 10),
    maxPing: Math.round((avgPing + jitter * 1.5) * 10) / 10,
    jitter,
    loss,
    resolveMs,
    addresses: [target.address],
    score,
    status: 'online',
    icmpBlocked: false,
    samples: Array.from({ length: 5 }, () => makeRtt(avgPing, 1.6))
  }
}

async function benchmarkMock(options: DnsBenchmarkOptions): Promise<DnsBenchmarkResult> {
  const target = mockTarget(options.target)
  const startedAt = Date.now()
  const custom = (options.customResolvers ?? []).map((entry, index) => ({
    ...entry,
    id: entry.id || `custom-${index}`,
    color: entry.color ?? '#a78bfa',
    icon: 'custom' as const
  }))
  const all: CustomResolver[] = [
    ...BUILTIN_RESOLVERS,
    { ...SYSTEM_RESOLVER, primary: '10.0.0.1' },
    ...custom.map((entry) => ({
      id: entry.id,
      name: entry.name,
      tag: entry.tag ?? entry.primary,
      primary: entry.primary,
      secondary: entry.secondary,
      color: entry.color,
      icon: 'custom' as const,
      note: entry.note ?? 'Custom resolver'
    }))
  ]

  const results: DnsResult[] = []
  for (let index = 0; index < all.length; index++) {
    await wait(120 + Math.random() * 120)
    const multiplier = 0.92 + Math.random() * 0.2
    const result = makeDnsResult(all[index], target, multiplier)
    results.push(result)
    for (const listener of dnsListeners) {
      listener({ completed: index + 1, total: all.length, result })
    }
  }

  results.sort((a, b) => b.score - a.score)
  const publicResults = results.filter(
    (result) => result.status !== 'offline' && result.resolverId !== 'system'
  )
  const recommendedId = publicResults[0]?.resolverId ?? results[0]?.resolverId ?? null

  return {
    target,
    results,
    recommendedId,
    startedAt,
    durationMs: Date.now() - startedAt,
    lookupMethod: target.isIp ? 'reverse' : 'resolve'
  }
}

function zoneFor(hop: number, total: number): string {
  if (hop === 1) return 'Local network'
  if (hop <= 3) return 'ISP edge'
  if (hop <= Math.max(6, Math.floor(total / 2))) return 'ISP core'
  if (hop <= 10) return 'Backbone'
  return 'Remote edge'
}

async function traceMock(options: { target: string; maxHops?: number }): Promise<TraceResult> {
  const startedAt = Date.now()
  const target = mockTarget(options.target)
  const base = baseLatencyFor(target)
  const maxHops = options.maxHops ?? 18
  const hopsSpec: Array<{ ip: string | null; avg: number; timeouts?: number }> = [
    { ip: '10.0.0.254', avg: 0.9 },
    { ip: '10.0.0.1', avg: 1.4 },
    { ip: '10.30.1.1', avg: 2.6 },
    { ip: '10.20.40.11', avg: 4.2, timeouts: 1 },
    { ip: '10.20.40.12', avg: 3.1 },
    { ip: '10.20.40.13', avg: 5.7 },
    { ip: '198.51.100.1', avg: 7.4 },
    { ip: null, avg: 0, timeouts: 3 },
    { ip: '203.0.113.6', avg: Math.max(8, base + 2), timeouts: 1 },
    { ip: '198.51.100.9', avg: Math.max(9, base + 1) },
    { ip: target.address, avg: Math.max(6, base) }
  ].slice(0, maxHops)

  const hops: TraceHop[] = []
  for (let index = 0; index < hopsSpec.length; index++) {
    await wait(190)
    const spec = hopsSpec[index]
    const rtts =
      spec.ip && !spec.timeouts
        ? [makeRtt(spec.avg, 1.4), makeRtt(spec.avg, 2), makeRtt(spec.avg, 1.6)]
        : spec.ip
          ? [makeRtt(spec.avg, 1.2)]
          : []
    const hop: TraceHop = {
      hop: index + 1,
      ip: spec.ip,
      rtts,
      avg: rtts.length ? Math.round((rtts.reduce((sum, value) => sum + value, 0) / rtts.length) * 10) / 10 : null,
      best: rtts.length ? Math.min(...rtts) : null,
      worst: rtts.length ? Math.max(...rtts) : null,
      timeoutCount: spec.timeouts ?? 3 - rtts.length,
      loss: spec.ip ? ((spec.timeouts ?? 0) / 3) * 100 : 100,
      zone: spec.ip === target.address ? 'Destination' : zoneFor(index + 1, hopsSpec.length)
    }
    hops.push(hop)
    for (const listener of traceListeners) {
      listener({ hop, totalHops: hops.length })
    }
  }

  const lastResponsive = [...hops].reverse().find((hop) => hop.ip !== null) ?? null
  const destinationReached = lastResponsive?.ip === target.address
  const avgLatency = lastResponsive?.avg ?? null

  return {
    target,
    hops,
    timeoutTotal: hops.reduce((sum, hop) => sum + hop.timeoutCount, 0),
    lastResponsiveIp: lastResponsive?.ip ?? null,
    lastResponsiveHop: lastResponsive?.hop ?? null,
    trailingTimeouts: 0,
    destinationReached,
    maxHopsReached: false,
    quality: destinationReached ? quality(avgLatency, 0) : 'fair',
    avgLatency,
    startedAt,
    durationMs: Date.now() - startedAt
  }
}

function makeSpeedSamples(base: number, count: number, durationMs: number): SpeedSample[] {
  return Array.from({ length: count }, (_, index) => {
    const t = Math.round(((index + 1) / count) * durationMs)
    const ramp = Math.min(1, 0.5 + index / 4)
    const wobble = 1 + (Math.random() * 0.16 - 0.08)
    return { t, mbps: Math.round(base * ramp * wobble * 10) / 10 }
  })
}

async function speedMock(preset: SpeedPreset = 'standard'): Promise<SpeedResult> {
  const startedAt = Date.now()
  const presetScale = preset === 'quick' ? 0.82 : preset === 'thorough' ? 1.08 : 1
  const downBase = Math.round(712 * presetScale)
  const upBase = Math.round(318 * presetScale)
  const ping = Math.round((12 + Math.random() * 4) * 10) / 10
  const jitter = Math.round((1.2 + Math.random() * 2.4) * 10) / 10
  const server = {
    ip: '198.51.100.10',
    colo: 'AMS',
    city: 'Amsterdam',
    country: 'NL',
    asn: 64500,
    organization: 'Demo Network'
  }
  const progressBase = {
    ping,
    jitter,
    downloadMbps: 0,
    uploadMbps: 0,
    currentMbps: 0
  }

  const emit = (payload: SpeedProgress): void => {
    for (const listener of speedListeners) listener(payload)
  }

  emit({ ...progressBase, phase: 'latency', percent: 4, message: 'Measuring edge latency…' })
  await wait(420)
  emit({ ...progressBase, phase: 'latency', percent: 10, message: 'Latency locked. Warming up the pipe…' })

  const downSamples = makeSpeedSamples(downBase, 22, 2900)
  for (let index = 0; index < downSamples.length; index++) {
    await wait(105)
    const sample = downSamples[index]
    emit({
      ...progressBase,
      phase: 'download',
      percent: 10 + ((index + 1) / downSamples.length) * 45,
      downloadMbps: sample.mbps,
      currentMbps: sample.mbps,
      sample,
      message: 'Saturating downstream…'
    })
  }

  const upSamples = makeSpeedSamples(upBase, 18, 2100)
  for (let index = 0; index < upSamples.length; index++) {
    await wait(105)
    const sample = upSamples[index]
    emit({
      ...progressBase,
      phase: 'upload',
      percent: 55 + ((index + 1) / upSamples.length) * 40,
      downloadMbps: downBase,
      uploadMbps: sample.mbps,
      currentMbps: sample.mbps,
      sample,
      message: 'Measuring upstream…'
    })
  }

  const result: SpeedResult = {
    downloadMbps: downBase,
    uploadMbps: upBase,
    ping,
    jitter,
    loss: 0,
    server,
    downloadSamples: downSamples,
    uploadSamples: upSamples,
    bytesDown: 30_000_000,
    bytesUp: 12_000_000,
    startedAt,
    durationMs: Date.now() - startedAt,
    quality: quality(ping, 0)
  }

  emit({
    phase: 'done',
    percent: 100,
    ping,
    jitter,
    downloadMbps: result.downloadMbps,
    uploadMbps: result.uploadMbps,
    currentMbps: 0,
    message: 'Speed test complete.'
  })

  return result
}

export const mockApi: PulseApi = {
  isDesktop: false,
  platform: 'web-preview',
  getAppInfo: async () => ({
    version: '1.0.0',
    platform: 'web-preview',
    arch: 'x64',
    electron: '45.5.0',
    chrome: '—',
    node: '22'
  }),
  ping: async (options) => {
    await wait(380)
    return mockPing(options.target, Math.min(10, options.count ?? 4))
  },
  benchmarkDns: async (options) => benchmarkMock(options),
  trace: async (options) => traceMock(options),
  speedTest: async (options) => speedMock(options.preset ?? 'standard'),
  onDnsProgress: (callback) => {
    dnsListeners.add(callback)
    return () => dnsListeners.delete(callback)
  },
  onTraceProgress: (callback) => {
    traceListeners.add(callback)
    return () => traceListeners.delete(callback)
  },
  onSpeedProgress: (callback) => {
    speedListeners.add(callback)
    return () => speedListeners.delete(callback)
  },
  window: {
    minimize: async () => undefined,
    toggleMaximize: async () => false,
    close: async () => undefined,
    isMaximized: async () => false,
    onMaximized: () => () => undefined
  }
}
