import https from 'node:https'
import { meanAbsoluteJitter, qualityFromLatency, round } from './utils'
import type {
  SpeedPreset,
  SpeedProgress,
  SpeedResult,
  SpeedSample,
  SpeedServer
} from '@shared/types'

const SPEED_HOST = 'speed.cloudflare.com'
const USER_AGENT = 'PulseRoute/1.0 (desktop latency diagnostic)'

interface PresetConfig {
  downloadBytes: number
  downloadDurationMs: number
  uploadBytes: number
  latencySamples: number
}

const PRESETS: Record<SpeedPreset, PresetConfig> = {
  quick: {
    downloadBytes: 10_000_000,
    downloadDurationMs: 5000,
    uploadBytes: 6_000_000,
    latencySamples: 4
  },
  standard: {
    downloadBytes: 30_000_000,
    downloadDurationMs: 8000,
    uploadBytes: 12_000_000,
    latencySamples: 5
  },
  thorough: {
    downloadBytes: 60_000_000,
    downloadDurationMs: 12_000,
    uploadBytes: 24_000_000,
    latencySamples: 7
  }
}

function fetchServerMeta(): Promise<SpeedServer> {
  const fallback: SpeedServer = {
    ip: '—',
    colo: 'CF',
    city: 'Cloudflare edge',
    country: ''
  }

  return new Promise((resolve) => {
    const request = https.get(
      {
        hostname: SPEED_HOST,
        path: `/__down?bytes=1000&r=meta-${Math.random().toString(36).slice(2)}`,
        headers: { 'User-Agent': USER_AGENT, Accept: '*/*' },
        timeout: 6000
      },
      (response) => {
        const header = (name: string): string => {
          const value = response.headers[name]
          return typeof value === 'string' ? value : ''
        }
        const asnRaw = header('cf-meta-asn') || header('asn')
        const asn = Number.parseInt(asnRaw, 10)

        resolve({
          ip: header('cf-meta-ip') || header('cf-connecting-ip') || '—',
          colo: header('cf-meta-colo') || header('colo') || 'CF',
          city: header('cf-meta-city') || header('city') || 'Cloudflare edge',
          country: header('cf-meta-country') || header('country') || '',
          asn: Number.isFinite(asn) ? asn : undefined,
          organization: header('cf-meta-as-organization') || header('as-organization') || undefined
        })
        response.resume()
      }
    )

    request.on('timeout', () => {
      request.destroy()
      resolve(fallback)
    })
    request.on('error', () => resolve(fallback))
    request.on('close', () => {
      // Ensure the promise settles even when no response event fired.
      setTimeout(() => resolve(fallback), 50)
    })
  })
}

interface TransferResult {
  mbps: number
  samples: SpeedSample[]
  bytes: number
}

function measureDownload(
  bytes: number,
  durationMs: number,
  onProgress: (progress: {
    percent: number
    mbps: number
    sample?: SpeedSample
  }) => void
): Promise<TransferResult> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now()
    let totalBytes = 0
    let warmStart: number | null = null
    let warmBytes = 0
    let lastSampleAt = startedAt
    let lastSampleBytes = 0
    let settled = false
    const samples: SpeedSample[] = []

    const finish = (reason?: Error): void => {
      if (settled) return
      settled = true

      if (reason && totalBytes === 0) {
        reject(reason)
        return
      }

      const end = Date.now()
      const baseTime = warmStart ?? startedAt
      const baseBytes = warmStart === null ? 0 : warmBytes
      const seconds = Math.max(0.1, (end - baseTime) / 1000)
      const mbps = round(Math.max(0, ((totalBytes - baseBytes) * 8) / seconds / 1_000_000))

      if (samples.length === 0 && mbps > 0) {
        samples.push({ t: Math.max(1, end - startedAt), mbps })
      }

      resolve({
        mbps,
        samples,
        bytes: totalBytes
      })
    }

    const request = https.get(
      {
        hostname: SPEED_HOST,
        path: `/__down?bytes=${bytes}&r=${Math.random().toString(36).slice(2)}`,
        headers: {
          'User-Agent': USER_AGENT,
          Accept: '*/*',
          'Accept-Encoding': 'identity',
          'Cache-Control': 'no-cache'
        }
      },
      (response) => {
        if (response.statusCode && response.statusCode >= 400) {
          response.resume()
          finish(new Error(`Download endpoint returned HTTP ${response.statusCode}`))
          return
        }

        response.on('data', (chunk: Buffer) => {
          if (settled) return
          totalBytes += chunk.length
          const now = Date.now()
          const elapsed = now - startedAt

          if (elapsed >= 200 && warmStart === null) {
            warmStart = now
            warmBytes = totalBytes
            lastSampleAt = now
            lastSampleBytes = totalBytes
          }

          if (warmStart !== null && now - lastSampleAt >= 100) {
            const sampleMbps =
              ((totalBytes - lastSampleBytes) * 8) /
              ((now - lastSampleAt) / 1000) /
              1_000_000
            const sample: SpeedSample = {
              t: now - startedAt,
              mbps: round(Math.max(0.01, sampleMbps))
            }
            samples.push(sample)
            lastSampleAt = now
            lastSampleBytes = totalBytes

            const currentMbps = round(
              ((totalBytes - warmBytes) * 8) /
                Math.max(0.15, (now - warmStart) / 1000) /
                1_000_000
            )
            onProgress({
              percent: Math.min(99, (elapsed / durationMs) * 100),
              mbps: currentMbps,
              sample
            })
          }

          if (elapsed >= durationMs) {
            finish()
            response.destroy()
          }
        })

        response.on('end', () => finish())
        response.on('error', (error) => {
          if (!settled) finish(error)
        })
      }
    )

    request.setTimeout(20_000, () => {
      request.destroy(new Error('Download test timed out'))
    })
    request.on('error', (error) => finish(error))
  })
}

