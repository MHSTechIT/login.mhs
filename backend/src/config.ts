import 'dotenv/config'

const env = process.env

export const PORT = Number(env.BFF_PORT || 8787)
export const SPA_ORIGIN = env.SPA_BASE_URL || 'http://localhost:5173'
export const PROD = env.NODE_ENV === 'production'

export const SESSION_SECRET =
  env.SESSION_SECRET || 'dev_only_change_me_to_a_long_random_string_min_32_chars'
export const SESSION_COOKIE = env.SESSION_COOKIE || 'portal_sess'

// Shared secret used to sign the short-lived SSO token handed to the HRMS app.
export const SSO_SECRET = env.SSO_SECRET || 'dev_sso_shared_secret_change_me_min_32_chars_xx'
// Where the HRMS app lives (the launcher redirects here with the SSO token).
export const HRMS_APP_URL = env.HRMS_APP_URL || 'http://localhost:5174'

// Session lifetimes
export const IDLE_MS = 30 * 60 * 1000 // 30 min inactivity
export const ABSOLUTE_MS = 8 * 60 * 60 * 1000 // 8 h hard cap
