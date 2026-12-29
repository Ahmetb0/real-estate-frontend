export interface BookingFormValues {
  propertyId: string
  visitorName: string
  startTime: string
  endTime: string
}

export type BookingFormErrors = Partial<Record<keyof BookingFormValues, string>>

export function validateBookingForm(
  values: BookingFormValues,
  now: Date = new Date(),
): BookingFormErrors {
  const errors: BookingFormErrors = {}
  const start = new Date(values.startTime)
  const end = new Date(values.endTime)

  if (values.propertyId.trim() === '') {
    errors.propertyId = 'Please select a property.'
  }

  if (values.visitorName.trim() === '') {
    errors.visitorName = 'Visitor name is required.'
  }

  if (values.startTime.trim() === '') {
    errors.startTime = 'Start time is required.'
  } else if (Number.isNaN(start.getTime())) {
    errors.startTime = 'Start time is not a valid date.'
  } else if (start <= now) {
    errors.startTime = 'Start time must be in the future.'
  }

  if (values.endTime.trim() === '') {
    errors.endTime = 'End time is required.'
  } else if (Number.isNaN(end.getTime())) {
    errors.endTime = 'End time is not a valid date.'
  } else if (end <= start) {
    errors.endTime = 'End time must be after start time.'
  }

  return errors
}

export function isBookingFormValid(
  values: BookingFormValues,
  now: Date = new Date(),
): boolean {
  return Object.keys(validateBookingForm(values, now)).length === 0
}
