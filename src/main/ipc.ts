import { app, BrowserWindow, ipcMain, shell } from 'electron'
import type {
  DnsBenchmarkOptions,
  IpcResult,
  PingOptions,
  SpeedPreset,
  TraceOptions
} from '@shared/types'
import { errorMessage } from '../main/network/utils'
import { pingTarget } from '../main/network/ping'
import { benchmarkDns } from '../main/network/dns'
import { traceRoute } from '../main/network/traceroute'
import { runSpeedTest } from '../main/network/speedtest'

function register<T>(
  channel: string,
  handler: (event: Electron.IpcMainInvokeEvent, args: unknown) => Promise<T>
): void {
  ipcMain.handle(channel, async (event, args): Promise<IpcResult<T>> => {
    try {
      return { ok: true, data: await handler(event, args) }
    } catch (error) {
      return { ok: false, error: errorMessage(error) }
    }
  })
}

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function safeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.slice(0, 253) : fallback
}

function safeNumber(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

function sanitizeResolvers(value: unknown): DnsBenchmarkOptions['customResolvers'] {
  if (!Array.isArray(value)) return []
  return value
    .slice(0, 10)
    .map((entry) => {
      const item = asObject(entry)
      const primary = safeString(item.primary).trim()
      if (!primary) return null
      return {
        id: safeString(item.id) || `custom-${Math.random().toString(36).slice(2, 8)}`,
        name: safeString(item.name) || 'Custom resolver',
        primary,
        secondary: safeString(item.secondary).trim() || undefined,
        color: safeString(item.color) || '#C6F432',
        icon: 'custom' as const,
        tag: safeString(item.tag) || primary,
        note: 'Custom resolver'
      }
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
}

export function registerIpc(): void {
  register('net:ping', async (_event, payload) => {
    const options = asObject(payload)
    const target = safeString(options.target)
    if (!target.trim()) throw new Error('Enter a target hostname or IP address.')
    return pingTarget({
      target,
      count: safeNumber(options.count, 4, 1, 20),
      timeoutMs: safeNumber(options.timeoutMs, 1000, 200, 10_000)
    } satisfies PingOptions)
  })

  register('net:dns-benchmark', async (event, payload) => {
    const options = asObject(payload)
    const target = safeString(options.target)
    if (!target.trim()) throw new Error('Enter a target hostname or IP address.')

    return benchmarkDns(
      {
        target,
        pingCount: safeNumber(options.pingCount, 3, 1, 10),
        timeoutMs: safeNumber(options.timeoutMs, 900, 300, 5000),
        customResolvers: sanitizeResolvers(options.customResolvers)
      },
      (progress) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send('net:dns-progress', progress)
        }
      }
    )
  })

  register('net:trace', async (event, payload) => {
    const options = asObject(payload)
    const target = safeString(options.target)
    if (!target.trim()) throw new Error('Enter a target hostname or IP address.')

    return traceRoute(
      {
        target,
        maxHops: safeNumber(options.maxHops, 20, 3, 30),
        timeoutMs: safeNumber(options.timeoutMs, 900, 300, 5000)
      } satisfies TraceOptions,
      (progress) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send('net:trace-progress', progress)
        }
      }
    )
  })

  register('net:speedtest', async (event, payload) => {
    const options = asObject(payload)
    const requested = safeString(options.preset, 'standard')
    const preset: SpeedPreset =
      requested === 'quick' || requested === 'thorough' ? requested : 'standard'

    return runSpeedTest(preset satisfies SpeedPreset, (progress) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('net:speed-progress', progress)
      }
    })
  })

  register('app:info', async () => {
    return {
      version: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      electron: process.versions.electron ?? '',
      chrome: process.versions.chrome ?? '',
      node: process.versions.node ?? ''
    }
  })

  ipcMain.handle('app:open-external', async (_event, url: unknown) => {
    if (typeof url === 'string' && /^https:\/\//i.test(url)) {
      await shell.openExternal(url)
    }
    return { ok: true }
  })

  ipcMain.handle('win:minimize', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })

  ipcMain.handle('win:toggle-maximize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return false
    if (window.isMaximized()) window.unmaximize()
    else window.maximize()
    return window.isMaximized()
  })

  ipcMain.handle('win:close', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })

  ipcMain.handle('win:is-maximized', (event) => {
    return BrowserWindow.fromWebContents(event.sender)?.isMaximized() ?? false
  })
}
