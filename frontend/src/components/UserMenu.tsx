import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

// Avatar dropdown (profile / my applications / logout) shared by both layouts.
export default function UserMenu({ showApps = true }: { showApps?: boolean }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div className="position-relative" ref={ref}>
      <button className="btn p-0 border-0 bg-transparent d-flex align-items-center gap-2" onClick={() => setOpen((o) => !o)}>
        <img src={user?.picture} alt="avatar" className="avatar" />
        <span className="d-none d-sm-block text-start">
          <span className="fw-semibold d-block" style={{ color: 'var(--ca-heading)', fontSize: '.78rem', lineHeight: 1.1 }}>{user?.name}</span>
        </span>
      </button>
      {open && (
        <ul className="dropdown-menu dropdown-menu-end show mt-2" style={{ right: 0, left: 'auto', minWidth: 200 }}>
          <li className="px-2 py-2 d-flex align-items-center gap-2">
            <img src={user?.picture} alt="avatar" className="avatar" />
            <div>
              <div className="fw-semibold" style={{ color: 'var(--ca-heading)', fontSize: '.82rem', lineHeight: 1.15 }}>{user?.name}</div>
              <small className="text-muted" style={{ fontSize: '.7rem' }}>{user?.profile}</small>
            </div>
          </li>
          <li><hr className="dropdown-divider" /></li>
          <li><button className="dropdown-item" onClick={() => { setOpen(false); navigate('/forgot-authenticator') }}><i className="bx bx-shield-quarter me-2" />Reset Authenticator</button></li>
          {showApps && (
            <li><button className="dropdown-item" onClick={() => { setOpen(false); navigate('/app/home') }}><i className="bx bx-grid-alt me-2" />My Applications</button></li>
          )}
          <li><hr className="dropdown-divider" /></li>
          <li><button className="dropdown-item text-danger" onClick={() => void logout()}><i className="bx bx-log-out-circle me-2" />Log Out</button></li>
        </ul>
      )}
    </div>
  )
}
