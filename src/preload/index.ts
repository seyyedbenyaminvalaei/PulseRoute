import { contextBridge, ipcRenderer } from 'electron'
import type { IpcResult } from '@shared/types'
import type { PulseApi } from '@shared/api'

async function invoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  const result = (await ipcRenderer.invoke(channel, ...args)) as IpcResult<T>
  if (!result || typeof result !== 'object' || !('ok' in result)) {
    throw new Error('Unexpected response from the desktop bridge.')
  }
  if (!result.ok) throw new Error(result.error)
  return result.data
}

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T): void => {
    callback(payload)
  }
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: PulseApi = {
  isDesktop: true,
  platform: process.platform,
  getAppInfo: () => invoke('app:info'),
  ping: (options) => invoke('net:ping', options),
  benchmarkDns: (options) => invoke('net:dns-benchmark', options),
  trace: (options) => invoke('net:trace', options),
  speedTest: (options) => invoke('net:speedtest', options),
  onDnsProgress: (callback) => subscribe('net:dns-progress', callback),
  onTraceProgress: (callback) => subscribe('net:trace-progress', callback),
  onSpeedProgress: (callback) => subscribe('net:speed-progress', callback),
  window: {
    minimize: () => ipcRenderer.invoke('win:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('win:toggle-maximize'),
    close: () => ipcRenderer.invoke('win:close'),
    isMaximized: () => ipcRenderer.invoke('win:is-maximized'),
    onMaximized: (callback) => subscribe('win:maximized', callback)
  }
}

contextBridge.exposeInMainWorld('pulse', api)
