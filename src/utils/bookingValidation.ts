export interface BookingFormValues {
  propertyId: string
  visitorName: string
  startTime: string
  endTime: string
}

export type BookingFormErrors = Partial<Record<keyof BookingFormValues, string>>

const ERROR_MESSAGES = {
  propertyRequired: 'Please select a property.',
  visitorNameRequired: 'Visitor name is required.',
  startRequired: 'Start time is required.',
  startInvalid: 'Start time is not a valid date.',
  startNotInFuture: 'Start time must be in the future.',
  endRequired: 'End time is required.',
  endInvalid: 'End time is not a valid date.',
  endNotAfterStart: 'End time must be after start time.',
} as const

function isBlank(value: string): boolean {
  return value.trim() === ''
}

function isInvalidDate(date: Date): boolean {
  return Number.isNaN(date.getTime())
}

function getStartTimeError(startTime: string, now: Date): string | undefined {
  if (isBlank(startTime)) return ERROR_MESSAGES.startRequired

  const start = new Date(startTime)
  if (isInvalidDate(start)) return ERROR_MESSAGES.startInvalid
  if (start <= now) return ERROR_MESSAGES.startNotInFuture
  return undefined
}

function getEndTimeError(
  startTime: string,
  endTime: string,
): string | undefined {
  if (isBlank(endTime)) return ERROR_MESSAGES.endRequired

  const end = new Date(endTime)
  if (isInvalidDate(end)) return ERROR_MESSAGES.endInvalid
  // An empty or invalid start never matches here; it is reported on startTime.
  if (end <= new Date(startTime)) return ERROR_MESSAGES.endNotAfterStart
  return undefined
}

export function validateBookingForm(
  values: BookingFormValues,
  now: Date = new Date(),
): BookingFormErrors {
  const errors: BookingFormErrors = {}

  if (isBlank(values.propertyId)) {
    errors.propertyId = ERROR_MESSAGES.propertyRequired
  }
  if (isBlank(values.visitorName)) {
    errors.visitorName = ERROR_MESSAGES.visitorNameRequired
  }

  const startError = getStartTimeError(values.startTime, now)
  if (startError) errors.startTime = startError

  const endError = getEndTimeError(values.startTime, values.endTime)
  if (endError) errors.endTime = endError

  return errors
}

export function isBookingFormValid(
  values: BookingFormValues,
  now: Date = new Date(),
): boolean {
  return Object.keys(validateBookingForm(values, now)).length === 0
}
