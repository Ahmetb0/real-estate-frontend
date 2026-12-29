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

export function BookingForm({
  properties = [],
  initialPropertyId = '',
  onSubmit,
  isSubmitting = false,
  submitError = null,
  now = () => new Date(),
}: BookingFormProps) {
  const [values, setValues] = useState<BookingFormValues>({
    propertyId: initialPropertyId,
    visitorName: '',
    startTime: '',
    endTime: '',
  })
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
      setValues({
        propertyId: initialPropertyId,
        visitorName: '',
        startTime: '',
        endTime: '',
      })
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
      style={{
        display: 'grid',
        gap: '12px',
        textAlign: 'left',
        padding: '16px',
        border: '1px solid var(--border)',
        borderRadius: '8px',
      }}
    >
      <h2>Book a Viewing Appointment</h2>

      <div>
        <label htmlFor="booking-property">Property</label>
        {properties.length > 0 ? (
          <select
            id="booking-property"
            name="propertyId"
            value={values.propertyId}
            onChange={(event) => updateField('propertyId', event.target.value)}
            aria-invalid={Boolean(errors.propertyId)}
            style={{ display: 'block', width: '100%', padding: '8px' }}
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
            style={{ display: 'block', width: '100%', padding: '8px' }}
          />
        )}
        {errors.propertyId && (
          <p role="alert" style={{ color: '#dc2626', fontSize: '0.85rem' }}>
            {errors.propertyId}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="booking-visitor-name">Visitor Name</label>
        <input
          id="booking-visitor-name"
          name="visitorName"
          type="text"
          value={values.visitorName}
          onChange={(event) => updateField('visitorName', event.target.value)}
          aria-invalid={Boolean(errors.visitorName)}
          placeholder="Full name"
          style={{ display: 'block', width: '100%', padding: '8px' }}
        />
        {errors.visitorName && (
          <p role="alert" style={{ color: '#dc2626', fontSize: '0.85rem' }}>
            {errors.visitorName}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="booking-start-time">Start Time</label>
        <input
          id="booking-start-time"
          name="startTime"
          type="datetime-local"
          value={values.startTime}
          onChange={(event) => updateField('startTime', event.target.value)}
          aria-invalid={Boolean(errors.startTime)}
          style={{ display: 'block', width: '100%', padding: '8px' }}
        />
        {errors.startTime && (
          <p role="alert" style={{ color: '#dc2626', fontSize: '0.85rem' }}>
            {errors.startTime}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="booking-end-time">End Time</label>
        <input
          id="booking-end-time"
          name="endTime"
          type="datetime-local"
          value={values.endTime}
          onChange={(event) => updateField('endTime', event.target.value)}
          aria-invalid={Boolean(errors.endTime)}
          style={{ display: 'block', width: '100%', padding: '8px' }}
        />
        {errors.endTime && (
          <p role="alert" style={{ color: '#dc2626', fontSize: '0.85rem' }}>
            {errors.endTime}
          </p>
        )}
      </div>

      {displayedSubmitError && (
        <p role="alert" style={{ color: '#dc2626', fontSize: '0.9rem' }}>
          {displayedSubmitError}
        </p>
      )}

      {submittedNotice && (
        <p role="status" style={{ color: '#15803d', fontSize: '0.9rem' }}>
          {submittedNotice}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        style={{
          padding: '10px 16px',
          borderRadius: '6px',
          border: 'none',
          backgroundColor: 'var(--accent)',
          color: '#fff',
          fontWeight: 600,
          cursor: isSubmitting ? 'not-allowed' : 'pointer',
        }}
      >
        {isSubmitting ? 'Booking...' : 'Book Appointment'}
      </button>
    </form>
  )
}
