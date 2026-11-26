import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useI18n } from '../../i18n'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  icon?: ReactNode
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const widths = {
  sm: 'max-w-[420px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[760px]'
}

export function Modal({
  open,
  onClose,
  title,
  description,
  icon,
  children,
  footer,
  size = 'md',
  className
}: ModalProps): JSX.Element {
  const { t } = useI18n()
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-black/65 backdrop-blur-[6px]"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative flex max-h-[85vh] w-full flex-col overflow-hidden rounded-[24px] border border-white/[0.09] bg-[#0b0e14] shadow-[0_50px_120px_-30px_rgba(0,0,0,0.9)]',
              widths[size],
              className
            )}
          >
            <div className="flex items-start gap-3.5 border-b border-white/[0.06] p-5">
              {icon && (
                <div className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl border border-accent/20 bg-accent/[0.08] text-accent">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-[18px] font-semibold tracking-[-0.02em] text-white">
                  {title}
                </h2>
                {description && (
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">{description}</p>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label={t('Close dialog')}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-dim transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
            {footer && (
              <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] bg-white/[0.015] p-4">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  icon?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  icon,
  children,
  footer
}: SheetProps): JSX.Element {
  const { t } = useI18n()
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-[5px]"
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[520px] flex-col border-l border-white/[0.08] bg-[#0a0d12] shadow-[-40px_0_120px_-30px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-start gap-3.5 border-b border-white/[0.06] p-6">
              {icon && (
                <div className="mt-0.5 grid size-11 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.04]">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-white">
                  {title}
                </h2>
                {description && (
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">{description}</p>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label={t('Close panel')}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-dim transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-6">{children}</div>
            {footer && (
              <div className="border-t border-white/[0.06] bg-white/[0.015] p-4">{footer}</div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
