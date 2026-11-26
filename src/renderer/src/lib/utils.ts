import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { RouteQuality } from '@shared/types'
import { getLocale, t } from '../i18n/runtime'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function formatMs(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return `${Number(value).toFixed(value < 10 ? digits : 0)}`
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat(getLocale(), {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0
  }).format(value)
}

export function formatMbps(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) return '—'
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10_000 ? 1 : 2)} Gbps`
  return `${value.toFixed(value >= 100 ? 0 : 1)} Mbps`
}

export function mbpsValue(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) return '0'
  return value >= 100 ? value.toFixed(0) : value.toFixed(1)
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB'
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)} GB`
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(0)} MB`
  return `${(bytes / 1000).toFixed(0)} KB`
}

export function formatDuration(ms: number | null | undefined): string {
  if (!ms || !Number.isFinite(ms)) return '—'
  if (ms < 1000) return `${Math.round(ms)} ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`
  return `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`
}

export function timeAgo(timestamp: number, now = Date.now()): string {
  if (!timestamp) return t('Never')
  const diff = Math.max(0, now - timestamp)
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return t('Just now')
  if (minutes < 60) return t('{count}m ago', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('{count}h ago', { count: hours })
  const days = Math.floor(hours / 24)
  if (days < 7) return t('{count}d ago', { count: days })
  return new Date(timestamp).toLocaleDateString(getLocale(), {
    month: 'short',
    day: 'numeric'
  })
}

export function formatClock(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(getLocale(), {
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleString(getLocale(), {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function hostLabel(input: string): string {
  return input
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/^www\./i, '')
}

export function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
}

export const QUALITY_META: Record<
  RouteQuality,
  { label: string; text: string; bg: string; border: string; dot: string; hex: string }
> = {
  excellent: {
    label: 'Excellent',
    text: 'text-accent',
    bg: 'bg-accent/10',
    border: 'border-accent/20',
    dot: 'bg-accent',
    hex: '#c6f432'
  },
  good: {
    label: 'Stable',
    text: 'text-mint',
    bg: 'bg-mint/10',
    border: 'border-mint/20',
    dot: 'bg-mint',
    hex: '#5eead4'
  },
  fair: {
    label: 'Fair',
    text: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/20',
    dot: 'bg-warning',
    hex: '#fbbf24'
  },
  poor: {
    label: 'Poor',
    text: 'text-danger',
    bg: 'bg-danger/10',
    border: 'border-danger/20',
    dot: 'bg-danger',
    hex: '#ff6464'
  },
  unreachable: {
    label: 'Unreachable',
    text: 'text-dim',
    bg: 'bg-white/[0.04]',
    border: 'border-white/[0.08]',
    dot: 'bg-dim',
    hex: '#5c6476'
  }
}

export function scoreTone(score: number): { text: string; bar: string; hex: string } {
  if (score >= 85) return { text: 'text-accent', bar: 'bg-accent', hex: '#c6f432' }
  if (score >= 70) return { text: 'text-mint', bar: 'bg-mint', hex: '#5eead4' }
  if (score >= 50) return { text: 'text-warning', bar: 'bg-warning', hex: '#fbbf24' }
  return { text: 'text-danger', bar: 'bg-danger', hex: '#ff6464' }
}

export function latencyTone(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return 'text-dim'
  if (ms <= 25) return 'text-accent'
  if (ms <= 60) return 'text-mint'
  if (ms <= 120) return 'text-warning'
  return 'text-danger'
}

export function lossTone(loss: number | null | undefined): string {
  if (loss === null || loss === undefined) return 'text-dim'
  if (loss <= 0.5) return 'text-accent'
  if (loss <= 3) return 'text-mint'
  if (loss <= 10) return 'text-warning'
  return 'text-danger'
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

export function shortIp(ip: string | null | undefined, max = 18): string {
  if (!ip) return 'No reply'
  return ip.length > max ? `${ip.slice(0, max - 1)}…` : ip
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.focus()
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      return ok
    } catch {
      return false
    }
  }
}
