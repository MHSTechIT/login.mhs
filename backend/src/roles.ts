// Config-driven role / app-card mapping (mirrors the original ERP).

export interface AppCard {
  key: string
  name: string
  desc: string
  url: string
  icon: string // boxicons class
  color: string
  group: string // cognito group required to see this card
}

// The 5 active ERP apps (CRM is hidden in the source).
export const ALL_CARDS: AppCard[] = [
  { key: 'HRMS',  name: 'HRMS',  desc: 'Human Resources Management', url: '/app/dashboard',     icon: 'bx-group',           color: '#5B21B6', group: 'hrms' },
  { key: 'PMS',   name: 'LeadGenX', desc: 'Marketing & Sales',        url: '/app/pms',           icon: 'bx-bar-chart-alt-2', color: '#7C3AED', group: 'pms' },
  { key: 'EAMS',  name: 'Onboarding CRM', desc: 'Student Onboarding', url: '/app/eams',          icon: 'bx-id-card',         color: '#6D28D9', group: 'eams' },
  { key: 'eSign', name: 'MD',    desc: 'Marketing Dashboard',        url: '/app/esign',         icon: 'bx-bar-chart-square', color: '#059669', group: 'esign' },
  { key: 'RMS',   name: 'AM',    desc: 'Automation Webinar',         url: '/app/rms',           icon: 'bx-broadcast',       color: '#D97706', group: 'rms' },
]

export const GROUP_TO_ROLE: Record<string, string> = {
  admin: 'Administrator',
  hrms: 'HRMS User',
  pms: 'PMS User',
  eams: 'EAMS User',
  esign: 'eSign User',
  rms: 'Recruiter',
}

// eSign is restricted even when the group is present (roleid 1,2,3,9 or allow-listed user).
const ESIGN_ROLEIDS = [1, 2, 3, 9]
const ESIGN_USER_ALLOWLIST = ['1270']

export interface AppUser {
  username: string
  name: string
  email: string
  profile: string
  picture: string
  groups: string[]
  roleid: number
  roles: string[]
  cards: string[] // allowed card keys
}

export function rolesFromGroups(groups: string[]): string[] {
  return groups.map((g) => GROUP_TO_ROLE[g.toLowerCase()]).filter(Boolean)
}

export function computeCards(groups: string[], roleid: number, username: string): string[] {
  const g = new Set(groups.map((x) => x.toLowerCase()))
  const isAdmin = g.has('admin')
  return ALL_CARDS.filter((card) => {
    const hasGroup = isAdmin || g.has(card.group)
    if (!hasGroup) return false
    if (card.key === 'eSign') {
      return ESIGN_ROLEIDS.includes(roleid) || ESIGN_USER_ALLOWLIST.includes(username)
    }
    return true
  }).map((c) => c.key)
}

// Build the app user from raw claims (mock or real Cognito ID-token claims).
export function buildUser(claims: {
  username: string
  name?: string
  email?: string
  profile?: string
  picture?: string
  groups?: string[]
  roleid?: number
}): AppUser {
  const groups = claims.groups ?? []
  const roleid = Number(claims.roleid ?? 0)
  const username = claims.username
  const name = claims.name || username
  return {
    username,
    name,
    email: claims.email || '',
    profile: claims.profile || rolesFromGroups(groups)[0] || 'Employee',
    picture:
      claims.picture ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=5B21B6&color=fff`,
    groups,
    roleid,
    roles: rolesFromGroups(groups),
    cards: computeCards(groups, roleid, username),
  }
}
