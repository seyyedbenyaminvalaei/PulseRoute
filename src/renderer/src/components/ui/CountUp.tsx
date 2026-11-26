import { useEffect, useRef, useState } from 'react'
import { animate } from 'framer-motion'

interface CountUpProps {
  value: number
  format?: (value: number) => string
  duration?: number
  className?: string
}

export function CountUp({
  value,
  format = (current) => Math.round(current).toString(),
  duration = 0.7,
  className
}: CountUpProps): JSX.Element {
  const [display, setDisplay] = useState(value)
  const previous = useRef(0)

  useEffect(() => {
    if (!Number.isFinite(value)) {
      setDisplay(0)
      return
    }
    const from = previous.current
    previous.current = value
    if (value === from) {
      setDisplay(value)
      return
    }
    const controls = animate(from, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest)
    })
    return () => controls.stop()
  }, [value, duration])

  return <span className={className}>{format(display)}</span>
}
