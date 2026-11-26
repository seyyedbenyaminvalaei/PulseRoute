import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ReactNode
  right?: ReactNode
  shellClassName?: string
}
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, icon, right, shellClassName, ...props },
  ref
) {
  return (
    <div
      className={cn(
        'group flex h-11 w-full items-center gap-2.5 rounded-[13px] border border-white/[0.08] bg-white/[0.035] px-3.5 transition-all duration-200 focus-within:border-accent/40 focus-within:bg-white/[0.05] focus-within:shadow-[0_0_0_3px_rgba(198,244,50,0.07)]',
        shellClassName
      )}
    >
      {icon && <span className="shrink-0 text-muted transition-colors group-focus-within:text-accent">{icon}</span>}
      <input
        ref={ref}
        className={cn(
          'min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-dim',
          className
        )}
        {...props}
      />
      {right}
    </div>
  )
})

export function Label({
  children,
  hint,
  htmlFor,
  className
}: {
  children: ReactNode
  hint?: string
  htmlFor?: string
  className?: string
}): JSX.Element {
  return (
    <div className={cn('mb-2 flex items-baseline justify-between gap-3', className)}>
      <label htmlFor={htmlFor} className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        {children}
      </label>
      {hint && <span className="text-[11px] text-dim">{hint}</span>}
    </div>
  )
}
