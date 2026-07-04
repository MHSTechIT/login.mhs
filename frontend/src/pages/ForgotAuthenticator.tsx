import { FormEvent, useState } from 'react'

export default function ForgotAuthenticator() {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [emailWorks, setEmailWorks] = useState(true)
  const [busy, setBusy] = useState(false)

  const requestCode = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) return setError('Enter your email.')
    setBusy(true)
    try {
      const res = await fetch('/auth/forgot-authenticator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        setEmailWorks(d.sent === true)
        setStep(2)
      } else setError(d.error || 'Could not send a code.')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const confirmCode = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit code from your email.')
    setBusy(true)
    try {
      const res = await fetch('/auth/forgot-authenticator/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok && d.ok) setStep(3)
      else setError(d.error || 'Could not verify the code.')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-anim open">
      <div className="login-stage open">
        <div className="brand-mark" style={{ pointerEvents: 'none' }}>
          <img src="/img/favicon.png" alt="HRMS" />
        </div>

        {step === 1 && (
          <form className="glass-card" onSubmit={requestCode} style={{ maxWidth: 400 }}>
            <h5 className="glass-title">Forgot Authenticator</h5>
            <p className="glass-sub">Enter your email and we'll send a verification code.</p>
            {error && <div className="glass-error">{error}</div>}
            <label className="glass-label">Email</label>
            <input className="glass-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            <button className="glass-btn" disabled={busy}>
              {busy ? <><span className="spinner-border spinner-border-sm me-2" />Sending…</> : 'Send code'}
            </button>
            <div className="text-center mt-3"><a href="/login" className="glass-link">Back to sign in</a></div>
          </form>
        )}

        {step === 2 && (
          <form className="glass-card" onSubmit={confirmCode} style={{ maxWidth: 400 }}>
            <h5 className="glass-title">Enter verification code</h5>
            <p className="glass-sub">We sent a 6-digit code to <b>{email}</b>. Enter it to reset your authenticator.</p>
            {!emailWorks && (
              <div className="alert alert-warning py-2" style={{ fontSize: '.8rem' }}>
                <i className="bx bx-info-circle me-1" /> Email delivery isn't enabled for this address yet — contact HR if the code doesn't arrive.
              </div>
            )}
            {error && <div className="glass-error">{error}</div>}
            <label className="glass-label">Verification code</label>
            <input
              className="glass-input"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              style={{ letterSpacing: '.3em', textAlign: 'center', fontSize: '1.1rem' }}
            />
            <button className="glass-btn" disabled={busy}>
              {busy ? <><span className="spinner-border spinner-border-sm me-2" />Verifying…</> : 'Verify & reset'}
            </button>
            <div className="text-center mt-3">
              <a href="#" className="glass-link" onClick={(e) => { e.preventDefault(); setStep(1); setError('') }}>Use a different email</a>
            </div>
          </form>
        )}

        {step === 3 && (
          <div className="glass-card" style={{ maxWidth: 400 }}>
            <h5 className="glass-title">Authenticator reset ✓</h5>
            <p className="glass-sub">
              We've emailed a new QR code + setup key to <b>{email}</b>. Scan it in your authenticator app — or sign in
              and the same QR will be shown on screen. Then enter the 6-digit code.
            </p>
            <a href="/login" className="glass-btn d-block text-center text-decoration-none" style={{ color: '#fff' }}>
              Go to sign in
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
