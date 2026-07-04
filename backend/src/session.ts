import { getIronSession } from 'iron-session'
import type { Request, Response } from 'express'
import { SESSION_SECRET, SESSION_COOKIE, PROD, IDLE_MS, ABSOLUTE_MS } from './config.js'
import type { AppUser } from './roles.js'

export interface SessionData {
  user?: AppUser
  loginAt?: number
  lastSeen?: number
  // Carries TOTP challenge state between /auth/login and /auth/verify.
  pendingEmail?: string
}

export const sessionOptions = {
  password: SESSION_SECRET,
  cookieName: SESSION_COOKIE, // 'portal_sess' — distinct from the HRMS app's cookie
  cookieOptions: {
    httpOnly: true,
    secure: PROD, // dev runs on http://localhost
    sameSite: 'lax' as const,
    path: '/',
  },
}

export async function getSession(req: Request, res: Response) {
  return getIronSession<SessionData>(req, res, sessionOptions)
}

// Returns true if the session is still valid (within idle + absolute windows).
export function sessionFresh(s: SessionData): boolean {
  if (!s.user || !s.loginAt) return false
  const now = Date.now()
  if (now - s.loginAt > ABSOLUTE_MS) return false
  if (s.lastSeen && now - s.lastSeen > IDLE_MS) return false
  return true
}
