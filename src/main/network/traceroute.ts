import { spawn } from 'node:child_process'
import type {
  RouteQuality,
  TraceHop,
  TraceOptions,
  TraceProgress,
  TraceResult
} from '@shared/types'
import { qualityFromLatency, resolveTarget, round } from './utils'

const IP_PATTERN =
  /\b(?:(?:\d{1,3}\.){3}\d{1,3}|(?:[0-9a-f]{1,4}:){2,7}[0-9a-f]{1,4})\b/i

function zoneFor(hopNumber: number, totalSoFar: number): string {
  if (hopNumber === 1) return 'Local network'
  if (hopNumber <= 3) return 'ISP edge'
  if (hopNumber <= Math.max(6, Math.floor(totalSoFar / 2))) return 'ISP core'
  if (hopNumber <= 10) return 'Backbone'
  return 'Remote edge'
}

function parseHopLine(line: string, maxHops: number): TraceHop | null {
  const match = line.match(/^\s*(\d+)\s+(.+)$/)
  if (!match) return null

  const hopNumber = Number(match[1])
  if (!Number.isFinite(hopNumber) || hopNumber < 1 || hopNumber > maxHops) return null

  const rest = match[2]
  const rttMatches = [...rest.matchAll(/([\d.,]+)\s*ms/gi)]
  const rtts = rttMatches
    .map((entry) => Number.parseFloat(entry[1].replace(',', '.')))
    .filter((value) => Number.isFinite(value))

  const timeoutCount = (rest.match(/\*/g) ?? []).length
  const ipMatch = rest.match(IP_PATTERN)
  const ip = ipMatch ? ipMatch[0] : null

  if (!ip && timeoutCount === 0 && rtts.length === 0) return null

  const probes = rtts.length + timeoutCount
  const loss = probes > 0 ? round((timeoutCount / probes) * 100) : 100

  return {
    hop: hopNumber,
    ip,
    rtts: rtts.map((value) => round(value)),
    avg: rtts.length ? round(rtts.reduce((sum, value) => sum + value, 0) / rtts.length) : null,
    best: rtts.length ? round(Math.min(...rtts)) : null,
    worst: rtts.length ? round(Math.max(...rtts)) : null,
    timeoutCount,
    loss,
    zone: zoneFor(hopNumber, hopNumber)
  }
}

function computeQuality(
  destinationReached: boolean,
  lastResponsiveHop: TraceHop | null,
  trailingTimeouts: number,
  hops: TraceHop[]
): RouteQuality {
  if (!lastResponsiveHop) return 'unreachable'
  if (!destinationReached) {
    return lastResponsiveHop.avg !== null && lastResponsiveHop.avg < 40 ? 'fair' : 'poor'
  }
  if (trailingTimeouts > 0) return 'fair'

  const totalProbes = hops.reduce((sum, hop) => sum + hop.rtts.length + hop.timeoutCount, 0)
  const totalTimeouts = hops.reduce((sum, hop) => sum + hop.timeoutCount, 0)
  const ratio = totalProbes > 0 ? (totalTimeouts / totalProbes) * 100 : 0
  const base = qualityFromLatency(lastResponsiveHop.avg, 0, false)
  if (ratio > 30) return base === 'excellent' ? 'fair' : 'poor'
  if (ratio > 10) return base === 'excellent' || base === 'good' ? 'fair' : base
  return base
}

