import type { Language } from '@shared/types'
import { detectLanguage, tr } from './translations'

const LOCALES: Record<Language, string> = {
  en: 'en-US',
  tr: 'tr-TR'
}

let currentLanguage: Language = detectLanguage()

export function setRuntimeLanguage(language: Language): void {
  currentLanguage = language
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language
  }
}

export function getRuntimeLanguage(): Language {
  return currentLanguage
}

export function getLocale(language: Language = currentLanguage): string {
  return LOCALES[language]
}

export function interpolate(template: string, values?: Record<string, string | number>): string {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key]
    return value === undefined ? match : String(value)
  })
}

export function translate(
  language: Language,
  source: string,
  values?: Record<string, string | number>
): string {
  const template = language === 'tr' ? tr[source] ?? source : source
  return interpolate(template, values)
}

/** Translate using the app-wide current language for non-React helpers. */
export function t(source: string, values?: Record<string, string | number>): string {
  return translate(currentLanguage, source, values)
}

export { detectLanguage }
