import { useState } from 'react'
import { AppointmentCard } from '../components/AppointmentCard'
import type { DashboardAppointment } from '../components/AppointmentCard'
import { BookingForm } from '../components/BookingForm'
import type { BookingPropertyOption } from '../components/BookingForm'
import type {
  CreatePropertyInput,
  Property,
  UpdatePropertyInput,
} from '../types/models'
import { canTransitionStatus } from '../utils/appointmentStatusGuard'
import type { AppointmentStatus } from '../utils/appointmentStatusGuard'
import type { BookingFormValues } from '../utils/bookingValidation'
import { AdminDashboardPage } from './AdminDashboardPage'

export type { DashboardAppointment }

export interface DashboardPageProps {
  appointments?: DashboardAppointment[]
  initialAppointments?: DashboardAppointment[]
  properties?: BookingPropertyOption[]
  initialPropertyId?: string
  isAuthenticated?: boolean
  userRole?: string | null
  onRequireAuth?: () => void
  onCreateAppointment?: (values: BookingFormValues) => void | Promise<void>
  onCancelAppointment?: (appointmentId: string) => void | Promise<void>
  onConfirmAppointment?: (appointmentId: string) => void | Promise<void>
  onCompleteAppointment?: (appointmentId: string) => void | Promise<void>
  onCreateProperty?: (input: CreatePropertyInput) => Promise<Property | void>
  onLoadManagedProperties?: () => Promise<Property[]>
  onUpdateProperty?: (
    id: number,
    input: UpdatePropertyInput,
  ) => Promise<Property | void>
  onDeleteProperty?: (id: number) => Promise<void>
  now?: () => Date
}

type StatusFilter = 'All' | AppointmentStatus | 'Pending Late Cancel'

const BASE_STATUS_FILTERS: readonly StatusFilter[] = [
  'All',
  'Pending',
  'Confirmed',
  'Cancelled',
  'Completed',
]

function resolveStaffRole(role?: string | null): 'Admin' | 'Agent' | null {
  const normalized = role?.trim().toLowerCase() ?? ''
  if (normalized === 'admin') return 'Admin'
  if (normalized === 'agent') return 'Agent'
  return null
}

