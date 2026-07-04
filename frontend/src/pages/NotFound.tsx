import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center text-center" style={{ minHeight: '70vh' }}>
      <h1 className="display-1 fw-bold text-primary">404</h1>
      <p className="text-muted mb-4">Page not found.</p>
      <Link to="/app/dashboard" className="btn btn-primary">Back to Dashboard</Link>
    </div>
  )
}
