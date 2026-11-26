import { useEffect, useState } from 'react'
import { Plus, Server } from 'lucide-react'
import type { CustomResolver } from '@shared/types'
import { RESOLVER_COLORS } from '@shared/resolvers'
import { randomId } from '../../lib/utils'
import { useI18n } from '../../i18n'
import { Button } from '../ui/Button'
import { Input, Label } from '../ui/Input'
import { Modal } from '../ui/Modal'

interface AddResolverModalProps {
  open: boolean
  onClose: () => void
  onSave: (resolver: CustomResolver) => void
  existingCount: number
}

function isValidIpv4(value: string): boolean {
  const parts = value.split('.')
  if (parts.length !== 4) return false
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false
    const numeric = Number(part)
    return numeric >= 0 && numeric <= 255 && String(numeric) === part.replace(/^0+(?=\d)/, '')
  })
}

function isValidIpv6(value: string): boolean {
  if (!value.includes(':') || !/^[0-9a-f:]+$/i.test(value)) return false
  return value.split(':').length >= 3 && value.split(':').length <= 9
}

function isValidIp(value: string): boolean {
  return isValidIpv4(value) || isValidIpv6(value)
}

export function AddResolverModal({
  open,
  onClose,
  onSave,
  existingCount
}: AddResolverModalProps): JSX.Element {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [primary, setPrimary] = useState('')
  const [secondary, setSecondary] = useState('')
  const [color, setColor] = useState(RESOLVER_COLORS[0])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName('')
    setPrimary('')
    setSecondary('')
    setError(null)
    setColor(RESOLVER_COLORS[existingCount % RESOLVER_COLORS.length])
  }, [open, existingCount])

  const submit = (): void => {
    const trimmedName = name.trim()
    const trimmedPrimary = primary.trim()
    const trimmedSecondary = secondary.trim()

    if (!trimmedName) {
      setError(t('Give the resolver a name so you can recognize it later.'))
      return
    }
    if (!isValidIp(trimmedPrimary)) {
      setError(t('The primary server must be a valid IPv4 or IPv6 address.'))
      return
    }
    if (trimmedSecondary && !isValidIp(trimmedSecondary)) {
      setError(t('The secondary server must be a valid IP address, or left blank.'))
      return
    }

    onSave({
      id: `custom-${randomId()}`,
      name: trimmedName.slice(0, 40),
      tag: 'Custom',
      primary: trimmedPrimary,
      secondary: trimmedSecondary || undefined,
      color,
      icon: 'custom',
      note: 'Custom resolver saved locally'
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Add a custom resolver')}
      description={t('Benchmark a private DNS, AdGuard Home, Pi-hole, or your ISP’s resolver alongside the built-in list.')}
      icon={<Server className="size-4.5" />}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button variant="primary" size="sm" onClick={submit} leftIcon={<Plus className="size-3.5" />}>
            {t('Save resolver')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Label htmlFor="resolver-name">{t('Label')}</Label>
          <Input
            id="resolver-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('Home Pi-hole')}
            autoFocus
            maxLength={40}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="resolver-primary" hint={t('Required')}>
              {t('Primary IP')}
            </Label>
            <Input
              id="resolver-primary"
              value={primary}
              onChange={(event) => setPrimary(event.target.value)}
              placeholder="10.0.0.53"
              spellCheck={false}
              icon={<Server className="size-3.5" />}
            />
          </div>
          <div>
            <Label htmlFor="resolver-secondary" hint={t('Optional')}>
              {t('Secondary IP')}
            </Label>
            <Input
              id="resolver-secondary"
              value={secondary}
              onChange={(event) => setSecondary(event.target.value)}
              placeholder="1.1.1.1"
              spellCheck={false}
            />
          </div>
        </div>

        <div>
          <Label>{t('Accent color')}</Label>
          <div className="flex items-center gap-2.5">
            {RESOLVER_COLORS.map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => setColor(tone)}
                aria-label={t('Use color {color}', { color: tone })}
                className="grid size-8 place-items-center rounded-full border transition-transform hover:scale-105"
                style={{
                  borderColor: color === tone ? tone : 'rgba(255,255,255,0.08)',
                  backgroundColor: `${tone}14`
                }}
              >
                <span className="size-3 rounded-full" style={{ backgroundColor: tone }} />
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-danger/20 bg-danger/[0.06] px-3.5 py-2.5 text-[11px] text-danger">
            {error}
          </div>
        )}

        <p className="text-[10.5px] leading-relaxed text-dim">
          {t('Resolvers are contacted directly over UDP by this machine. Nothing is uploaded or shared. Custom entries are stored locally and included in every benchmark.')}
        </p>
      </div>
    </Modal>
  )
}
