import { FormEvent, ReactNode, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { ssoAppBySlug, ssoRedirect } from '../apps'

interface NavState {
  challenge?: string // 'SETUP' | 'CODE'
  email?: string
  emailed?: boolean
  totpSecret?: string
  otpauthUrl?: string
  app?: string // deep-link: hand off to this app after login
  path?: string
}

// Module-scope so it keeps a stable identity across re-renders (otherwise the
// input would lose focus on every keystroke).
function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="login-anim open">
      <div className="login-stage open">
        <div className="brand-mark" style={{ pointerEvents: 'none' }}>
          <img src="/img/favicon.png" alt="HRMS" />
        </div>
        {children}
      </div>
    </div>
  )
}

const MFA_KEY = 'hrms_mfa'
const readStored = (): NavState => {
  try {
    return JSON.parse(sessionStorage.getItem(MFA_KEY) || '{}') as NavState
  } catch {
    return {}
  }
}

export default function MfaVerify() {
  const navigate = useNavigate()
  const loc = useLocation()
  const init = ((loc.state as NavState) || readStored() || {}) as NavState

  const [challenge] = useState(init.challenge || '')
  const [email] = useState(init.email || '')
  const [totpSecret] = useState(init.totpSecret || '')
  const [otpauthUrl] = useState(init.otpauthUrl || '')
  const [app] = useState(init.app || '')
  const [path] = useState(init.path || '')
  const [qr, setQr] = useState('')

  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isSetup = challenge === 'SETUP'

  // No challenge anywhere (direct visit) → back to login.
  useEffect(() => {
    if (!challenge || !email) navigate('/login', { replace: true })
  }, [challenge, email, navigate])

  // Keep state across reloads so the QR/secret stays stable.
  useEffect(() => {
    if (challenge && email) sessionStorage.setItem(MFA_KEY, JSON.stringify({ challenge, email, totpSecret, otpauthUrl, app, path }))
  }, [challenge, email, totpSecret, otpauthUrl, app, path])

  // Render the QR locally from the otpauth URL.
  useEffect(() => {
    if (otpauthUrl) QRCode.toDataURL(otpauthUrl, { width: 200, margin: 1 }).then(setQr).catch(() => setQr(''))
  }, [otpauthUrl])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit code from your authenticator app.')
    setError('')
    setBusy(true)
    try {
      const res = await fetch('/auth/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok && d.ok) {
        sessionStorage.removeItem(MFA_KEY)
        // Came from a specific app's login link → hand off there; else the launcher.
        if (app && ssoAppBySlug(app)) {
          if (!(await ssoRedirect(app, path))) window.location.href = '/app/home'
        } else {
          window.location.href = '/app/home'
        }
      } else if (res.status === 440) {
        sessionStorage.removeItem(MFA_KEY)
        setError(d.error || 'Session expired.')
        setTimeout(() => navigate('/login', { replace: true }), 1200)
      } else {
        setError(d.error || 'Verification failed.')
        setCode('')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell>
      <form className="glass-card" onSubmit={submit} style={{ maxWidth: 400 }}>
        <h5 className="glass-title">{isSetup ? 'Set up authenticator' : 'Enter authenticator code'}</h5>
        <p className="glass-sub">
          {!isSetup
            ? 'Enter the 6-digit code from your authenticator app.'
            : otpauthUrl
            ? 'Scan this QR with Google Authenticator, Microsoft Authenticator, or Authy, then enter the 6-digit code.'
            : <>We've emailed an authenticator QR code + setup key to <b>{email}</b>. Add it to your authenticator app, then enter the 6-digit code below.</>}
        </p>
        {error && <div className="glass-error">{error}</div>}

        {isSetup && otpauthUrl && (
          <div className="text-center mb-3">
            {qr ? (
              <img src={qr} alt="Authenticator QR code" style={{ width: 200, height: 200, borderRadius: 12, background: '#fff', padding: 6 }} />
            ) : (
              <div className="spinner-border spinner-border-sm" />
            )}
            {totpSecret && (
              <div className="mt-2">
                <small className="text-muted d-block">Or enter this key manually:</small>
                <code style={{ fontSize: '.78rem', wordBreak: 'break-all' }}>{totpSecret}</code>
              </div>
            )}
          </div>
        )}


        <label className="glass-label">Authentication code</label>
        <input
          className="glass-input"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          style={{ letterSpacing: '.3em', textAlign: 'center', fontSize: '1.1rem' }}
        />

        <button className="glass-btn" disabled={busy}>
          {busy ? <><span className="spinner-border spinner-border-sm me-2" />Verifying…</> : isSetup ? 'Verify & finish' : 'Verify'}
        </button>
        <div className="text-center mt-3"><a href="/login" className="glass-link">Back to sign in</a></div>
      </form>
    </Shell>
  )
}
