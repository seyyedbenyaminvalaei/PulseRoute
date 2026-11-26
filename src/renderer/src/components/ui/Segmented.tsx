import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface SegmentedOption {
  value: string
  label: string
  icon?: ReactNode
}

interface SegmentedProps {
  value: string
  onChange: (value: string) => void
  options: SegmentedOption[]
  size?: 'sm' | 'md'
  className?: string
}

export function Segmented({
  value,
  onChange,
  options,
  size = 'sm',
  className
}: SegmentedProps): JSX.Element {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-0.5 rounded-[11px] border border-white/[0.07] bg-white/[0.03] p-0.5',
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-[8px] font-medium transition-all duration-200',
              size === 'sm' ? 'h-7 px-2.5 text-[11px]' : 'h-9 px-3.5 text-[12px]',
              active
                ? 'bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'text-muted hover:text-white/80'
            )}
          >
            {option.icon}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
