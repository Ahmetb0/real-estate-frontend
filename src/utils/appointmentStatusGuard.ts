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

const ALLOWED_STATUS_TRANSITIONS: Readonly<
  Record<AppointmentStatus, readonly AppointmentStatus[]>
> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Completed', 'Cancelled'],
  Cancelled: [],
  Completed: [],
}

export function getAllowedNextStatuses(
  current: AppointmentStatus,
): readonly AppointmentStatus[] {
  return ALLOWED_STATUS_TRANSITIONS[current]
}

export function canTransitionStatus(
  current: AppointmentStatus,
  next: AppointmentStatus,
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[current].includes(next)
}

export function isTerminalStatus(status: AppointmentStatus): boolean {
  return ALLOWED_STATUS_TRANSITIONS[status].length === 0
}

export function canConfirmAppointment(status: AppointmentStatus): boolean {
  return canTransitionStatus(status, 'Confirmed')
}

export function canCancelAppointment(status: AppointmentStatus): boolean {
  return canTransitionStatus(status, 'Cancelled')
}

export function canCompleteAppointment(status: AppointmentStatus): boolean {
  return canTransitionStatus(status, 'Completed')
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