export async function traceRoute(
  options: TraceOptions,
  onProgress?: (progress: TraceProgress) => void
): Promise<TraceResult> {
  const startedAt = Date.now()
  const target = await resolveTarget(options.target)
  const maxHops = Math.min(30, Math.max(3, Math.round(options.maxHops ?? 20)))
  const timeoutMs = Math.min(5000, Math.max(300, Math.round(options.timeoutMs ?? 900)))

  const args: string[] =
    process.platform === 'win32'
      ? ['-d', '-h', String(maxHops), '-w', String(timeoutMs), target.address]
      : [
          '-n',
          '-m',
          String(maxHops),
          '-w',
          String(Math.max(1, Math.ceil(timeoutMs / 1000))),
          target.address
        ]

  const hops: TraceHop[] = []
  let buffer = ''
  let traceComplete = false
  let stderr = ''
  let spawnError: Error | null = null
  let killedForTimeout = false

  const result = await new Promise<{ code: number | null }>((resolve) => {
    const bin = process.platform === 'win32' ? 'tracert' : 'traceroute'
    let child: ReturnType<typeof spawn>

    try {
      child = spawn(bin, args, { windowsHide: true, shell: false })
    } catch (error) {
      spawnError = error instanceof Error ? error : new Error('Could not start traceroute')
      resolve({ code: null })
      return
    }

    const globalTimer = setTimeout(() => {
      killedForTimeout = true
      child.kill()
    }, maxHops * Math.max(timeoutMs, 750) * 3 + 15_000)

    const handleLine = (rawLine: string): void => {
      const line = rawLine.replace(/\0/g, '').trimEnd()
      if (!line) return
      if (/trace complete|traceroute complete/i.test(line)) {
        traceComplete = true
        return
      }
      const hop = parseHopLine(line, maxHops)
      if (!hop) return
      if (hops.some((entry) => entry.hop === hop.hop)) return
      hops.push(hop)
      hops.sort((a, b) => a.hop - b.hop)
      onProgress?.({ hop, totalHops: hops.length })
    }

    child.stdout?.on('data', (chunk: Buffer) => {
      buffer += chunk.toString()
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() ?? ''
      for (const line of lines) handleLine(line)
    })

    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString()
    })

    child.on('error', (error) => {
      spawnError = error
      clearTimeout(globalTimer)
      resolve({ code: null })
    })

    child.on('close', (code) => {
      clearTimeout(globalTimer)
      if (buffer.trim()) handleLine(buffer)
      resolve({ code })
    })
  })

  if (spawnError && hops.length === 0) {
    throw new Error(
      process.platform === 'win32'
        ? 'Windows could not start the tracert utility.'
        : 'traceroute is not available. Install it with your package manager and try again.'
    )
  }

  if (hops.length === 0) {
    if (killedForTimeout) throw new Error('The route trace timed out before any hop responded.')
    if (/unable to resolve|unknown host|network is unreachable/i.test(stderr)) {
      throw new Error('The route could not be resolved from this network.')
    }
    throw new Error('No hops responded. The network may block ICMP probes.')
  }

  const sorted = hops.sort((a, b) => a.hop - b.hop)
  for (const hop of sorted) {
    hop.zone =
      hop.ip === target.address ? 'Destination' : zoneFor(hop.hop, sorted.length)
  }

  const lastResponsive = [...sorted].reverse().find((hop) => hop.ip !== null) ?? null
  let trailingTimeouts = 0
  for (let index = sorted.length - 1; index >= 0; index--) {
    if (sorted[index].ip === null) trailingTimeouts += 1
    else break
  }

  const destinationReached =
    sorted.some((hop) => hop.ip === target.address) ||
    traceComplete ||
    (sorted.length > 0 &&
      sorted.length < maxHops &&
      sorted[sorted.length - 1].ip !== null)

  const timeoutTotal = sorted.reduce((sum, hop) => sum + hop.timeoutCount, 0)
  const avgLatency = lastResponsive?.avg ?? null
  const quality = computeQuality(
    destinationReached,
    lastResponsive,
    trailingTimeouts,
    sorted
  )

  return {
    target,
    hops: sorted,
    timeoutTotal,
    lastResponsiveIp: lastResponsive?.ip ?? null,
    lastResponsiveHop: lastResponsive?.hop ?? null,
    trailingTimeouts,
    destinationReached,
    maxHopsReached: !destinationReached && sorted.length >= maxHops,
    quality,
    avgLatency,
    startedAt,
    durationMs: Date.now() - startedAt,
    error: result.code !== 0 && result.code !== null ? stderr.trim() || undefined : undefined
  }
}
