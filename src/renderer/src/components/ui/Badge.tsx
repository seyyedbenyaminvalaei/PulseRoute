import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

type Tone = 'neutral' | 'accent' | 'mint' | 'cyan' | 'warning' | 'danger' | 'violet' | 'custom'
type Size = 'sm' | 'md'

const tones: Record<Exclude<Tone, 'custom'>, string> = {
  neutral: 'border-white/[0.09] bg-white/[0.045] text-white/70',
  accent: 'border-accent/20 bg-accent/[0.09] text-accent',
  mint: 'border-mint/20 bg-mint/[0.09] text-mint',
  cyan: 'border-cyan/20 bg-cyan/[0.09] text-cyan',
  warning: 'border-warning/20 bg-warning/[0.09] text-warning',
  danger: 'border-danger/20 bg-danger/[0.09] text-danger',
  violet: 'border-violet/20 bg-violet/[0.09] text-violet'
}

const dotTones: Record<Exclude<Tone, 'custom'>, string> = {
  neutral: 'bg-white/40',
  accent: 'bg-accent',
  mint: 'bg-mint',
  cyan: 'bg-cyan',
  warning: 'bg-warning',
  danger: 'bg-danger',
  violet: 'bg-violet'
}

export interface BadgeProps {
  children: ReactNode
  tone?: Tone
  dot?: boolean
  size?: Size
  className?: string
  style?: React.CSSProperties
}

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  size = 'sm',
  className,
  style
}: BadgeProps): JSX.Element {
  return (
    <span
      style={style}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        size === 'sm' ? 'px-2.5 py-[3px] text-[10px]' : 'px-3 py-1 text-[11px]',
        tone === 'custom' ? 'border-white/[0.1] bg-white/[0.05] text-white/75' : tones[tone],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'size-1.5 rounded-full',
            tone === 'custom' ? 'bg-white/50' : dotTones[tone]
          )}
        />
      )}
      {children}
    </span>
  )
}