function measureUpload(
  bytes: number,
  onProgress: (progress: {
    percent: number
    mbps: number
    sample?: SpeedSample
  }) => void
): Promise<TransferResult> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now()
    let sent = 0
    let lastSampleAt = startedAt
    let lastSampleBytes = 0
    let flushedAt: number | null = null
    let responseReceived = false
    let settled = false
    const samples: SpeedSample[] = []
    const chunk = Buffer.alloc(64 * 1024, 0x51)

    const finish = (error?: Error): void => {
      if (settled) return
      settled = true

      if (error && !responseReceived) {
        reject(error)
        return
      }

      const end = flushedAt ?? Date.now()
      const seconds = Math.max(0.1, (end - startedAt) / 1000)
      const mbps = round(Math.max(0, (sent * 8) / seconds / 1_000_000))

      if (samples.length === 0 && mbps > 0) {
        samples.push({ t: Math.max(1, end - startedAt), mbps })
      }

      resolve({
        mbps,
        samples,
        bytes: sent
      })
    }

    const request = https.request(
      {
        hostname: SPEED_HOST,
        path: '/__up',
        method: 'POST',
        headers: {
          'User-Agent': USER_AGENT,
          'Content-Type': 'application/octet-stream',
          'Content-Length': bytes
        }
      },
      (response) => {
        if (response.statusCode && response.statusCode >= 400) {
          response.resume()
          finish(new Error(`Upload endpoint returned HTTP ${response.statusCode}`))
          return
        }
        responseReceived = true
        response.on('data', () => undefined)
        response.on('end', () => finish())
        response.on('error', (error) => finish(error))
      }
    )

    const writeNext = (): void => {
      while (sent < bytes) {
        const remaining = bytes - sent
        const slice = remaining >= chunk.length ? chunk : chunk.subarray(0, remaining)
        sent += slice.length
        const now = Date.now()

        if (now - lastSampleAt >= 100) {
          const sampleMbps =
            ((sent - lastSampleBytes) * 8) / ((now - lastSampleAt) / 1000) / 1_000_000
          const sample: SpeedSample = {
            t: now - startedAt,
            mbps: round(Math.max(0.01, sampleMbps))
          }
          samples.push(sample)
          lastSampleAt = now
          lastSampleBytes = sent
          onProgress({
            percent: Math.min(99, (sent / bytes) * 100),
            mbps: round((sent * 8) / ((now - startedAt) / 1000) / 1_000_000),
            sample
          })
        }

        const canContinue = request.write(slice)
        if (!canContinue) {
          request.once('drain', writeNext)
          return
        }
      }

      request.end()
    }

    request.on('finish', () => {
      flushedAt = Date.now()
      if (!responseReceived) {
        setTimeout(() => {
          if (!settled) finish()
        }, 2000)
      }
    })

    request.setTimeout(30_000, () => {
      request.destroy(new Error('Upload test timed out'))
    })
    request.on('error', (error) => finish(error))

    writeNext()
  })
}

