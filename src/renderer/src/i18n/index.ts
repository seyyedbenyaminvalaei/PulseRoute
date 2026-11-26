import { useCallback } from 'react'
import { useAppStore } from '../store/useAppStore'
import { getLocale, translate } from './runtime'

export type Translator = (source: string, values?: Record<string, string | number>) => string

export function useI18n(): {
  t: Translator
  language: 'en' | 'tr'
  locale: string
} {
  const language = useAppStore((state) => state.settings.language)

  const t = useCallback<Translator>(
    (source, values) => translate(language, source, values),
    [language]
  )

  return { t, language, locale: getLocale(language) }
}
