import { useState } from 'react'
import { AppointmentCard } from '../components/AppointmentCard'
import type { DashboardAppointment } from '../components/AppointmentCard'
import type { AppointmentStatus } from '../utils/appointmentStatusGuard'

export interface AdminDashboardPageProps {
  roleLabel: 'Admin' | 'Agent'
  appointments: DashboardAppointment[]
  onStatusChange: (
    appointment: DashboardAppointment,
    nextStatus: AppointmentStatus,
  ) => void
}

type AdminStatusFilter = 'All' | AppointmentStatus | 'Pending Late Cancel'

const ADMIN_STATUS_FILTERS: readonly AdminStatusFilter[] = [
  'All',
  'Pending',
  'Confirmed',
  'Completed',
  'Cancelled',
  'Pending Late Cancel',
]

export function AdminDashboardPage({
  roleLabel,
  appointments,
  onStatusChange,
}: AdminDashboardPageProps) {
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('All')

  const filteredAppointments =
    statusFilter === 'All'
      ? appointments
      : statusFilter === 'Pending Late Cancel'
        ? appointments.filter((item) => item.isPendingLateCancel)
        : appointments.filter((item) => item.status === statusFilter)

  const summary = {
    total: appointments.length,
    pending: appointments.filter((item) => item.status === 'Pending').length,
    confirmed: appointments.filter((item) => item.status === 'Confirmed')
      .length,
    completed: appointments.filter((item) => item.status === 'Completed')
      .length,
    cancelled: appointments.filter((item) => item.status === 'Cancelled')
      .length,
    lateCancel: appointments.filter((item) => item.isPendingLateCancel).length,
  }

  return (
    <main className="page-container admin-dashboard-page">
      <header className="page-header">
        <h1>
          {roleLabel === 'Admin' ? 'Admin Dashboard' : 'Agent Dashboard'}
        </h1>
        <p>
          {roleLabel === 'Admin'
            ? 'Oversee all property viewing requests and manage appointment statuses.'
            : 'Review incoming viewing requests and manage appointment statuses.'}
        </p>
      </header>

      <section
        className="admin-dashboard-kpi-grid"
        aria-label="Appointment summary"
      >
        <div className="kpi-card">
          <span className="kpi-label">Total</span>
          <strong className="kpi-value">{summary.total}</strong>
        </div>
        <div className="kpi-card is-pending">
          <span className="kpi-label">Pending</span>
          <strong className="kpi-value">{summary.pending}</strong>
        </div>
        <div className="kpi-card is-confirmed">
          <span className="kpi-label">Confirmed</span>
          <strong className="kpi-value">{summary.confirmed}</strong>
        </div>
        <div className="kpi-card is-completed">
          <span className="kpi-label">Completed</span>
          <strong className="kpi-value">{summary.completed}</strong>
        </div>
        <div className="kpi-card is-cancelled">
          <span className="kpi-label">Cancelled</span>
          <strong className="kpi-value">{summary.cancelled}</strong>
        </div>
        <div className="kpi-card is-late-cancel">
          <span className="kpi-label">Pending Late Cancel</span>
          <strong className="kpi-value">{summary.lateCancel}</strong>
        </div>
      </section>

      <section
        aria-label="Appointment management list"
        className="dashboard-appointments-panel"
      >
        <div className="dashboard-appointments-header">
          <h2>Appointments ({filteredAppointments.length})</h2>
          <div className="filter-pill-group">
            {ADMIN_STATUS_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                aria-pressed={statusFilter === filter}
                className={`filter-pill${statusFilter === filter ? ' is-active' : ''}`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="dashboard-empty-state">
            <p className="dashboard-empty-title">No appointments found.</p>
            <p className="dashboard-empty-subtitle">
              {statusFilter !== 'All'
                ? 'Try switching to another status filter to view more appointments.'
                : 'Incoming viewing requests will appear here for review.'}
            </p>
          </div>
        ) : (
          <ul className="appointment-list">
            {filteredAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                canManageStatus={true}
                onStatusChange={onStatusChange}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
