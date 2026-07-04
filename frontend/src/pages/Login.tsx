import { FormEvent, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ssoRedirect, ssoAppBySlug } from '../apps'

export default function Login() {
  const { isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  // Deep-link: an app sent the user here to sign in, e.g. /login?app=hrms&path=/app/profile
  const app = params.get('app') || ''
  const path = params.get('path') || ''

  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [error, setError] = useState(params.get('error') === 'auth' ? 'Sign-in failed. Please try again.' : '')
  const [submitting, setSubmitting] = useState(false)

  // Already signed in → hand off to the requesting app, else go to the launcher.
  useEffect(() => {
    if (loading || !isAuthenticated) return
    if (app && ssoAppBySlug(app)) ssoRedirect(app, path)
    else navigate('/app/home', { replace: true })
  }, [loading, isAuthenticated, navigate, app, path])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) {
      setError('Enter your email.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok && d.challenge) {
        // SETUP (first time → emailed QR, or on-screen fallback) or CODE (enter code)
        navigate('/mfa', {
          state: { challenge: d.challenge, email: email.trim(), emailed: d.emailed, totpSecret: d.totpSecret, otpauthUrl: d.otpauthUrl, app, path },
        })
      } else {
        setError(d.error || 'Login failed.')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={'login-anim' + (open ? ' open' : '')}>
      <div className={'login-stage' + (open ? ' open' : '')}>
        <button type="button" className="brand-mark" onClick={() => setOpen(true)} aria-label="Open sign in">
          <img src="/img/favicon.png" alt="MHS CRM" />
          <img src="/img/favicon.png" alt="" aria-hidden="true" className="brand-reflection" />
        </button>

        <form className="glass-card login-reveal" onSubmit={submit}>
          {error && <div className="glass-error">{error}</div>}

          <label className="glass-label">Email</label>
          <input
            className="glass-input"
            type="email"
            autoComplete="username"
            placeholder="you@myhealthschool.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <button className="glass-btn" disabled={submitting}>
            {submitting ? (
              <><span className="spinner-border spinner-border-sm me-2" />Continuing…</>
            ) : (
              'Continue'
            )}
          </button>

          <div className="text-center mt-3">
            <a href="/forgot-authenticator" className="glass-link">Forgot authenticator?</a>
          </div>
        </form>
      </div>
    </div>
  )
}
