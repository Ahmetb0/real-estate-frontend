import { StatusBadge } from './StatusBadge'
import { getAppointmentActionGuards } from '../utils/appointmentStatusGuard'
import type { AppointmentStatus } from '../utils/appointmentStatusGuard'

export interface DashboardAppointment {
  id: string
  propertyId: string
  propertyTitle?: string
  visitorName?: string
  notes?: string | null
  startTime: string
  endTime: string
  status: AppointmentStatus
  isPendingLateCancel?: boolean
}

export interface AppointmentCardProps {
  appointment: DashboardAppointment
  canManageStatus: boolean
  onStatusChange: (
    appointment: DashboardAppointment,
    nextStatus: AppointmentStatus,
  ) => void
}

function formatScheduleRange(startTime: string, endTime: string): string {
  const start = new Date(startTime)
  const end = new Date(endTime)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startTime} — ${endTime}`
  }

  const dateFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const timeFormatter = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })

  const startDate = dateFormatter.format(start)
  const endDate = dateFormatter.format(end)

  if (startDate === endDate) {
    return `${startDate} · ${timeFormatter.format(start)} – ${timeFormatter.format(end)}`
  }

  return `${startDate}, ${timeFormatter.format(start)} – ${endDate}, ${timeFormatter.format(end)}`
}

export function AppointmentCard({
  appointment,
  canManageStatus,
  onStatusChange,
}: AppointmentCardProps) {
  const guards = getAppointmentActionGuards(appointment.status)
  const visitorName = appointment.visitorName?.trim() ?? ''
  const notes = appointment.notes?.trim() ?? ''
  const showNotes = notes !== '' && notes !== visitorName

  return (
    <li
      data-testid={`appointment-card-${appointment.id}`}
      className="appointment-card"
    >
      <div className="appointment-card-header">
        <div className="appointment-card-title-group">
          <strong className="appointment-card-title">
            {appointment.propertyTitle ?? appointment.propertyId}
          </strong>
          {visitorName && (
            <span className="appointment-card-visitor">
              {canManageStatus ? 'Customer' : 'Visitor'}: {visitorName}
            </span>
          )}
          {showNotes && (
            <span className="appointment-card-notes">Notes: {notes}</span>
          )}
        </div>
        <div className="appointment-card-badges">
          <StatusBadge status={appointment.status} />
          {appointment.isPendingLateCancel && (
            <span className="late-cancel-badge">Pending Late Cancel</span>
          )}
        </div>
      </div>

      <div className="appointment-card-time">
        <span>
          {formatScheduleRange(appointment.startTime, appointment.endTime)}
        </span>
      </div>

      <div className="appointment-card-actions">
        {canManageStatus && (
          <>
            <button
              type="button"
              className="action-btn action-btn-confirm"
              disabled={!guards.canConfirm}
              onClick={() => onStatusChange(appointment, 'Confirmed')}
            >
              Confirm
            </button>
            <button
              type="button"
              className="action-btn action-btn-complete"
              disabled={!guards.canComplete}
              onClick={() => onStatusChange(appointment, 'Completed')}
            >
              Complete
            </button>
          </>
        )}
        <button
          type="button"
          className="action-btn action-btn-cancel"
          disabled={!guards.canCancel}
          onClick={() => onStatusChange(appointment, 'Cancelled')}
        >
          Cancel
        </button>
      </div>
    </li>
  )
}
