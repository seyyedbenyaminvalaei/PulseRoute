import { toast } from 'sonner'
import type {
  DnsBenchmarkResult,
  DnsResult,
  HistoryRecord,
  PingResult
} from '@shared/types'
import { BUILTIN_RESOLVERS } from '@shared/resolvers'
import type { Language } from '@shared/types'
import { bridge, isDesktop } from '../bridge'
import { useAppStore, type ScanSnapshot } from '../store/useAppStore'
import { translate } from '../i18n/runtime'
import { formatMs } from './utils'

function messageFor(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

function localizeMessage(message: string, language: Language): string {
  const exact = translate(language, message)
  if (exact !== message) return exact
  const resolve = message.match(/^Could not resolve "(.+)"\. Check the name and your connection\.$/)
  if (resolve) {
    return translate(language, 'Could not resolve "{host}". Check the name and your connection.', {
      host: resolve[1]
    })
  }
  const endpoint = message.match(/^(Download|Upload) endpoint returned HTTP (\d+)$/)
  if (endpoint) {
    return translate(language, '{phase} endpoint returned HTTP {status}', {
      phase: translate(language, endpoint[1]),
      status: endpoint[2]
    })
  }
  return message
}

function localizeError(error: unknown, language: Language): string {
  const message = messageFor(error)
  const download = message.match(/^Download test failed: (.+)$/)
  if (download) {
    return translate(language, 'Download test failed: {error}', {
      error: localizeMessage(download[1], language)
    })
  }
  return localizeMessage(message, language)
}

function sameTarget(a: string | undefined, b: string): boolean {
  if (!a) return false
  const clean = (value: string): string =>
    value
      .trim()
      .toLowerCase()
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
      .replace(/\/.*$/, '')
  return clean(a) === clean(b)
}

interface ScanOptions {
  record?: boolean
  quiet?: boolean
}

export async function runScan(target?: string, options: ScanOptions = {}): Promise<void> {
  const state = useAppStore.getState()
  const tr = (source: string, values?: Record<string, string | number>): string =>
    translate(state.settings.language, source, values)
  if (state.running.scan) return

  const nextTarget = (target ?? state.target).trim()
  if (!nextTarget) {
    toast.error(tr('Enter a target first'), {
      description: tr('A hostname or IP address is required.')
    })
    return
  }

  const previousScan = state.scan
  const keepOld = previousScan && sameTarget(previousScan.target.input, nextTarget)
  const estimatedTotal = BUILTIN_RESOLVERS.length + 1 + state.customResolvers.length

  useAppStore.setState({
    target: nextTarget,
    running: { ...state.running, scan: true },
    dnsProgress: { completed: 0, total: estimatedTotal },
    scan: keepOld ? previousScan : null
  })

  const off = bridge.onDnsProgress((progress) => {
    useAppStore.getState().setDnsProgress({
      completed: progress.completed,
      total: progress.total
    })
  })

  try {
    const [pingResult, dnsResult] = await Promise.allSettled([
      bridge.ping({
        target: nextTarget,
        count: state.settings.pingCount,
        timeoutMs: state.settings.timeoutMs
      }),
      bridge.benchmarkDns({
        target: nextTarget,
        pingCount: Math.min(4, state.settings.pingCount),
        timeoutMs: state.settings.timeoutMs,
        customResolvers: state.customResolvers
      })
    ])

    const ping: PingResult | undefined =
      pingResult.status === 'fulfilled' ? pingResult.value : undefined
    const dns: DnsBenchmarkResult | undefined =
      dnsResult.status === 'fulfilled' ? dnsResult.value : undefined

    if (!dns && !ping) {
      throw new Error(
        dnsResult.status === 'rejected'
          ? messageFor(dnsResult.reason)
          : pingResult.status === 'rejected'
            ? messageFor(pingResult.reason)
            : 'No network response.'
      )
    }

    const snapshot: ScanSnapshot = {
      target: dns?.target ?? ping!.target,
      ping,
      dns,
      updatedAt: Date.now()
    }
    useAppStore.getState().setScan(snapshot)

    if (dns && options.record !== false) {
      const recommended = dns.results.find((entry) => entry.resolverId === dns.recommendedId)
      useAppStore.getState().pushHistory({
        kind: 'dns',
        target: dns.target.hostname,
        targetAddress: dns.target.address,
        bestDns: recommended?.name,
        avgPing: ping?.avg ?? recommended?.avgPing ?? undefined,
        jitter: ping?.jitter ?? recommended?.jitter,
        loss: ping?.loss ?? recommended?.loss,
        resolveMs: recommended?.resolveMs ?? undefined,
        quality: ping?.quality
      })
    }

    if (!options.quiet) {
      if (dns) {
        const recommended = dns.results.find((entry) => entry.resolverId === dns.recommendedId)
        toast.success(tr('Benchmark complete'), {
          description: recommended
            ? tr('{name} leads for {target} · {ping} ms average', {
                name: tr(recommended.name),
                target: dns.target.hostname,
                ping: formatMs(recommended.avgPing)
              })
            : tr('{count} resolvers were measured.', { count: dns.results.length }),
          duration: 4200
        })
      } else {
        toast.warning(tr('DNS benchmark failed'), {
          description: localizeError(
            dnsResult.status === 'rejected' ? dnsResult.reason : 'No response',
            state.settings.language
          )
        })
      }

      if (!ping && dns) {
        toast.warning(tr('ICMP is blocked for this target'), {
          description: tr('DNS timings are still valid, but ping statistics are unavailable.')
        })
      }
    }
  } catch (error) {
    toast.error(tr('Scan failed'), {
      description: localizeError(error, state.settings.language)
    })
    if (!options.quiet) console.error(error)
  } finally {
    off()
    useAppStore.setState({
      running: { ...useAppStore.getState().running, scan: false },
      dnsProgress: null
    })
  }
}

export async function runTrace(target?: string): Promise<void> {
  const state = useAppStore.getState()
  const tr = (source: string, values?: Record<string, string | number>): string =>
    translate(state.settings.language, source, values)
  if (state.running.trace) return

  const nextTarget = (target ?? state.target).trim()
  if (!nextTarget) {
    toast.error(tr('Enter a target first'), {
      description: tr('A hostname or IP address is required.')
    })
    return
  }

  useAppStore.setState({
    target: nextTarget,
    running: { ...state.running, trace: true },
    trace: null,
    traceProgress: []
  })

  const off = bridge.onTraceProgress((progress) => {
    useAppStore.getState().appendTraceProgress(progress.hop)
  })

  try {
    const result = await bridge.trace({
      target: nextTarget,
      maxHops: state.settings.maxHops,
      timeoutMs: state.settings.timeoutMs
    })

    useAppStore.getState().setTrace(result)
    useAppStore.getState().pushHistory({
      kind: 'trace',
      target: result.target.hostname,
      targetAddress: result.target.address,
      hops: result.hops.length,
      timeouts: result.timeoutTotal,
      quality: result.quality,
      avgPing: result.avgLatency ?? undefined
    })

    toast.success(tr('Route traced'), {
      description: result.destinationReached
        ? tr('{count} hops mapped in {time}s.', {
            count: result.hops.length,
            time: (result.durationMs / 1000).toFixed(1)
          })
        : tr('Path went dark after {ip}.', {
            ip: result.lastResponsiveIp ?? tr('no responsive hop')
          }),
      duration: 4000
    })
  } catch (error) {
    toast.error(tr('Trace failed'), {
      description: localizeError(error, state.settings.language)
    })
  } finally {
    off()
    useAppStore.setState({
      running: { ...useAppStore.getState().running, trace: false }
    })
  }
}

export async function runSpeedTest(): Promise<void> {
  const state = useAppStore.getState()
  const tr = (source: string, values?: Record<string, string | number>): string =>
    translate(state.settings.language, source, values)
  if (state.running.speed) return

  useAppStore.setState({
    running: { ...state.running, speed: true },
    speed: null,
    speedProgress: {
      phase: 'latency',
      percent: 1,
      ping: null,
      jitter: null,
      downloadMbps: 0,
      uploadMbps: 0,
      currentMbps: 0,
      message: translate(state.settings.language, 'Preparing the speed test…')
    }
  })

  const off = bridge.onSpeedProgress((progress) => {
    useAppStore.getState().setSpeedProgress(progress)
  })

  try {
    const result = await bridge.speedTest({ preset: state.settings.speedPreset })
    useAppStore.getState().setSpeed(result)
    useAppStore.getState().pushHistory({
      kind: 'speed',
      target: `Cloudflare · ${result.server.city}`,
      targetAddress: result.server.ip,
      downloadMbps: result.downloadMbps,
      uploadMbps: result.uploadMbps,
      avgPing: result.ping,
      jitter: result.jitter,
      loss: result.loss,
      quality: result.quality
    })

    if (result.error) {
      toast.warning(tr('Upload test incomplete'), {
        description: localizeError(result.error, state.settings.language)
      })
    } else {
      toast.success(tr('Speed test complete'), {
        description: tr('{down} Mbps down · {up} Mbps up · {ping} ms ping', {
          down: Math.round(result.downloadMbps),
          up: Math.round(result.uploadMbps),
          ping: formatMs(result.ping)
        }),
        duration: 4500
      })
    }
  } catch (error) {
    toast.error(tr('Speed test failed'), {
      description: localizeError(error, state.settings.language)
    })
  } finally {
    off()
    useAppStore.setState({
      running: { ...useAppStore.getState().running, speed: false },
      speedProgress: null
    })
  }
}

export function scanFor(target: string): void {
  useAppStore.getState().setTarget(target)
  void runScan(target)
}

export function seedDemoHistory(): void {
  if (isDesktop) return
  const state = useAppStore.getState()
  if (state.history.length > 0) return

  const now = Date.now()
  const records: HistoryRecord[] = [
    {
      id: 'demo-1',
      kind: 'dns',
      target: 'valorant.com',
      targetAddress: '104.18.36.194',
      timestamp: now - 1000 * 60 * 24,
      bestDns: 'Cloudflare',
      avgPing: 27.4,
      jitter: 1.8,
      loss: 0,
      resolveMs: 6.2,
      quality: 'good'
    },
    {
      id: 'demo-2',
      kind: 'speed',
      target: 'Cloudflare · Amsterdam',
      targetAddress: '198.51.100.10',
      timestamp: now - 1000 * 60 * 86,
      downloadMbps: 684,
      uploadMbps: 212,
      avgPing: 12.8,
      jitter: 1.4,
      loss: 0,
      quality: 'excellent'
    },
    {
      id: 'demo-3',
      kind: 'trace',
      target: 'steamcommunity.com',
      targetAddress: '23.52.74.140',
      timestamp: now - 1000 * 60 * 60 * 5,
      hops: 11,
      timeouts: 2,
      quality: 'good',
      avgPing: 24.6
    },
    {
      id: 'demo-4',
      kind: 'dns',
      target: 'cloudflare.com',
      targetAddress: '104.16.132.229',
      timestamp: now - 1000 * 60 * 60 * 26,
      bestDns: 'Quad9',
      avgPing: 14.2,
      jitter: 0.8,
      loss: 0,
      resolveMs: 3.9,
      quality: 'excellent'
    },
    {
      id: 'demo-5',
      kind: 'speed',
      target: 'Cloudflare · Amsterdam',
      targetAddress: '198.51.100.10',
      timestamp: now - 1000 * 60 * 60 * 49,
      downloadMbps: 641,
      uploadMbps: 188,
      avgPing: 14.1,
      jitter: 2.2,
      loss: 0.5,
      quality: 'excellent'
    },
    {
      id: 'demo-6',
      kind: 'trace',
      target: 'fortnite.com',
      targetAddress: '23.215.0.138',
      timestamp: now - 1000 * 60 * 60 * 75,
      hops: 13,
      timeouts: 5,
      quality: 'fair',
      avgPing: 42.7
    }
  ]

  useAppStore.setState({ history: records })
}

export function dnsRecommended(result: DnsBenchmarkResult): DnsResult | undefined {
  return result.results.find((entry) => entry.resolverId === result.recommendedId)
}
