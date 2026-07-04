// Registry of separate apps reached via SSO.
// - cardKey : the launcher card this app sits behind (must match a key in roles.ts ALL_CARDS)
// - slug    : the SSO audience (must match the app's APP_SLUG and how it verifies the token)
// - url     : the app's base URL (also the redirect allowlist — tokens only go here)
export interface SsoApp {
  cardKey: string
  slug: string
  url: string
}

export const SSO_APPS: SsoApp[] = [
  { cardKey: 'HRMS', slug: 'hrms', url: import.meta.env.VITE_HRMS_URL || 'http://localhost:5174' },
  // LeadGenX card (key "PMS") opens the integrated CRM (audience "mhscrm")
  { cardKey: 'PMS', slug: 'mhscrm', url: import.meta.env.VITE_MHSCRM_URL || 'http://localhost:5175' },
]

export const ssoAppByCard = (cardKey?: string) => SSO_APPS.find((a) => a.cardKey === cardKey)
export const ssoAppBySlug = (slug?: string | null) =>
  slug ? SSO_APPS.find((a) => a.slug.toLowerCase() === slug.toLowerCase()) : undefined

// Mint an SSO token from the portal and hand off to the target app.
// `path` (optional) is a deep-link within the app, forwarded to its /sso page.
export async function ssoRedirect(slug: string, path?: string): Promise<boolean> {
  const app = ssoAppBySlug(slug)
  if (!app) return false
  try {
    const res = await fetch('/auth/sso-token', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app: app.slug }),
    })
    const d = await res.json()
    if (res.ok && d.token) {
      const extra = path ? `&path=${encodeURIComponent(path)}` : ''
      window.location.href = `${app.url}/sso#token=${encodeURIComponent(d.token)}${extra}`
      return true
    }
  } catch {
    /* fall through */
  }
  return false
}
