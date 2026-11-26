import { useEffect, useState } from 'react'
import {
  Activity,
  Database,
  Eraser,
  Gauge,
  Info,
  Minus,
  Network,
  Plus,
  Radar,
  RefreshCcw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2
} from 'lucide-react'
import { toast } from 'sonner'
import type { AppInfo, CustomResolver, Language, SpeedPreset } from '@shared/types'
import { bridge, isDesktop } from '../bridge'
import { DEFAULT_SETTINGS, useAppStore } from '../store/useAppStore'
import { cn } from '../lib/utils'
import { MAX_HOP_OPTIONS, TIMEOUT_OPTIONS } from '@shared/network-options'
import { useI18n } from '../i18n'
import { languages } from '../i18n/translations'
import { setRuntimeLanguage } from '../i18n/runtime'
import { PageHeader, SectionHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Switch } from '../components/ui/Switch'
import { Select } from '../components/ui/Select'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { BrandMark, Wordmark } from '../components/brand/Logo'
import { ResolverGlyph } from '../components/brand/Glyphs'
import { AddResolverModal } from '../components/dns/AddResolverModal'

function Stepper({
  value,
  min,
  max,
  onChange
}: {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}): JSX.Element {
  const { t } = useI18n()
  return (
    <div className="flex h-8 items-center overflow-hidden rounded-lg border border-white/[0.08] bg-white/[0.03]">
      <button
        type="button"
        aria-label={t('Decrease')}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="grid size-8 place-items-center text-muted transition-colors hover:bg-white/[0.05] hover:text-white disabled:opacity-25"
      >
        <Minus className="size-3" />
      </button>
      <span className="num w-10 text-center text-[11px] text-white/85">{value}</span>
      <button
        type="button"
        aria-label={t('Increase')}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="grid size-8 place-items-center text-muted transition-colors hover:bg-white/[0.05] hover:text-white disabled:opacity-25"
      >
        <Plus className="size-3" />
      </button>
    </div>
  )
}

function SettingRow({
  title,
  description,
  children,
  last = false
}: {
  title: string
  description: string
  children: React.ReactNode
  last?: boolean
}): JSX.Element {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between',
        !last && 'border-b border-white/[0.045]'
      )}
    >
      <div className="min-w-0 pr-4">
        <div className="text-[11.5px] font-medium text-white/80">{title}</div>
        <p className="mt-0.5 text-[10px] leading-relaxed text-dim">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

const PRESET_CARDS: Array<{
  value: SpeedPreset
  label: string
  detail: string
  data: string
}> = [
  { value: 'quick', label: 'Quick', detail: '~5 s', data: '10 / 6 MB' },
  { value: 'standard', label: 'Standard', detail: '~8 s', data: '30 / 12 MB' },
  { value: 'thorough', label: 'Thorough', detail: '~12 s', data: '60 / 24 MB' }
]

