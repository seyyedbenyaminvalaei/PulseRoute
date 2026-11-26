export interface GamePreset {
  id: string
  title: string
  short: string
  target: string
  color: string
  icon: 'valorant' | 'counterstrike' | 'fortnite' | 'leagueoflegends' | 'rockstargames' | 'apex' | 'minecraft'
  category: string
}

export const GAME_PRESETS: GamePreset[] = [
  {
    id: 'valorant',
    title: 'VALORANT',
    short: 'Riot Games',
    target: 'valorant.com',
    color: '#FF4655',
    icon: 'valorant',
    category: 'Tactical FPS'
  },
  {
    id: 'cs2',
    title: 'Counter-Strike 2',
    short: 'Valve / Steam',
    target: 'steamcommunity.com',
    color: '#F5A623',
    icon: 'counterstrike',
    category: 'Competitive FPS'
  },
  {
    id: 'fortnite',
    title: 'Fortnite',
    short: 'Epic Games',
    target: 'fortnite.com',
    color: '#4F8CFF',
    icon: 'fortnite',
    category: 'Battle royale'
  },
  {
    id: 'lol',
    title: 'League of Legends',
    short: 'Riot Games',
    target: 'leagueoflegends.com',
    color: '#C89B3C',
    icon: 'leagueoflegends',
    category: 'MOBA'
  },
  {
    id: 'gta',
    title: 'GTA Online',
    short: 'Rockstar',
    target: 'rockstargames.com',
    color: '#F7941D',
    icon: 'rockstargames',
    category: 'Open world'
  },
  {
    id: 'apex',
    title: 'Apex Legends',
    short: 'EA / Respawn',
    target: 'ea.com',
    color: '#DA292A',
    icon: 'apex',
    category: 'Battle royale'
  },
  {
    id: 'minecraft',
    title: 'Minecraft',
    short: 'Mojang',
    target: 'minecraft.net',
    color: '#62B47A',
    icon: 'minecraft',
    category: 'Sandbox'
  }
]

export const POPULAR_TARGETS = ['cloudflare.com', 'google.com', 'discord.com', 'steamcommunity.com']
