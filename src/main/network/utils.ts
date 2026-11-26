import { spawn } from 'node:child_process'
import dns from 'node:dns/promises'
import net from 'node:net'
import type { TargetInfo } from '@shared/types'

export interface CommandResult {
  stdout: string
  stderr: string
  code: number | null
  timedOut: boolean
}

export function runCommand(
  file: string,
  args: string[],
  timeoutMs = 30_000
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    let stdout = ''
    let stderr = ''
    let timedOut = false
    let settled = false

    const child = spawn(file, args, {
      windowsHide: true,
      shell: false
    })

    const timer = setTimeout(() => {
      timedOut = true
      child.kill()
    }, timeoutMs)

    const finish = (code: number | null): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ stdout, stderr, code, timedOut })
    }

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString()
    })

    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString()
    })

    child.on('error', (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    })

    child.on('close', (code) => finish(code))
  })
}

export function normalizeHost(raw: string): { host: string; isIp: boolean } {
  let value = raw.trim()
  if (!value) throw new Error('Enter a target hostname or IP address.')

  // A raw IP should skip URL parsing so IPv6 literals stay intact.
  if (net.isIP(value) !== 0) {
    return { host: value, isIp: true }
  }

  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    value = `http://${value}`
  }

  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('That target does not look like a valid hostname or IP address.')
  }

  if (url.username || url.password) {
    throw new Error('Credentials are not allowed in the target address.')
  }

  let host = url.hostname.replace(/^\[|\]$/g, '')
  if (!host) throw new Error('A target hostname is required.')

  if (net.isIP(host) !== 0) {
    return { host, isIp: true }
  }

  host = host.replace(/\.$/, '')
  if (host.length > 253 || !/^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/i.test(host)) {
    throw new Error('That target does not look like a valid hostname or IP address.')
  }

  return { host, isIp: false }
}

export async function resolveTarget(raw: string): Promise<TargetInfo> {
  const { host, isIp } = normalizeHost(raw)

  if (isIp) {
    return {
      input: raw.trim(),
      hostname: host,
      address: host,
      family: net.isIPv6(host) ? 6 : 4,
      isIp: true
    }
  }

  let address: string
  let family: 4 | 6
  try {
    const lookup = await dns.lookup(host, { verbatim: false })
    address = lookup.address
    family = lookup.family === 6 ? 6 : 4
  } catch {
    throw new Error(`Could not resolve "${host}". Check the name and your connection.`)
  }

  return {
    input: raw.trim(),
    hostname: host,
    address,
    family,
    isIp: false
  }
}

export function round(value: number, digits = 1): number {
  const p = 10 ** digits
  return Math.round(value * p) / p
}

export function meanAbsoluteJitter(samples: number[]): number {
  if (samples.length < 2) return 0
  let total = 0
  for (let i = 1; i < samples.length; i++) {
    total += Math.abs(samples[i] - samples[i - 1])
  }
  return round(total / (samples.length - 1))
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function qualityFromLatency(
  avg: number | null,
  loss: number,
  timeouts = false
): 'excellent' | 'good' | 'fair' | 'poor' | 'unreachable' {
  if (avg === null) return 'unreachable'
  if (loss > 50) return 'poor'
  if (timeouts) return avg < 80 ? 'fair' : 'poor'
  if (avg <= 25 && loss < 2) return 'excellent'
  if (avg <= 60 && loss < 5) return 'good'
  if (avg <= 120 && loss < 15) return 'fair'
  return 'poor'
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}
