import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps): JSX.Element {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="relative mb-5 grid size-14 place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.035] text-muted">
        <div className="absolute inset-0 rounded-2xl bg-accent/[0.04] blur-xl" />
        {icon}
      </div>
      <h3 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-white">{title}</h3>
      <p className="mt-2 max-w-[340px] text-[12px] leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function RowSkeleton({ count = 4 }: { count?: number }): JSX.Element {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 rounded-xl border border-white/[0.04] bg-white/[0.018] px-4 py-3.5"
        >
          <div className="skeleton size-9 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-2.5 w-28" />
            <div className="skeleton h-2 w-16" />
          </div>
          <div className="skeleton h-6 w-14" />
          <div className="skeleton h-2 w-20" />
          <div className="skeleton h-6 w-9" />
        </div>
      ))}
    </div>
  )
}