export function DashboardPage({
  appointments: controlledAppointments,
  initialAppointments = [],
  properties = [],
  initialPropertyId,
  isAuthenticated = true,
  userRole = 'Customer',
  onRequireAuth,
  onCreateAppointment,
  onCancelAppointment,
  onConfirmAppointment,
  onCompleteAppointment,
  onCreateProperty,
  onLoadManagedProperties,
  onUpdateProperty,
  onDeleteProperty,
  now,
}: DashboardPageProps) {
  const [localAppointments, setLocalAppointments] =
    useState<DashboardAppointment[]>(initialAppointments)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')

  const staffRole = isAuthenticated ? resolveStaffRole(userRole) : null
  const canManageStatus = staffRole !== null
  const isControlled = controlledAppointments !== undefined
  const appointments = isControlled
    ? controlledAppointments
    : localAppointments

  const handleCreateAppointment = async (values: BookingFormValues) => {
    await onCreateAppointment?.(values)

    if (!isControlled) {
      const matchedProperty = properties.find(
        (property) => property.id === values.propertyId,
      )
      const newAppointment: DashboardAppointment = {
        id: `apt-${Date.now()}-${localAppointments.length + 1}`,
        propertyId: values.propertyId,
        propertyTitle: matchedProperty?.title,
        visitorName: values.visitorName,
        startTime: values.startTime,
        endTime: values.endTime,
        status: 'Pending',
      }
      setLocalAppointments((prev) => [newAppointment, ...prev])
    }
  }

  const handleStatusChange = async (
    appointment: DashboardAppointment,
    nextStatus: AppointmentStatus,
  ) => {
    if (
      (nextStatus === 'Confirmed' || nextStatus === 'Completed') &&
      !canManageStatus
    ) {
      return
    }
    if (!canTransitionStatus(appointment.status, nextStatus)) {
      return
    }

    if (nextStatus === 'Cancelled') {
      await onCancelAppointment?.(appointment.id)
    } else if (nextStatus === 'Confirmed') {
      await onConfirmAppointment?.(appointment.id)
    } else if (nextStatus === 'Completed') {
      await onCompleteAppointment?.(appointment.id)
    }

    if (!isControlled) {
      setLocalAppointments((prev) =>
        prev.map((item) =>
          item.id === appointment.id ? { ...item, status: nextStatus } : item,
        ),
      )
    }
  }

  if (staffRole !== null) {
    return (
      <AdminDashboardPage
        roleLabel={staffRole}
        appointments={appointments}
        onStatusChange={handleStatusChange}
        onCreateProperty={onCreateProperty}
        onLoadManagedProperties={onLoadManagedProperties}
        onUpdateProperty={onUpdateProperty}
        onDeleteProperty={onDeleteProperty}
      />
    )
  }

  const hasLateCancel = appointments.some((item) => item.isPendingLateCancel)
  const statusFilters: readonly StatusFilter[] = hasLateCancel
    ? [...BASE_STATUS_FILTERS, 'Pending Late Cancel']
    : BASE_STATUS_FILTERS

  const effectiveFilter =
    statusFilter === 'Pending Late Cancel' && !hasLateCancel
      ? 'All'
      : statusFilter

  const filteredAppointments =
    effectiveFilter === 'All'
      ? appointments
      : effectiveFilter === 'Pending Late Cancel'
        ? appointments.filter((item) => item.isPendingLateCancel)
        : appointments.filter((item) => item.status === effectiveFilter)

  const summary = {
    total: appointments.length,
    pending: appointments.filter((item) => item.status === 'Pending').length,
    confirmed: appointments.filter((item) => item.status === 'Confirmed')
      .length,
    cancelled: appointments.filter((item) => item.status === 'Cancelled')
      .length,
  }

  return (
    <main className="page-container dashboard-page">
      <header className="page-header">
        <h1>Appointment Dashboard</h1>
        <p>Schedule viewing appointments and track your bookings.</p>
      </header>

      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          {!isAuthenticated && (
            <div className="booking-auth-callout">
              <div className="booking-auth-callout-text">
                <strong>Sign in required to book</strong>
                <p>
                  Log in or create a Customer account to submit viewing requests
                  and see your saved appointments.
                </p>
              </div>
              {onRequireAuth && (
                <button
                  type="button"
                  className="btn-primary booking-auth-cta"
                  onClick={onRequireAuth}
                >
                  Sign In / Register
                </button>
              )}
            </div>
          )}

          <BookingForm
            key={initialPropertyId ?? 'default'}
            properties={properties}
            initialPropertyId={initialPropertyId}
            onSubmit={handleCreateAppointment}
            now={now}
          />
        </aside>

        <div className="dashboard-main">
          <section
            className="dashboard-kpi-grid"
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
            <div className="kpi-card is-cancelled">
              <span className="kpi-label">Cancelled</span>
              <strong className="kpi-value">{summary.cancelled}</strong>
            </div>
          </section>

          <section
            aria-label="Appointment list"
            className="dashboard-appointments-panel"
          >
            <div className="dashboard-appointments-header">
              <h2>
                {isAuthenticated
                  ? `Appointments (${filteredAppointments.length})`
                  : 'Appointments'}
              </h2>
              {isAuthenticated && (
                <div className="filter-pill-group">
                  {statusFilters.map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setStatusFilter(filter)}
                      aria-pressed={effectiveFilter === filter}
                      className={`filter-pill${effectiveFilter === filter ? ' is-active' : ''}`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!isAuthenticated ? (
              <div className="dashboard-empty-state">
                <p className="dashboard-empty-title">
                  Sign in to view your appointments.
                </p>
                <p className="dashboard-empty-subtitle">
                  Sign in with your Customer, Agent, or Admin account to view
                  and manage viewing appointments.
                </p>
              </div>
            ) : filteredAppointments.length === 0 ? (
              <div className="dashboard-empty-state">
                <p className="dashboard-empty-title">No appointments found.</p>
                <p className="dashboard-empty-subtitle">
                  {effectiveFilter !== 'All'
                    ? 'Try switching to another status filter to view more appointments.'
                    : 'Use the booking form on the left to schedule your first property viewing.'}
                </p>
              </div>
            ) : (
              <ul className="appointment-list">
                {filteredAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    canManageStatus={false}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
