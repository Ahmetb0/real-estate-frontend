import type { CSSProperties } from 'react'
import type { AppointmentStatus } from '../utils/appointmentStatusGuard'

export interface StatusBadgeProps {
  status: AppointmentStatus
  className?: string
}

const STATUS_STYLES: Record<AppointmentStatus, CSSProperties> = {
  Pending: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    borderColor: '#f59e0b',
  },
  Confirmed: {
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    borderColor: '#3b82f6',
  },
  Cancelled: {
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    borderColor: '#ef4444',
  },
  Completed: {
    backgroundColor: '#dcfce7',
    color: '#166534',
    borderColor: '#22c55e',
  },
}

const BASE_BADGE_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '2px 10px',
  borderRadius: '9999px',
  borderWidth: '1px',
  borderStyle: 'solid',
  fontSize: '0.85rem',
  fontWeight: 600,
  lineHeight: 1.4,
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      role="status"
      data-status={status}
      className={className}
      style={{ ...BASE_BADGE_STYLE, ...STATUS_STYLES[status] }}
    >
      {status}
    </span>
  )
}
