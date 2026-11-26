import type { PingOptions, PingResult, PingSample } from '@shared/types'
import {
  meanAbsoluteJitter,
  qualityFromLatency,
  resolveTarget,
  round,
  runCommand
} from './utils'

interface ParsedPing {
  samples: number[]
  received: number
  sent: number
  loss: number
}

function parsePingOutput(output: string, expectedCount: number): ParsedPing {
  const lines = output.split(/\r?\n/)
  const samples: number[] = []

  for (const line of lines) {
    // TTL is present on reply lines in every ping implementation. It is the
    // most reliable marker when the OS output is localized.
    if (/ttl\s*[=:]/i.test(line) && /\bms\b/i.test(line)) {
      const matches = [...line.matchAll(/([\d.,]+)\s*ms/gi)]
      if (matches.length > 0) {
        const value = Number.parseFloat(matches[0][1].replace(',', '.'))
        if (Number.isFinite(value)) samples.push(value)
      }
    }
  }

  const lossMatch = output.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:loss|paketverlust|perte|pérdida)/i)
  const reportedLoss = lossMatch
    ? Number.parseFloat(lossMatch[1].replace(',', '.'))
    : null

  if (samples.length === 0) {
    // Fall back to summary lines. Windows: "Minimum = 3ms, Maximum = 3ms,
    // Average = 3ms". Unix: "rtt min/avg/max/mdev = 0.045/0.052/0.062/0.007 ms".
    const triple = output.match(
      /=\s*([\d.,]+)\s*ms[^\n]*?=\s*([\d.,]+)\s*ms[^\n]*?=\s*([\d.,]+)\s*ms/i
    )
    const unixSummary = output.match(
      /=\s*([\d.,]+)\/([\d.,]+)\/([\d.,]+)(?:\/[\d.,]+)?\s*ms/i
    )

    if (triple) {
      const min = Number.parseFloat(triple[1].replace(',', '.'))
      const avg = Number.parseFloat(triple[3].replace(',', '.'))
      const max = Number.parseFloat(triple[2].replace(',', '.'))
      if (Number.isFinite(avg)) {
        const received = Math.max(
          1,
          Math.round(expectedCount * (1 - (reportedLoss ?? 0) / 100))
        )
        for (let i = 0; i < received; i++) {
          samples.push(i === 0 ? min : i === received - 1 ? max : avg)
        }
      }
    } else if (unixSummary) {
      const min = Number.parseFloat(unixSummary[1].replace(',', '.'))
      const avg = Number.parseFloat(unixSummary[2].replace(',', '.'))
      const max = Number.parseFloat(unixSummary[3].replace(',', '.'))
      if (Number.isFinite(avg)) {
        const received = Math.max(
          1,
          Math.round(expectedCount * (1 - (reportedLoss ?? 0) / 100))
        )
        for (let i = 0; i < received; i++) {
          samples.push(i === 0 ? min : i === received - 1 ? max : avg)
        }
      }
    }
  }

  const received = samples.length
  const sent = expectedCount
  let loss = sent > 0 ? ((sent - received) / sent) * 100 : 0
  if (reportedLoss !== null) loss = reportedLoss

  return {
    samples,
    received,
    sent,
    loss: round(Math.min(100, Math.max(0, loss)))
  }
}

export async function pingTarget(options: PingOptions): Promise<PingResult> {
  const target = await resolveTarget(options.target)
  const count = Math.min(20, Math.max(1, Math.round(options.count ?? 4)))
  const timeoutMs = Math.min(10_000, Math.max(200, Math.round(options.timeoutMs ?? 1000)))

  const args: string[] =
    process.platform === 'win32'
      ? ['-n', String(count), '-w', String(timeoutMs), target.address]
      : process.platform === 'darwin'
        ? ['-c', String(count), '-W', String(timeoutMs), target.address]
        : [
            '-c',
            String(count),
            '-W',
            String(Math.max(1, Math.ceil(timeoutMs / 1000))),
            target.address
          ]

  const command =
    process.platform === 'win32'
      ? `ping -n ${count} ${target.address}`
      : `ping -c ${count} ${target.address}`

  const result = await runCommand('ping', args, count * Math.max(timeoutMs, 1000) + 8000)

  if (result.code === null && !result.timedOut) {
    throw new Error('The system ping utility could not be started.')
  }

  const parsed = parsePingOutput(result.stdout + '\n' + result.stderr, count)
  const avg =
    parsed.samples.length > 0
      ? round(parsed.samples.reduce((sum, value) => sum + value, 0) / parsed.samples.length)
      : null
  const min = parsed.samples.length > 0 ? round(Math.min(...parsed.samples)) : null
  const max = parsed.samples.length > 0 ? round(Math.max(...parsed.samples)) : null
  const jitter = meanAbsoluteJitter(parsed.samples)

  const samples: PingSample[] = Array.from({ length: count }, (_, index) => ({
    seq: index + 1,
    rtt: parsed.samples[index] ?? null
  }))

  if (parsed.samples.length === 0 && result.timedOut) {
    throw new Error('The ping request timed out. The target may be blocking ICMP.')
  }

  return {
    target,
    sent: parsed.sent,
    received: parsed.received,
    min,
    avg,
    max,
    jitter,
    loss: parsed.samples.length === 0 ? 100 : parsed.loss,
    samples,
    quality: qualityFromLatency(avg, parsed.samples.length === 0 ? 100 : parsed.loss),
    command
  }
}

export async function pingAddress(
  address: string,
  count: number,
  timeoutMs: number
): Promise<{ samples: number[]; avg: number | null; loss: number }> {
  const args: string[] =
    process.platform === 'win32'
      ? ['-n', String(count), '-w', String(timeoutMs), address]
      : process.platform === 'darwin'
        ? ['-c', String(count), '-W', String(timeoutMs), address]
        : [
            '-c',
            String(count),
            '-W',
            String(Math.max(1, Math.ceil(timeoutMs / 1000))),
            address
          ]

  const result = await runCommand(
    'ping',
    args,
    count * Math.max(timeoutMs, 1000) + 8000
  )
  const parsed = parsePingOutput(result.stdout + '\n' + result.stderr, count)
  const avg =
    parsed.samples.length > 0
      ? round(parsed.samples.reduce((sum, value) => sum + value, 0) / parsed.samples.length)
      : null

  return { samples: parsed.samples, avg, loss: parsed.samples.length === 0 ? 100 : parsed.loss }
}
