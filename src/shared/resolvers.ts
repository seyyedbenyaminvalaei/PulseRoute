import type { CustomResolver } from './types'

export const BUILTIN_RESOLVERS: CustomResolver[] = [
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    tag: '1.1.1.1',
    primary: '1.1.1.1',
    secondary: '1.0.0.1',
    color: '#F6821F',
    icon: 'cloudflare',
    note: 'Privacy-first anycast network'
  },
  {
    id: 'google',
    name: 'Google Public DNS',
    tag: '8.8.8.8',
    primary: '8.8.8.8',
    secondary: '8.8.4.4',
    color: '#4285F4',
    icon: 'google',
    note: 'Massive global footprint'
  },
  {
    id: 'quad9',
    name: 'Quad9',
    tag: '9.9.9.9',
    primary: '9.9.9.9',
    secondary: '149.112.112.112',
    color: '#A78BFA',
    icon: 'quad9',
    note: 'Threat-blocking resolver'
  },
  {
    id: 'opendns',
    name: 'OpenDNS',
    tag: 'Cisco',
    primary: '208.67.222.222',
    secondary: '208.67.220.220',
    color: '#22D3EE',
    icon: 'opendns',
    note: 'Cisco-operated, family filters'
  },
  {
    id: 'adguard',
    name: 'AdGuard DNS',
    tag: 'AdGuard',
    primary: '94.140.14.14',
    secondary: '94.140.15.15',
    color: '#34D399',
    icon: 'adguard',
    note: 'Ad and tracker blocking'
  },
  {
    id: 'nextdns',
    name: 'NextDNS',
    tag: 'NextDNS',
    primary: '45.90.28.0',
    secondary: '45.90.30.0',
    color: '#2DD4BF',
    icon: 'nextdns',
    note: 'Configurable privacy DNS'
  },
  {
    id: 'mullvad',
    name: 'Mullvad DNS',
    tag: 'Mullvad',
    primary: '194.242.2.2',
    secondary: '194.242.2.3',
    color: '#FACC15',
    icon: 'mullvad',
    note: 'No-log public resolver'
  }
]

export const SYSTEM_RESOLVER: CustomResolver = {
  id: 'system',
  name: 'System DNS',
  tag: 'This PC',
  primary: '',
  secondary: '',
  color: '#94A3B8',
  icon: 'system',
  note: 'Resolvers configured by your OS',
  isSystem: true
}

export const RESOLVER_COLORS = ['#C6F432', '#22D3EE', '#A78BFA', '#FB7185', '#F59E0B', '#34D399']
