import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface PageHeaderProps {
  eyebrow: string
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className
}: PageHeaderProps): JSX.Element {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-4', className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="h-[10px] w-[2px] rounded-full bg-accent shadow-[0_0_10px_rgba(198,244,50,0.8)]" />
          <span className="eyebrow">{eyebrow}</span>
        </div>
        <h1 className="mt-2.5 font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-white md:text-[32px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-[640px] text-[12.5px] leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}

interface SectionHeaderProps {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

export function SectionHeader({
  title,
  description,
  icon,
  action,
  className
}: SectionHeaderProps): JSX.Element {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-[9px] border border-white/[0.07] bg-white/[0.035] text-muted">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-[15.5px] font-semibold leading-tight tracking-[-0.02em] text-white">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
