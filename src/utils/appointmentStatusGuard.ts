export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Cancelled'
  | 'Completed'

export interface AppointmentActionGuards {
  canConfirm: boolean
  canCancel: boolean
  canComplete: boolean
  isTerminal: boolean
}

export function getAllowedNextStatuses(
  current: AppointmentStatus,
): readonly AppointmentStatus[] {
  if (current === 'Pending') {
    return ['Confirmed', 'Cancelled']
  }
  if (current === 'Confirmed') {
    return ['Completed', 'Cancelled']
  }
  return []
}

export function canTransitionStatus(
  current: AppointmentStatus,
  next: AppointmentStatus,
): boolean {
  return getAllowedNextStatuses(current).includes(next)
}

export function isTerminalStatus(status: AppointmentStatus): boolean {
  return status === 'Cancelled' || status === 'Completed'
}

export function canConfirmAppointment(status: AppointmentStatus): boolean {
  return status === 'Pending'
}

export function canCancelAppointment(status: AppointmentStatus): boolean {
  return status === 'Pending' || status === 'Confirmed'
}

export function canCompleteAppointment(status: AppointmentStatus): boolean {
  return status === 'Confirmed'
}

export function getAppointmentActionGuards(
  status: AppointmentStatus,
): AppointmentActionGuards {
  return {
    canConfirm: canConfirmAppointment(status),
    canCancel: canCancelAppointment(status),
    canComplete: canCompleteAppointment(status),
    isTerminal: isTerminalStatus(status),
  }
}
