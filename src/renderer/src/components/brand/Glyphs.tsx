import type { ComponentType } from 'react'
import {
  SiAdguard,
  SiCisco,
  SiCloudflare,
  SiCounterstrike,
  SiFortnite,
  SiGoogle,
  SiLeagueoflegends,
  SiMullvad,
  SiNextdns,
  SiQuad9,
  SiRockstargames,
  SiValorant
} from 'react-icons/si'
import { Boxes, Gamepad2, MonitorSmartphone, ServerCog, Swords } from 'lucide-react'
import type { ResolverIcon } from '@shared/types'
import type { GamePreset } from '@shared/games'
import { cn } from '../../lib/utils'

type GlyphComponent = ComponentType<{ size?: number | string; className?: string }>

const resolverComponents: Record<ResolverIcon, GlyphComponent> = {
  cloudflare: SiCloudflare,
  google: SiGoogle,
  quad9: SiQuad9,
  opendns: SiCisco,
  adguard: SiAdguard,
  nextdns: SiNextdns,
  mullvad: SiMullvad,
  system: MonitorSmartphone,
  custom: ServerCog
}

const gameComponents: Record<GamePreset['icon'], GlyphComponent> = {
  valorant: SiValorant,
  counterstrike: SiCounterstrike,
  fortnite: SiFortnite,
  leagueoflegends: SiLeagueoflegends,
  rockstargames: SiRockstargames,
  apex: Swords,
  minecraft: Boxes
}

interface GlyphProps {
  icon: ResolverIcon
  color?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const glyphSizes = {
  sm: 'size-8 rounded-[9px]',
  md: 'size-10 rounded-[11px]',
  lg: 'size-12 rounded-[14px]'
}

const iconSizes = { sm: 15, md: 18, lg: 21 }

export function ResolverGlyph({ icon, color = '#c6f432', size = 'md', className }: GlyphProps): JSX.Element {
  const Icon = resolverComponents[icon] ?? ServerCog
  return (
    <div
      className={cn('grid shrink-0 place-items-center border', glyphSizes[size], className)}
      style={{
        color,
        borderColor: `${color}2b`,
        background: `linear-gradient(145deg, ${color}20, ${color}08)`
      }}
    >
      <Icon size={iconSizes[size]} />
    </div>
  )
}

interface GameGlyphProps {
  icon: GamePreset['icon']
  color: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function GameGlyph({ icon, color, size = 'md', className }: GameGlyphProps): JSX.Element {
  const Icon = gameComponents[icon] ?? Gamepad2
  return (
    <div
      className={cn(
        'grid shrink-0 place-items-center border shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
        glyphSizes[size],
        className
      )}
      style={{
        color,
        borderColor: `${color}30`,
        background: `linear-gradient(145deg, ${color}24, ${color}09)`
      }}
    >
      <Icon size={iconSizes[size]} />
    </div>
  )
}
