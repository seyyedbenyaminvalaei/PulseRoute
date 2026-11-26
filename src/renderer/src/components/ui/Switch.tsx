import { cn } from '../../lib/utils'

interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  size?: 'sm' | 'md'
  label?: string
  className?: string
}

export function Switch({
  checked,
  onCheckedChange,
  disabled = false,
  size = 'sm',
  label,
  className
}: SwitchProps): JSX.Element {
  const isSm = size === 'sm'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full border transition-all duration-300 disabled:opacity-40',
        isSm ? 'h-[20px] w-[36px]' : 'h-[24px] w-[44px]',
        checked
          ? 'border-accent/30 bg-accent/90 shadow-[0_0_18px_-2px_rgba(198,244,50,0.45)]'
          : 'border-white/[0.1] bg-white/[0.07]',
        className
      )}
    >
      <span
        className={cn(
          'absolute rounded-full transition-all duration-300',
          isSm ? 'size-[14px]' : 'size-[18px]',
          checked
            ? isSm
              ? 'left-[18px] bg-[#0a0d04]'
              : 'left-[22px] bg-[#0a0d04]'
            : isSm
              ? 'left-[2px] bg-white/60'
              : 'left-[2px] bg-white/60'
        )}
      />
    </button>
  )
}
