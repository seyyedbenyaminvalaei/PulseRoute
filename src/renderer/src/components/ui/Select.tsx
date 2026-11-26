import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useI18n } from '../../i18n'

export interface SelectOption {
  value: string
  label: ReactNode
  description?: ReactNode
  disabled?: boolean
}

interface SelectPlacement {
  left: number
  width: number
  top?: number
  bottom?: number
  maxHeight: number
  openUp: boolean
}

export interface SelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  className?: string
  menuClassName?: string
  id?: string
  ariaLabel?: string
}

export function Select({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className,
  menuClassName,
  id,
  ariaLabel
}: SelectProps): JSX.Element {
  const { t } = useI18n()
  const reactId = useId()
  const listboxId = `select-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const triggerId = id ?? `${listboxId}-trigger`
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [placement, setPlacement] = useState<SelectPlacement | null>(null)

  const selectedIndex = options.findIndex((option) => option.value === value)
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined
  const activeOption = activeIndex >= 0 ? options[activeIndex] : undefined

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    setPlacement(null)
    if (restoreFocus) {
      const trigger = triggerRef.current
      trigger?.focus({ preventScroll: true })
      window.requestAnimationFrame(() => trigger?.focus({ preventScroll: true }))
    }
  }, [])

  const openMenu = useCallback(() => {
    if (disabled) return
    const initialIndex = options.findIndex((option) => option.value === value)
    setActiveIndex(initialIndex >= 0 ? initialIndex : 0)
    setOpen(true)
  }, [disabled, options, value])

  const toggleMenu = useCallback(() => {
    if (open) close()
    else openMenu()
  }, [close, open, openMenu])

  const selectOption = useCallback(
    (option: SelectOption) => {
      if (option.disabled) return
      onChange(option.value)
      close(true)
    },
    [close, onChange]
  )

  useLayoutEffect(() => {
    if (!open) return

    const updatePlacement = (): void => {
      const trigger = triggerRef.current
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const width = Math.min(
        window.innerWidth - 16,
        Math.max(168, Math.round(rect.width))
      )
      const left = Math.min(
        Math.max(8, rect.left),
        Math.max(8, window.innerWidth - width - 8)
      )
      const spaceBelow = window.innerHeight - rect.bottom - 16
      const spaceAbove = rect.top - 16
      const openUp = spaceBelow < 190 && spaceAbove > spaceBelow
      const maxHeight = Math.min(
        options.length * 34 + 10,
        Math.max(120, openUp ? spaceAbove : spaceBelow)
      )

      setPlacement({
        left,
        width,
        top: openUp ? undefined : rect.bottom + 7,
        bottom: openUp ? window.innerHeight - rect.top + 7 : undefined,
        maxHeight,
        openUp
      })
    }

    updatePlacement()
    window.addEventListener('resize', updatePlacement)
    window.addEventListener('scroll', updatePlacement, true)
    return () => {
      window.removeEventListener('resize', updatePlacement)
      window.removeEventListener('scroll', updatePlacement, true)
    }
  }, [open, options.length])

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return
      }
      close()
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [close, open])

  useEffect(() => {
    if (!open) return
    const active = menuRef.current?.querySelector<HTMLElement>(
      `[data-select-index="${activeIndex}"]`
    )
    active?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (disabled) return

    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        openMenu()
      }
      return
    }

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault()
        setActiveIndex((index) =>
          options.length === 0 ? -1 : (Math.max(-1, index) + 1) % options.length
        )
        break
      }
      case 'ArrowUp': {
        event.preventDefault()
        setActiveIndex((index) =>
          options.length === 0
            ? -1
            : (index <= 0 ? options.length : index) - 1
        )
        break
      }
      case 'Home': {
        event.preventDefault()
        setActiveIndex(0)
        break
      }
      case 'End': {
        event.preventDefault()
        setActiveIndex(options.length - 1)
        break
      }
      case 'Enter':
      case ' ': {
        event.preventDefault()
        if (activeOption) selectOption(activeOption)
        break
      }
      case 'Escape': {
        event.preventDefault()
        event.stopPropagation()
        close(true)
        break
      }
      case 'Tab': {
        close()
        break
      }
      default:
        break
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
        }
        disabled={disabled}
        onClick={toggleMenu}
        onKeyDown={handleKeyDown}
        className={cn(
          'group flex h-11 w-full items-center justify-between gap-2 rounded-[13px] border border-white/[0.08] bg-white/[0.035] pl-3.5 pr-3 text-left text-[13px] font-normal text-white/85 outline-none transition-all duration-200',
          'hover:border-white/[0.12] hover:bg-white/[0.05]',
          'focus-visible:border-accent/40 focus-visible:bg-white/[0.05] focus-visible:shadow-[0_0_0_3px_rgba(198,244,50,0.07)]',
          open && 'border-accent/40 bg-white/[0.05] shadow-[0_0_0_3px_rgba(198,244,50,0.07)]',
          disabled && 'pointer-events-none opacity-45',
          className
        )}
      >
        <span
          className={cn(
            'min-w-0 flex-1 truncate',
            selectedOption ? 'text-white/85' : 'text-dim'
          )}
        >
          {selectedOption?.label ?? placeholder ?? t('Select…')}
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-dim transition-transform duration-200 group-hover:text-white/55',
            open && 'rotate-180 text-accent/80'
          )}
        />
      </button>

      {createPortal(
        open && placement ? (
          <div
            className="fixed z-[200]"
            style={{
              left: placement.left,
              width: placement.width,
              top: placement.top,
              bottom: placement.bottom,
              maxHeight: placement.maxHeight
            }}
          >
            <motion.div
              initial={{
                opacity: 0,
                y: placement.openUp ? 5 : -5,
                scale: 0.985
              }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              style={{ maxHeight: placement.maxHeight }}
              className={cn(
                'flex flex-col overflow-hidden rounded-[14px] border border-white/[0.09] bg-[#0b0e14]/98 p-1 shadow-[0_26px_70px_-18px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.055)] backdrop-blur-xl',
                menuClassName
              )}
            >
              <div
                ref={menuRef}
                id={listboxId}
                role="listbox"
                aria-labelledby={ariaLabel ? undefined : triggerId}
                aria-label={ariaLabel}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              >
                {options.length === 0 && (
                  <div className="px-3 py-3 text-[11px] text-dim">{t('No options available')}</div>
                )}
                {options.map((option, index) => {
                  const selected = option.value === value
                  const active = index === activeIndex
                  return (
                    <button
                      key={option.value}
                      type="button"
                      id={`${listboxId}-option-${index}`}
                      role="option"
                      aria-selected={selected}
                      aria-disabled={option.disabled || undefined}
                      tabIndex={-1}
                      disabled={option.disabled}
                      data-select-index={index}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => selectOption(option)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-left transition-colors duration-100',
                        active ? 'bg-white/[0.075]' : 'hover:bg-white/[0.045]',
                        selected ? 'text-accent' : 'text-white/72',
                        option.disabled && 'cursor-not-allowed opacity-35'
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-medium leading-tight">
                          {option.label}
                        </span>
                        {option.description && (
                          <span className="mt-0.5 block truncate text-[9.5px] font-normal leading-tight text-dim">
                            {option.description}
                          </span>
                        )}
                      </span>
                      <span className="grid size-4 shrink-0 place-items-center">
                        {selected && <Check className="size-3.5 text-accent" strokeWidth={2.5} />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </motion.div>
          </div>
        ) : null,
        document.body
      )}
    </>
  )
}
