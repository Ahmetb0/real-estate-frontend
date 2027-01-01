import { useState } from 'react'
import type { FormEvent } from 'react'
import { validateBookingForm } from '../utils/bookingValidation'
import type {
  BookingFormErrors,
  BookingFormValues,
} from '../utils/bookingValidation'

export interface BookingPropertyOption {
  id: string
  title: string
  city?: string
}

export interface BookingFormProps {
  properties?: BookingPropertyOption[]
  initialPropertyId?: string
  onSubmit: (values: BookingFormValues) => void | Promise<void>
  isSubmitting?: boolean
  submitError?: string | null
  now?: () => Date
}

function createInitialValues(propertyId: string): BookingFormValues {
  return {
    propertyId,
    visitorName: '',
    startTime: '',
    endTime: '',
  }
}

export function BookingForm({
  properties = [],
  initialPropertyId = '',
  onSubmit,
  isSubmitting = false,
  submitError = null,
  now = () => new Date(),
}: BookingFormProps) {
  const [values, setValues] = useState<BookingFormValues>(() =>
    createInitialValues(initialPropertyId),
  )
  const [errors, setErrors] = useState<BookingFormErrors>({})
  const [localError, setLocalError] = useState<string | null>(null)
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null)

  const updateField = (field: keyof BookingFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    setSubmittedNotice(null)
    setLocalError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)
    setSubmittedNotice(null)

    const validationErrors = validateBookingForm(values, now())
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    try {
      await onSubmit({
        propertyId: values.propertyId.trim(),
        visitorName: values.visitorName.trim(),
        startTime: values.startTime,
        endTime: values.endTime,
      })
      setValues(createInitialValues(initialPropertyId))
      setSubmittedNotice('Appointment request submitted.')
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : 'Failed to create appointment.',
      )
    }
  }

  const displayedSubmitError = submitError ?? localError

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Book viewing appointment"
      className="booking-form"
    >
      <div className="booking-form-header">
        <h2>Book a Viewing Appointment</h2>
        <p className="booking-form-subtitle">
          Choose a listing and your preferred viewing window.
        </p>
      </div>

      <div className="form-field">
        <label htmlFor="booking-property">Property</label>
        {properties.length > 0 ? (
          <select
            id="booking-property"
            name="propertyId"
            value={values.propertyId}
            onChange={(event) => updateField('propertyId', event.target.value)}
            aria-invalid={Boolean(errors.propertyId)}
            className="form-input"
          >
            <option value="">Select a property</option>
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.city
                  ? `${property.title} (${property.city})`
                  : property.title}
              </option>
            ))}
          </select>
        ) : (
          <input
            id="booking-property"
            name="propertyId"
            type="text"
            value={values.propertyId}
            onChange={(event) => updateField('propertyId', event.target.value)}
            aria-invalid={Boolean(errors.propertyId)}
            placeholder="Enter property ID"
            className="form-input"
          />
        )}
        {errors.propertyId && (
          <p role="alert" className="form-error">
            {errors.propertyId}
          </p>
        )}
      </div>

      <div className="form-field">
        <label htmlFor="booking-visitor-name">Visitor Name</label>
        <input
          id="booking-visitor-name"
          name="visitorName"
          type="text"
          value={values.visitorName}
          onChange={(event) => updateField('visitorName', event.target.value)}
          aria-invalid={Boolean(errors.visitorName)}
          placeholder="Full name"
          className="form-input"
        />
        {errors.visitorName && (
          <p role="alert" className="form-error">
            {errors.visitorName}
          </p>
        )}
      </div>

      <div className="form-field">
        <label htmlFor="booking-start-time">Start Time</label>
        <input
          id="booking-start-time"
          name="startTime"
          type="datetime-local"
          value={values.startTime}
          onChange={(event) => updateField('startTime', event.target.value)}
          aria-invalid={Boolean(errors.startTime)}
          className="form-input"
        />
        {errors.startTime && (
          <p role="alert" className="form-error">
            {errors.startTime}
          </p>
        )}
      </div>

      <div className="form-field">
        <label htmlFor="booking-end-time">End Time</label>
        <input
          id="booking-end-time"
          name="endTime"
          type="datetime-local"
          value={values.endTime}
          onChange={(event) => updateField('endTime', event.target.value)}
          aria-invalid={Boolean(errors.endTime)}
          className="form-input"
        />
        {errors.endTime && (
          <p role="alert" className="form-error">
            {errors.endTime}
          </p>
        )}
      </div>

      {displayedSubmitError && (
        <p role="alert" className="form-error">
          {displayedSubmitError}
        </p>
      )}

      {submittedNotice && (
        <p role="status" className="form-notice">
          {submittedNotice}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn-primary booking-submit-btn"
      >
        {isSubmitting ? 'Booking...' : 'Book Appointment'}
      </button>
    </form>
  )
}
