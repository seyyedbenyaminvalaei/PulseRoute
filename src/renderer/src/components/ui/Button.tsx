import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger'
type Size = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-[#0a0d04] hover:bg-accent-strong shadow-[0_10px_35px_-12px_rgba(198,244,50,0.55)] hover:shadow-[0_14px_45px_-12px_rgba(198,244,50,0.65)]',
  secondary:
    'bg-white/[0.045] text-white/90 border border-white/[0.09] hover:bg-white/[0.075] hover:border-white/[0.14]',
  ghost: 'text-muted hover:text-white hover:bg-white/[0.05]',
  outline:
    'border border-white/[0.1] text-white/85 hover:border-accent/40 hover:text-accent hover:bg-accent/[0.05]',
  danger:
    'border border-danger/20 bg-danger/[0.08] text-danger hover:bg-danger/[0.14] hover:border-danger/30'
}

const sizes: Record<Size, string> = {
  sm: 'h-8 rounded-lg px-3 text-[12px] gap-1.5',
  md: 'h-10 rounded-[12px] px-4 text-[13px] gap-2',
  lg: 'h-12 rounded-[14px] px-5 text-[14px] gap-2.5',
  icon: 'size-9 rounded-[11px]'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = 'secondary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    children,
    disabled,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium tracking-[-0.01em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-45',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
})
