import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from './AuthContext'

// Defense-in-depth: even though the dashboard hides cards a user can't access,
// each app route independently re-checks the card/group before rendering.
export default function RoleRoute({ card, children }: { card: string; children: ReactNode }) {
  const { user } = useAuth()
  const allowed = !!user?.cards.includes(card)

  if (!allowed) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center text-center" style={{ minHeight: '70vh' }}>
        <i className="bx bx-lock-alt text-primary" style={{ fontSize: '3.5rem' }} />
        <h4 className="page-title mt-3">Access denied</h4>
        <p className="text-muted mb-4">
          You don't have access to <strong>{card}</strong>. Required group is not in your Cognito profile.
        </p>
        <Link to="/app/home" className="btn btn-primary">Back to my apps</Link>
      </div>
    )
  }
  return <>{children}</>
}
