import type { PulseApi } from '@shared/api'
import { mockApi } from './mock'

export const bridge: PulseApi = window.pulse ?? mockApi
export const isDesktop = Boolean(window.pulse?.isDesktop)
export const isDemo = !isDesktop
