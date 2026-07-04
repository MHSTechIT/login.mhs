import { Link, Outlet } from 'react-router-dom'
import UserMenu from './UserMenu'
import Logo from './Logo'

// Minimal chrome for the "My Applications" launcher and the per-app landing
// pages — just a top bar (logo + user menu), no HRMS sidebar.
export default function LauncherLayout() {
  return (
    <div className="launcher-shell">
      <header className="launcher-topbar">
        <Link to="/app/home" title="My Applications" style={{ display: 'inline-flex' }}>
          <Logo />
        </Link>
        <UserMenu showApps={false} />
      </header>
      <main className="launcher-content">
        <div className="container-xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
