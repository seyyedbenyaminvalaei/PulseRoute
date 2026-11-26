import { Resolver } from 'node:dns/promises'
import dnsBase from 'node:dns'
import net from 'node:net'
import type {
  DnsBenchmarkOptions,
  DnsBenchmarkResult,
  DnsProgress,
  DnsResult,
  CustomResolver,
  ResolverIcon
} from '@shared/types'
import { BUILTIN_RESOLVERS, SYSTEM_RESOLVER } from '@shared/resolvers'
import { clamp, meanAbsoluteJitter, resolveTarget, round } from './utils'
import { pingAddress } from './ping'

const CONCURRENCY = 3

function scoreFor(avgPing: number | null, resolveMs: number | null, loss: number): number {
  const latency = avgPing ?? resolveMs ?? 250
  const latencyScore = clamp(100 - (latency / 120) * 100, 0, 100)
  const resolveScore =
    resolveMs === null ? 0 : clamp(100 - (resolveMs / 250) * 100, 0, 100)
  const stability = clamp(100 - loss * 3, 0, 100)
  return round(latencyScore * 0.5 + resolveScore * 0.3 + stability * 0.2, 0)
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms)
      })
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

async function benchmarkResolver(
  resolver: CustomResolver,
  target: Awaited<ReturnType<typeof resolveTarget>>,
  pingCount: number,
  timeoutMs: number
): Promise<DnsResult> {
  const servers = [resolver.primary, resolver.secondary].filter(
    (value): value is string => typeof value === 'string' && net.isIP(value) !== 0
  )
  const primaryServer = servers[0]

  let pingSamples: number[] = []
  let pingFailed = false
  let avgPing: number | null = null
  let loss = 100

  if (primaryServer) {
    try {
      const ping = await pingAddress(primaryServer, pingCount, timeoutMs)
      pingSamples = ping.samples
      avgPing = ping.avg
      loss = ping.loss
    } catch {
      pingFailed = true
    }
  } else {
    pingFailed = true
  }

  let resolveMs: number | null = null
  let addresses: string[] = []
  let resolveError: string | undefined
  let resolutionOk = false

  if (servers.length > 0) {
    const resolverInstance = new Resolver()
    if (!resolver.isSystem) {
      resolverInstance.setServers(servers)
    }

    const started = performance.now()
    try {
      const result = await withTimeout(
        target.isIp
          ? resolverInstance.reverse(target.address)
          : resolverInstance.resolve4(target.hostname).catch(() => resolverInstance.resolve6(target.hostname)),
        2500,
        'DNS lookup'
      )
      resolveMs = round(performance.now() - started)
      addresses = Array.isArray(result) ? result.slice(0, 4) : []
      resolutionOk = true
    } catch (error) {
      resolveError = error instanceof Error ? error.message : 'Lookup failed'
      resolveMs = null
    }
  } else {
    resolveError = 'No DNS servers configured'
  }

  if (pingFailed && !resolutionOk) {
    resolveError = resolveError ?? 'Could not reach resolver'
  }

  const icmpBlocked = !pingFailed && pingSamples.length === 0 && resolutionOk
  const status = resolutionOk
    ? 'online'
    : pingSamples.length > 0
      ? 'degraded'
      : 'offline'

  const effectiveLoss = pingSamples.length > 0 ? loss : icmpBlocked ? 0 : 100
  const score = status === 'offline' ? 0 : scoreFor(avgPing, resolveMs, effectiveLoss)

  const icon: ResolverIcon = resolver.icon ?? 'custom'

  return {
    resolverId: resolver.id,
    name: resolver.name,
    tag: resolver.tag ?? servers[0] ?? 'Custom',
    primary: servers[0] ?? resolver.primary ?? '—',
    secondary: servers[1],
    color: resolver.color ?? '#C6F432',
    icon,
    note: resolver.note ?? 'Custom resolver',
    avgPing,
    minPing: pingSamples.length ? round(Math.min(...pingSamples)) : null,
    maxPing: pingSamples.length ? round(Math.max(...pingSamples)) : null,
    jitter: meanAbsoluteJitter(pingSamples),
    loss: round(effectiveLoss),
    resolveMs,
    addresses,
    score,
    status,
    icmpBlocked,
    samples: pingSamples.map((value) => round(value)),
    error: resolveError
  }
}

export async function benchmarkDns(
  options: DnsBenchmarkOptions,
  onProgress?: (progress: DnsProgress) => void
): Promise<DnsBenchmarkResult> {
  const startedAt = Date.now()
  const target = await resolveTarget(options.target)
  const pingCount = Math.min(10, Math.max(1, Math.round(options.pingCount ?? 3)))
  const timeoutMs = Math.min(5000, Math.max(300, Math.round(options.timeoutMs ?? 900)))

  const systemServers = dnsBase.getServers()
  const systemResolver: CustomResolver = {
    ...SYSTEM_RESOLVER,
    primary: systemServers[0] ?? '',
    secondary: systemServers[1]
  }

  const custom = (options.customResolvers ?? []).filter((resolver) =>
    net.isIP(resolver.primary)
  )

  const all = [...BUILTIN_RESOLVERS, systemResolver, ...custom]
  const results: DnsResult[] = []
  let completed = 0

  for (let index = 0; index < all.length; index += CONCURRENCY) {
    const batch = all.slice(index, index + CONCURRENCY)
    const settled = await Promise.all(
      batch.map(async (resolver) => {
        const result = await benchmarkResolver(resolver, target, pingCount, timeoutMs)
        completed += 1
        onProgress?.({ completed, total: all.length, result })
        return result
      })
    )
    results.push(...settled)
  }

  results.sort((a, b) => b.score - a.score || (a.avgPing ?? 9999) - (b.avgPing ?? 9999))
  const viable = results.filter((result) => result.status !== 'offline')
  const publicViable = viable.filter((result) => result.resolverId !== 'system')
  const recommendedPool = publicViable.length > 0 ? publicViable : viable
  const recommendedId = recommendedPool.length
    ? [...recommendedPool].sort(
        (a, b) => b.score - a.score || (a.avgPing ?? 9999) - (b.avgPing ?? 9999)
      )[0].resolverId
    : null

  return {
    target,
    results,
    recommendedId,
    startedAt,
    durationMs: Date.now() - startedAt,
    lookupMethod: target.isIp ? 'reverse' : 'resolve'
  }
}
