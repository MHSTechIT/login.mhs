import { Router } from 'express'
import QRCode from 'qrcode'
import { SignJWT } from 'jose'
import { getSession } from '../session.js'
import { audit } from '../audit.js'
import { rolesFromGroups, computeCards, type AppUser } from '../roles.js'
import { query } from '../db.js'
import { generateSecret, otpauthUrl, verifyTotp } from '../totp.js'
import { sendEmail, resetCodeEmail, authenticatorEmail, emailConfigured } from '../email.js'
import { SSO_SECRET } from '../config.js'

// Only these emails get admin / master controls. Everyone else is a plain employee.
const ADMIN_EMAILS = new Set(['aidevops.mhs@gmail.com'])

// Build the session user from an employee row (login identity = emp_code).
function sessionUserFromEmp(emp: any): AppUser {
  const loginEmail = String(emp.mhs_email || emp.personal_email || '').toLowerCase()
  const isAdmin = ADMIN_EMAILS.has(loginEmail)
  const groups = isAdmin ? ['hrms', 'admin'] : ['hrms']
  const roleid = isAdmin ? 1 : Number(emp.role_id) || 6
  const name = `${emp.first_name || emp.emp_code} ${emp.last_name || ''}`.trim()
  return {
    username: emp.emp_code,
    name,
    email: emp.mhs_email || emp.personal_email || '',
    profile: emp.designation_name || emp.role_name || 'Employee',
    picture: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=5B21B6&color=fff`,
    groups,
    roleid,
    roles: rolesFromGroups(groups),
    cards: computeCards(groups, roleid, emp.emp_code),
  }
}

async function findByEmail(email: string) {
  const { rows } = await query(
    `SELECT e.*, d.name AS designation_name, r.name AS role_name
       FROM employees e
       LEFT JOIN designations d ON d.id = e.designation_id
       LEFT JOIN roles r ON r.id = e.role_id
      WHERE lower(e.mhs_email) = lower($1) LIMIT 1`,
    [email]
  )
  return rows[0]
}

const router = Router()

/* ───────────────── LOGIN — step 1: email only ─────────────────
   Returns SETUP (first time → show QR to enrol) or CODE (enter authenticator code). */
router.post('/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  if (!email) return res.status(400).json({ error: 'Enter your email.' })

  const emp = await findByEmail(email)
  if (!emp) {
    audit('failure', { stage: 'login', email })
    return res.status(404).json({ error: 'No account found for that email. Contact HR.' })
  }

  const session = await getSession(req, res)
  session.pendingEmail = email
  await session.save()

  if (emp.totp_enrolled && emp.totp_secret) {
    return res.json({ challenge: 'CODE' })
  }

  // Not enrolled yet. For security, the QR is EMAILED to the employee (so only the
  // inbox owner can enrol), not shown on screen. A freshly-generated secret triggers
  // the email; an existing one means it was emailed already (don't resend).
  let secret = emp.totp_secret as string | null
  const name = `${emp.first_name || emp.emp_code} ${emp.last_name || ''}`.trim()

  if (!secret) {
    secret = generateSecret()
    await query(`UPDATE employees SET totp_secret = $1, totp_enrolled = false WHERE id = $2`, [secret, emp.id])
    try {
      const qrPng = await QRCode.toBuffer(otpauthUrl(secret, email), { width: 240, margin: 1 })
      const { subject, text, html } = authenticatorEmail(name, secret)
      await sendEmail(email, subject, html, text, [{ filename: 'authenticator-qr.png', content: qrPng, cid: 'qrcode' }])
      audit('login', { username: emp.emp_code, stage: 'setup-emailed' })
      return res.json({ challenge: 'SETUP', emailed: true })
    } catch (err: any) {
      // Email unavailable → fall back to on-screen QR so the user isn't locked out.
      audit('login', { username: emp.emp_code, stage: 'setup-email-failed', error: err?.message })
      return res.json({ challenge: 'SETUP', emailed: false, totpSecret: secret, otpauthUrl: otpauthUrl(secret, email) })
    }
  }

  // Secret already exists (emailed earlier) — tell them to check their inbox.
  return res.json({ challenge: 'SETUP', emailed: true })
})

/* ───────────────── LOGIN — step 2: verify authenticator code ───────────────── */
router.post('/verify', async (req, res) => {
  const code = String(req.body?.code || '').trim()
  const session = await getSession(req, res)
  const email = session.pendingEmail
  if (!email) return res.status(440).json({ error: 'Your login session expired. Please start again.' })

  const emp = await findByEmail(email)
  if (!emp || !emp.totp_secret) return res.status(400).json({ error: 'Authenticator not set up. Please start again.' })

  if (!verifyTotp(emp.totp_secret, code)) {
    return res.status(400).json({ error: 'That code is incorrect. Wait for the next code in your app and try again.' })
  }

  // First successful code confirms enrolment.
  if (!emp.totp_enrolled) {
    await query(`UPDATE employees SET totp_enrolled = true WHERE id = $1`, [emp.id])
  }

  const user = sessionUserFromEmp(emp)
  session.user = user
  session.loginAt = Date.now()
  session.lastSeen = Date.now()
  session.pendingEmail = undefined
  await session.save()

  audit('login', { username: user.username, mode: 'totp' })
  audit('issue', { username: user.username })
  return res.json({ ok: true, user })
})

/* ───────────────── FORGOT AUTHENTICATOR — step 1: email a 6-digit code ─────────────────
   Verifies inbox ownership before allowing a reset. Does NOT reset the authenticator yet. */
router.post('/forgot-authenticator', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  if (!email) return res.status(400).json({ error: 'Enter your email.' })

  const emp = await findByEmail(email)
  // Always respond OK to avoid revealing which emails exist.
  if (!emp) {
    audit('forgot-authenticator', { email, found: false })
    return res.json({ ok: true })
  }

  const code = String(Math.floor(100000 + Math.random() * 900000)) // 6-digit
  const expires = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
  await query(`UPDATE employees SET reset_code = $1, reset_code_expires = $2 WHERE id = $3`, [code, expires, emp.id])

  const name = `${emp.first_name || emp.emp_code} ${emp.last_name || ''}`.trim()
  try {
    const { subject, text, html } = resetCodeEmail(name, code)
    await sendEmail(email, subject, html, text)
    audit('forgot-authenticator', { username: emp.emp_code, stage: 'code-sent' })
    return res.json({ ok: true, sent: true })
  } catch (err: any) {
    // Most common: SES sandbox rejects unverified recipients until production access.
    audit('forgot-authenticator', { username: emp.emp_code, stage: 'code-send-failed', error: err?.message })
    return res.json({ ok: true, sent: false, configured: emailConfigured() })
  }
})

/* ───────────────── FORGOT AUTHENTICATOR — step 2: confirm code + reset ─────────────────
   Valid code → clear the authenticator so the next sign-in shows the QR setup again. */
router.post('/forgot-authenticator/confirm', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const code = String(req.body?.code || '').trim()
  if (!email || !code) return res.status(400).json({ error: 'Enter the code sent to your email.' })

  const emp = await findByEmail(email)
  if (!emp || !emp.reset_code || !emp.reset_code_expires) {
    return res.status(400).json({ error: 'No reset in progress. Request a new code.' })
  }
  if (new Date(emp.reset_code_expires).getTime() < Date.now()) {
    return res.status(400).json({ error: 'That code has expired. Request a new one.' })
  }
  if (String(emp.reset_code) !== code) {
    return res.status(400).json({ error: 'That code is incorrect.' })
  }

  // Reset enrolment with a fresh secret; login will reuse this same secret to show
  // the matching QR. Also email the QR + key so the user can set up from their inbox.
  const secret = generateSecret()
  await query(
    `UPDATE employees SET totp_secret = $1, totp_enrolled = false, reset_code = NULL, reset_code_expires = NULL WHERE id = $2`,
    [secret, emp.id]
  )
  audit('forgot-authenticator', { username: emp.emp_code, stage: 'reset-confirmed' })

  const name = `${emp.first_name || emp.emp_code} ${emp.last_name || ''}`.trim()
  try {
    const qrPng = await QRCode.toBuffer(otpauthUrl(secret, email), { width: 240, margin: 1 })
    const { subject, text, html } = authenticatorEmail(name, secret)
    await sendEmail(email, subject, html, text, [{ filename: 'authenticator-qr.png', content: qrPng, cid: 'qrcode' }])
    return res.json({ ok: true, qrSent: true })
  } catch (err: any) {
    audit('forgot-authenticator', { username: emp.emp_code, stage: 'qr-send-failed', error: err?.message })
    return res.json({ ok: true, qrSent: false })
  }
})

/* ───────────────── SSO TOKEN — hand-off to a separate app (e.g. HRMS) ─────────────────
   Returns a short-lived signed token carrying the logged-in user. The target app
   verifies it (shared SSO_SECRET) and starts its own session. */
router.post('/sso-token', async (req, res) => {
  const session = await getSession(req, res)
  if (!session.user) return res.status(401).json({ error: 'unauthenticated' })
  const audience = String(req.body?.app || 'hrms')
  const token = await new SignJWT({ user: session.user })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer('portal')
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('60s')
    .sign(new TextEncoder().encode(SSO_SECRET))
  audit('issue', { username: session.user.username, sso: audience })
  return res.json({ token })
})

/* ───────────────── REFRESH (slides the idle window) ───────────────── */
router.post('/refresh', async (req, res) => {
  const session = await getSession(req, res)
  if (!session.user) return res.status(401).json({ error: 'no session' })
  session.lastSeen = Date.now()
  await session.save()
  return res.json({ ok: true })
})

/* ───────────────── LOGOUT ───────────────── */
router.post('/logout', async (req, res) => {
  const session = await getSession(req, res)
  const username = session.user?.username
  session.destroy()
  audit('logout', { username: username || null })
  return res.json({ redirect: '/login' })
})

/* GET variant — redirect-based single sign-out for satellite apps (e.g. the
   CRM). A satellite app sends the browser here to destroy the Portal session
   too, so the user lands on the login form instead of being bounced back into
   the app by their still-live SSO session. */
router.get('/logout', async (req, res) => {
  const session = await getSession(req, res)
  const username = session.user?.username
  session.destroy()
  audit('logout', { username: username || null, via: 'redirect' })
  return res.redirect('/login')
})

export default router
