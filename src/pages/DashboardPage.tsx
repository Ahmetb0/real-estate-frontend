import { useState } from 'react'
import { BookingForm } from '../components/BookingForm'
import type { BookingPropertyOption } from '../components/BookingForm'
import { StatusBadge } from '../components/StatusBadge'
import {
  canTransitionStatus,
  getAppointmentActionGuards,
} from '../utils/appointmentStatusGuard'
import type { AppointmentStatus } from '../utils/appointmentStatusGuard'
import type { BookingFormValues } from '../utils/bookingValidation'

export interface DashboardAppointment {
  id: string
  propertyId: string
  propertyTitle?: string
  visitorName: string
  startTime: string
  endTime: string
  status: AppointmentStatus
}

export interface DashboardPageProps {
  appointments?: DashboardAppointment[]
  initialAppointments?: DashboardAppointment[]
  properties?: BookingPropertyOption[]
  onCreateAppointment?: (values: BookingFormValues) => void | Promise<void>
  onCancelAppointment?: (appointmentId: string) => void | Promise<void>
  onConfirmAppointment?: (appointmentId: string) => void | Promise<void>
  onCompleteAppointment?: (appointmentId: string) => void | Promise<void>
  now?: () => Date
}

type StatusFilter = 'All' | AppointmentStatus

const STATUS_FILTERS: readonly StatusFilter[] = [
  'All',
  'Pending',
  'Confirmed',
  'Cancelled',
  'Completed',
]

export function DashboardPage({
  appointments: controlledAppointments,
  initialAppointments = [],
  properties = [],
  onCreateAppointment,
  onCancelAppointment,
  onConfirmAppointment,
  onCompleteAppointment,
  now,
}: DashboardPageProps) {
  const [localAppointments, setLocalAppointments] =
    useState<DashboardAppointment[]>(initialAppointments)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')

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

  const filteredAppointments =
    statusFilter === 'All'
      ? appointments
      : appointments.filter((item) => item.status === statusFilter)

  return (
    <main
      style={{
        display: 'grid',
        gap: '24px',
        padding: '24px',
        textAlign: 'left',
      }}
    >
      <header>
        <h1>Appointment Dashboard</h1>
        <p>Schedule viewing appointments and manage their statuses.</p>
      </header>

      <BookingForm
        properties={properties}
        onSubmit={handleCreateAppointment}
        now={now}
      />

      <section aria-label="Appointment list">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px',
          }}
        >
          <h2>Appointments ({filteredAppointments.length})</h2>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                aria-pressed={statusFilter === filter}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border)',
                  backgroundColor:
                    statusFilter === filter
                      ? 'var(--accent-bg)'
                      : 'transparent',
                  cursor: 'pointer',
                }}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <p>No appointments found.</p>
        ) : (
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'grid',
              gap: '12px',
            }}
          >
            {filteredAppointments.map((appointment) => {
              const guards = getAppointmentActionGuards(appointment.status)
              return (
                <li
                  key={appointment.id}
                  data-testid={`appointment-card-${appointment.id}`}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '14px',
                    display: 'grid',
                    gap: '8px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <strong>
                      {appointment.propertyTitle ?? appointment.propertyId}
                    </strong>
                    <StatusBadge status={appointment.status} />
                  </div>

                  <div>
                    <span>Visitor: {appointment.visitorName}</span>
                  </div>
                  <div style={{ fontSize: '0.9rem' }}>
                    <span>
                      {appointment.startTime} — {appointment.endTime}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={!guards.canConfirm}
                      onClick={() =>
                        handleStatusChange(appointment, 'Confirmed')
                      }
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      disabled={!guards.canComplete}
                      onClick={() =>
                        handleStatusChange(appointment, 'Completed')
                      }
                    >
                      Complete
                    </button>
                    <button
                      type="button"
                      disabled={!guards.canCancel}
                      onClick={() =>
                        handleStatusChange(appointment, 'Cancelled')
                      }
                    >
                      Cancel
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </main>
  )
}