export function SettingsPage(): JSX.Element {
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const customResolvers = useAppStore((state) => state.customResolvers)
  const removeCustomResolver = useAppStore((state) => state.removeCustomResolver)
  const addCustomResolver = useAppStore((state) => state.addCustomResolver)
  const { t } = useI18n()
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  useEffect(() => {
    void bridge.getAppInfo().then(setAppInfo).catch(() => undefined)
  }, [])

  const saveResolver = (resolver: CustomResolver): void => {
    addCustomResolver(resolver)
    setAddOpen(false)
    toast.success(t('Resolver saved'), {
      description: t('It will be included in the next DNS benchmark.')
    })
  }

  const resetAll = (): void => {
    useAppStore.setState({
      target: 'cloudflare.com',
      settings: { ...DEFAULT_SETTINGS },
      customResolvers: [],
      history: [],
      scan: null,
      trace: null,
      speed: null,
      page: 'dashboard'
    })
    setResetOpen(false)
    setRuntimeLanguage(DEFAULT_SETTINGS.language)
    toast.success(t('PulseRoute reset'), {
      description: t('Local settings and history were cleared.')
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('Preferences')}
        title={t('Settings')}
        description={t('Tune scan behavior, speed test depth, and local resolver entries. Everything is stored on this machine.')}
        actions={
          <Badge tone={isDesktop ? 'mint' : 'violet'} dot>
            {isDesktop ? t('Desktop runtime') : t('Demo preview')}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="panel p-5 xl:col-span-7">
          <SectionHeader
            title={t('Scan defaults')}
            description={t('Applied to target pings and DNS benchmarks.')}
            icon={<Radar className="size-4" />}
          />
          <div className="mt-3">
            <SettingRow
              title={t('Ping samples')}
              description={t('How many ICMP probes each target and resolver receives.')}
            >
              <Stepper
                value={settings.pingCount}
                min={1}
                max={10}
                onChange={(value) => updateSettings({ pingCount: value })}
              />
            </SettingRow>
            <SettingRow
              title={t('Probe timeout')}
              description={t('How long to wait for each reply before counting it as filtered.')}
            >
              <Select
                value={String(settings.timeoutMs)}
                onChange={(value) => updateSettings({ timeoutMs: Number(value) })}
                options={TIMEOUT_OPTIONS.map((value) => ({
                  value: String(value),
                  label: `${value} ms`
                }))}
                className="h-8 w-[120px] text-[11px]"
                ariaLabel={t('Probe timeout')}
              />
            </SettingRow>
            <SettingRow
              title={t('Maximum hops')}
              description={t('Upper bound for route traces. Higher values see further but take longer.')}
              last
            >
              <Select
                value={String(settings.maxHops)}
                onChange={(value) => updateSettings({ maxHops: Number(value) })}
                options={MAX_HOP_OPTIONS.map((value) => ({
                  value: String(value),
                  label: t('{value} hops', { value })
                }))}
                className="h-8 w-[120px] text-[11px]"
                ariaLabel={t('Maximum hops')}
              />
            </SettingRow>
          </div>
        </div>

        <div className="panel p-5 xl:col-span-5">
          <SectionHeader
            title={t('Behavior')}
            description={t('How the command center behaves between visits.')}
            icon={<Settings2 className="size-4" />}
          />
          <div className="mt-3">
            <SettingRow
              title={t('Scan on launch')}
              description={t('Run an initial DNS + latency scan when the app opens.')}
            >
              <Switch
                checked={settings.autoScan}
                onCheckedChange={(checked) => updateSettings({ autoScan: checked })}
                size="md"
                label={t('Toggle scan on launch')}
              />
            </SettingRow>
            <SettingRow
              title={t('Live monitor')}
              description={t('Refresh the current target every three minutes while the app is visible.')}
            >
              <Switch
                checked={settings.liveMonitor}
                onCheckedChange={(checked) => updateSettings({ liveMonitor: checked })}
                size="md"
                label={t('Toggle live monitor')}
              />
            </SettingRow>
            <SettingRow
              title={t('Reduced motion')}
              description={t('Disable page transitions and animated reveals.')}
            >
              <Switch
                checked={settings.reduceMotion}
                onCheckedChange={(checked) => updateSettings({ reduceMotion: checked })}
                size="md"
                label={t('Toggle reduced motion')}
              />
            </SettingRow>
            <SettingRow
              title={t('Language')}
              description={t('Choose the language used across PulseRoute.')}
              last
            >
              <Select
                value={settings.language}
                onChange={(value) => updateSettings({ language: value as Language })}
                options={languages.map((language) => ({
                  value: language.value,
                  label: language.nativeLabel
                }))}
                className="h-8 w-[120px] text-[11px]"
                ariaLabel={t('Language')}
              />
            </SettingRow>
          </div>
        </div>

        <div className="panel p-5 xl:col-span-5">
          <SectionHeader
            title={t('Speed test preset')}
            description={t('Choose how much data each test uses.')}
            icon={<Gauge className="size-4" />}
          />
          <div className="mt-4 space-y-2">
            {PRESET_CARDS.map((preset) => {
              const active = settings.speedPreset === preset.value
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => updateSettings({ speedPreset: preset.value })}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-all',
                    active
                      ? 'border-accent/20 bg-accent/[0.05]'
                      : 'border-white/[0.06] bg-white/[0.015] hover:border-white/[0.11]'
                  )}
                >
                  <span
                    className={cn(
                      'grid size-4 place-items-center rounded-full border',
                      active ? 'border-accent' : 'border-white/20'
                    )}
                  >
                    {active && <span className="size-2 rounded-full bg-accent" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-[11.5px] font-medium text-white/85">{t(preset.label)}</span>
                    <span className="ml-2 text-[9px] text-dim">{t(preset.detail)}</span>
                    <span className="mt-0.5 block text-[9px] text-dim">
                      {t('Download / upload budget · {data}', { data: preset.data })}
                    </span>
                  </span>
                  {active && <Badge tone="accent">{t('Active')}</Badge>}
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/[0.05] bg-white/[0.015] p-3 text-[9.5px] leading-relaxed text-dim">
            <Info className="mt-0.5 size-3 shrink-0" />
            {t('Every run consumes approximately {size} of traffic.', {
              size:
                settings.speedPreset === 'quick'
                  ? '16 MB'
                  : settings.speedPreset === 'standard'
                    ? '42 MB'
                    : '84 MB'
            })}
          </div>
        </div>

        <div className="panel p-5 xl:col-span-7">
          <SectionHeader
            title={t('Custom resolvers')}
            description={t('Pi-hole, AdGuard Home, corporate DNS, or any IPv4/IPv6 server.')}
            icon={<Network className="size-4" />}
            action={
              <Button size="sm" variant="secondary" leftIcon={<Plus className="size-3" />} onClick={() => setAddOpen(true)}>
                {t('Add resolver')}
              </Button>
            }
          />
          <div className="mt-4 space-y-2">
            {customResolvers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.012] px-4 py-7 text-center">
                <Network className="mx-auto mb-2 size-5 text-dim" />
                <p className="text-[11px] text-white/60">{t('No custom resolvers yet')}</p>
                <p className="mt-1 text-[9.5px] text-dim">
                  {t('Add a private resolver to include it in the leaderboard.')}
                </p>
              </div>
            ) : (
              customResolvers.map((resolver) => (
                <div
                  key={resolver.id}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.055] bg-white/[0.018] px-3 py-2.5"
                >
                  <ResolverGlyph icon="custom" color={resolver.color ?? '#a78bfa'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11.5px] font-medium text-white/80">{resolver.name}</div>
                    <div className="mt-0.5 truncate font-mono text-[9px] text-dim">
                      {resolver.primary}
                      {resolver.secondary ? ` · ${resolver.secondary}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      removeCustomResolver(resolver.id)
                      toast.success(t('Resolver removed'))
                    }}
                    aria-label={t('Remove {name}', { name: resolver.name })}
                    className="grid size-7 place-items-center rounded-lg text-dim transition-colors hover:bg-danger/[0.08] hover:text-danger"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
          <p className="mt-3 text-[9px] text-dim">
            {t('Custom resolvers are saved locally and sent directly to the desktop network engine.')}
          </p>
        </div>
      </div>

      <div className="panel relative overflow-hidden p-6">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-30" />
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-accent/[0.045] blur-[100px]" />
        <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-[minmax(240px,1fr)_1.4fr]">
          <div>
            <div className="flex items-center gap-3.5">
              <BrandMark size={54} />
              <div>
                <Wordmark />
                <div className="mt-2 flex items-center gap-2">
                  <Badge tone="accent">v{appInfo?.version ?? '1.0.0'}</Badge>
                  <Badge tone="neutral">{isDesktop ? t('Desktop') : t('Web preview')}</Badge>
                </div>
              </div>
            </div>
            <p className="mt-4 max-w-[320px] text-[10.5px] leading-relaxed text-muted">
              {t('Latency intelligence built for gamers. Benchmark resolvers, trace routes, and measure throughput without sending telemetry anywhere.')}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {['Electron', 'React 19', 'Tailwind 4', 'Recharts', 'TypeScript'].map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-white/[0.06] bg-white/[0.025] px-2 py-1 text-[8.5px] text-dim"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                label: t('Runtime'),
                value: appInfo ? `${appInfo.platform} · ${appInfo.arch}` : t('Detecting…'),
                icon: <Activity className="size-3" />
              },
              {
                label: t('Electron'),
                value: appInfo?.electron ?? '—',
                icon: <Database className="size-3" />
              },
              {
                label: t('Chromium'),
                value: appInfo?.chrome ?? '—',
                icon: <Sparkles className="size-3" />
              },
              {
                label: t('Node'),
                value: appInfo?.node ?? '—',
                icon: <Network className="size-3" />
              }
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/[0.055] bg-white/[0.018] p-3.5">
                <div className="flex items-center gap-1.5 text-[8.5px] uppercase tracking-[0.12em] text-dim">
                  {item.icon}
                  {item.label}
                </div>
                <div className="mt-1.5 truncate font-mono text-[10.5px] text-white/70">{item.value}</div>
              </div>
            ))}
            <div className="sm:col-span-2 rounded-xl border border-mint/10 bg-mint/[0.025] p-3.5">
              <div className="flex items-center gap-1.5 text-[9px] font-medium text-mint/80">
                <ShieldCheck className="size-3" />
                {t('Privacy by default')}
              </div>
              <p className="mt-1.5 text-[9.5px] leading-relaxed text-dim">
                {t('Pings, DNS queries, and route traces run on this machine. The speed test talks only to speed.cloudflare.com; history is stored in local app storage.')}
              </p>
            </div>
          </div>
        </div>

        <div className="relative mt-6 flex flex-col gap-3 border-t border-white/[0.06] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-danger/90">
              <Eraser className="size-3.5" />
              {t('Reset local data')}
            </div>
            <p className="mt-1 text-[9.5px] text-dim">
              {t('Restore defaults and remove all history and custom resolvers.')}
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            leftIcon={<RotateCcw className="size-3.5" />}
            onClick={() => setResetOpen(true)}
          >
            {t('Reset PulseRoute')}
          </Button>
        </div>
      </div>

      <AddResolverModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={saveResolver}
        existingCount={customResolvers.length}
      />

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title={t('Reset PulseRoute?')}
        description={t('This restores the default scan configuration and removes your custom resolvers and full session history.')}
        icon={<RefreshCcw className="size-4" />}
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setResetOpen(false)}>
              {t('Cancel')}
            </Button>
            <Button variant="danger" size="sm" onClick={resetAll}>
              {t('Reset everything')}
            </Button>
          </>
        }
      >
        <div className="rounded-xl border border-danger/15 bg-danger/[0.045] px-3.5 py-3 text-[10.5px] leading-relaxed text-danger/90">
          {t('This cannot be undone. Cached benchmark results will clear immediately.')}
        </div>
      </Modal>
    </div>
  )
}
