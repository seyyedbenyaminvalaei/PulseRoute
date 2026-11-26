import { useId } from 'react'
import { cn } from '../../lib/utils'
import { useI18n } from '../../i18n'

export function BrandMark({
  size = 40,
  className
}: {
  size?: number
  className?: string
}): JSX.Element {
  const gradientId = useId()
  const glowId = useId()
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={cn('block shrink-0', className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={gradientId} x1="8" y1="40" x2="56" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C6F432" />
          <stop offset="1" stopColor="#5EEAD4" />
        </linearGradient>
        <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0A0C11" />
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="62.5"
        rx="15.25"
        fill="none"
        stroke="rgba(255,255,255,0.09)"
        strokeWidth="1.5"
      />
      <path
        d="M10.5 36.5h8.4l4.3-12.1 6.9 22.2 5.5-16.2 3.9 6.1h14"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${glowId})`}
      />
      <circle cx="10.5" cy="36.5" r="2.6" fill="#C6F432" />
      <circle cx="53.5" cy="36.5" r="3.1" fill="#5EEAD4" />
      <circle cx="53.5" cy="36.5" r="6.4" fill="#5EEAD4" opacity="0.14" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }): JSX.Element {
  const { t } = useI18n()
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <span className="font-display text-[17px] font-semibold leading-none tracking-[-0.035em] text-white">
        Pulse<span className="text-accent">Route</span>
      </span>
      <span className="mt-1 text-[8.5px] font-semibold uppercase tracking-[0.26em] text-white/32">
        {t('Latency intelligence')}
      </span>
    </div>
  )
}
