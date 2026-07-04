import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

// Stand-in landing for the non-HRMS apps (PMS, EAMS, eSign, RMS).
export default function AppPlaceholder({ cardKey }: { cardKey: string }) {
  const { catalog } = useAuth()
  const card = catalog.find((c) => c.key === cardKey)

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h4 className="page-title mb-1">{card?.name ?? cardKey}</h4>
          <div className="breadcrumb-bar">My Applications / {card?.name ?? cardKey}</div>
        </div>
        <Link to="/app/home" className="btn btn-outline-secondary btn-sm">
          <i className="bx bx-chevron-left" /> My Applications
        </Link>
      </div>
      <div className="card">
        <div className="card-body text-center text-muted py-5">
          <div
            className="stat-icon mx-auto mb-3"
            style={{ background: (card?.color ?? '#888') + '1a', color: card?.color ?? '#888', width: 64, height: 64, fontSize: '2rem' }}
          >
            <i className={`bx ${card?.icon ?? 'bx-grid-alt'}`} />
          </div>
          <h5 style={{ color: 'var(--ca-heading)' }}>{card?.desc ?? cardKey}</h5>
          <p className="mb-0">You have access to this app (group check passed).</p>
          <p className="mb-0" style={{ fontSize: '.9rem' }}>This module's screens are part of a later phase.</p>
        </div>
      </div>
    </>
  )
}
