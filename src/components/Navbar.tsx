import type { MouseEvent } from 'react'
import type { User } from '../types/models'

export type AppView = 'properties' | 'dashboard' | 'auth'

export interface NavbarProps {
  activeView: AppView
  onNavigate: (view: AppView) => void
  currentUser?: User | null
  onLogout?: () => void
}

const VIEW_HASHES: Record<AppView, string> = {
  properties: '#/properties',
  dashboard: '#/dashboard',
  auth: '#/auth',
}

function getDashboardNavLabel(role?: string | null): string {
  const normalized = role?.trim().toLowerCase() ?? ''
  if (normalized === 'admin') return 'Admin Dashboard'
  if (normalized === 'agent') return 'Agent Dashboard'
  return 'Dashboard'
}

export function Navbar({
  activeView,
  onNavigate,
  currentUser = null,
  onLogout,
}: NavbarProps) {
  const handleNavigate = (
    event: MouseEvent<HTMLAnchorElement>,
    view: AppView,
  ) => {
    event.preventDefault()
    onNavigate(view)
  }

  const dashboardLabel = getDashboardNavLabel(currentUser?.role)

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a
          href={VIEW_HASHES.properties}
          className="navbar-brand"
          onClick={(event) => handleNavigate(event, 'properties')}
        >
          <span className="navbar-brand-mark" aria-hidden="true">
            PV
          </span>
          <span className="navbar-brand-text">
            <span className="navbar-brand-name">PropView</span>
            <span className="navbar-brand-subtitle">
              Real Estate Appointments
            </span>
          </span>
        </a>

        <nav className="navbar-nav" aria-label="Main navigation">
          <a
            href={VIEW_HASHES.properties}
            className={`navbar-link${activeView === 'properties' ? ' is-active' : ''}`}
            aria-current={activeView === 'properties' ? 'page' : undefined}
            onClick={(event) => handleNavigate(event, 'properties')}
          >
            Properties
          </a>
          <a
            href={VIEW_HASHES.dashboard}
            className={`navbar-link${activeView === 'dashboard' ? ' is-active' : ''}`}
            aria-current={activeView === 'dashboard' ? 'page' : undefined}
            onClick={(event) => handleNavigate(event, 'dashboard')}
          >
            {dashboardLabel}
          </a>
        </nav>

        <div className="navbar-session">
          {currentUser ? (
            <>
              <div className="navbar-user-info">
                <span className="navbar-user-name">{currentUser.fullName}</span>
                <span className="navbar-role-badge">{currentUser.role}</span>
              </div>
              <button
                type="button"
                className="navbar-logout-btn"
                onClick={onLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <a
              href={VIEW_HASHES.auth}
              className={`navbar-auth-link${activeView === 'auth' ? ' is-active' : ''}`}
              aria-current={activeView === 'auth' ? 'page' : undefined}
              onClick={(event) => handleNavigate(event, 'auth')}
            >
              Login / Register
            </a>
          )}
        </div>
      </div>
    </header>
  )
}