async function measureLatency(samples: number): Promise<{
  ping: number
  jitter: number
  loss: number
}> {
  const values: number[] = []
  let failures = 0

  for (let index = 0; index < samples; index++) {
    const started = performance.now()
    try {
      const response = await fetch(
        `https://${SPEED_HOST}/__down?bytes=1000&r=${Math.random().toString(36).slice(2)}`,
        {
          headers: { 'User-Agent': USER_AGENT, 'Cache-Control': 'no-cache' },
          signal: AbortSignal.timeout(5000)
        }
      )
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      await response.arrayBuffer()
      values.push(performance.now() - started)
    } catch {
      failures += 1
    }
  }

  if (values.length === 0) {
    throw new Error('Could not reach the speed test server. Check your connection.')
  }

  const ping = round(values.reduce((sum, value) => sum + value, 0) / values.length)
  return {
    ping,
    jitter: meanAbsoluteJitter(values.map((value) => round(value))),
    loss: round((failures / samples) * 100)
  }
}

export async function runSpeedTest(
  preset: SpeedPreset,
  onProgress?: (progress: SpeedProgress) => void
): Promise<SpeedResult> {
  const config = PRESETS[preset] ?? PRESETS.standard
  const startedAt = Date.now()
  const progressBase = {
    ping: null as number | null,
    jitter: null as number | null,
    downloadMbps: 0,
    uploadMbps: 0,
    currentMbps: 0
  }

  onProgress?.({
    ...progressBase,
    phase: 'latency',
    percent: 2,
    message: 'Measuring edge latency…'
  })

  const [server, latency] = await Promise.all([
    fetchServerMeta(),
    measureLatency(config.latencySamples)
  ])

  onProgress?.({
    ...progressBase,
    phase: 'latency',
    percent: 10,
    ping: latency.ping,
    jitter: latency.jitter,
    message: 'Latency locked. Warming up the pipe…'
  })

  let download: TransferResult
  try {
    download = await measureDownload(
      config.downloadBytes,
      config.downloadDurationMs,
      (update) => {
        onProgress?.({
          ...progressBase,
          phase: 'download',
          percent: 10 + update.percent * 0.45,
          ping: latency.ping,
          jitter: latency.jitter,
          downloadMbps: update.mbps,
          currentMbps: update.mbps,
          sample: update.sample,
          message: 'Saturating downstream…'
        })
      }
    )
  } catch (error) {
    throw new Error(
      `Download test failed: ${error instanceof Error ? error.message : 'unknown error'}`
    )
  }

  onProgress?.({
    ...progressBase,
    phase: 'download',
    percent: 55,
    ping: latency.ping,
    jitter: latency.jitter,
    downloadMbps: download.mbps,
    currentMbps: download.mbps,
    message: 'Downstream locked. Flipping the pipe…'
  })

  let upload: TransferResult
  let uploadError: string | undefined
  try {
    upload = await measureUpload(config.uploadBytes, (update) => {
      onProgress?.({
        ...progressBase,
        phase: 'upload',
        percent: 55 + update.percent * 0.4,
        ping: latency.ping,
        jitter: latency.jitter,
        downloadMbps: download.mbps,
        uploadMbps: update.mbps,
        currentMbps: update.mbps,
        sample: update.sample,
        message: 'Measuring upstream…'
      })
    })
  } catch (error) {
    uploadError = error instanceof Error ? error.message : 'Upload test failed'
    upload = { mbps: 0, samples: [], bytes: 0 }
  }

  const result: SpeedResult = {
    downloadMbps: download.mbps,
    uploadMbps: upload.mbps,
    ping: latency.ping,
    jitter: latency.jitter,
    loss: latency.loss,
    server,
    downloadSamples: download.samples,
    uploadSamples: upload.samples,
    bytesDown: download.bytes,
    bytesUp: upload.bytes,
    startedAt,
    durationMs: Date.now() - startedAt,
    quality: qualityFromLatency(latency.ping, latency.loss),
    error: uploadError
  }

  onProgress?.({
    phase: 'done',
    percent: 100,
    ping: result.ping,
    jitter: result.jitter,
    downloadMbps: result.downloadMbps,
    uploadMbps: result.uploadMbps,
    currentMbps: 0,
    message: 'Speed test complete.'
  })

  return result
}
