import { describe, expect, it } from 'vitest'
import { isBookingFormValid, validateBookingForm } from './bookingValidation'
import type { BookingFormValues } from './bookingValidation'

const NOW = new Date('2026-12-26T12:00')

function buildForm(
  overrides: Partial<BookingFormValues> = {},
): BookingFormValues {
  return {
    propertyId: '1',
    visitorName: 'Demo Visitor',
    startTime: '2026-12-27T10:00',
    endTime: '2026-12-27T11:00',
    ...overrides,
  }
}

describe('bookingValidation', () => {
  it('returns no errors for a complete booking in the future', () => {
    expect(validateBookingForm(buildForm(), NOW)).toEqual({})
    expect(isBookingFormValid(buildForm(), NOW)).toBe(true)
  })

  describe('required fields', () => {
    it.each([
      ['propertyId', 'Please select a property.'],
      ['visitorName', 'Visitor name is required.'],
      ['startTime', 'Start time is required.'],
      ['endTime', 'End time is required.'],
    ] as const)('rejects an empty or blank %s', (field, message) => {
      for (const value of ['', '   ']) {
        const form = buildForm({ [field]: value })
        expect(validateBookingForm(form, NOW)).toEqual({ [field]: message })
        expect(isBookingFormValid(form, NOW)).toBe(false)
      }
    })

    it('reports every missing field at once', () => {
      const form = buildForm({
        propertyId: '',
        visitorName: '',
        startTime: '',
        endTime: '',
      })

      expect(Object.keys(validateBookingForm(form, NOW)).sort()).toEqual([
        'endTime',
        'propertyId',
        'startTime',
        'visitorName',
      ])
    })
  })

  describe('date format', () => {
    it('rejects values that are not valid dates', () => {
      const form = buildForm({ startTime: 'not-a-date', endTime: 'invalid' })

      expect(validateBookingForm(form, NOW)).toEqual({
        startTime: 'Start time is not a valid date.',
        endTime: 'End time is not a valid date.',
      })
    })
  })

  describe('past dates', () => {
    it('rejects a start time in the past', () => {
      const form = buildForm({ startTime: '2026-12-25T10:00' })

      expect(validateBookingForm(form, NOW)).toEqual({
        startTime: 'Start time must be in the future.',
      })
    })

    it('rejects a start time equal to now but accepts one minute later', () => {
      expect(
        validateBookingForm(
          buildForm({
            startTime: '2026-12-26T12:00',
            endTime: '2026-12-26T13:00',
          }),
          NOW,
        ),
      ).toEqual({ startTime: 'Start time must be in the future.' })

      expect(
        validateBookingForm(
          buildForm({
            startTime: '2026-12-26T12:01',
            endTime: '2026-12-26T13:00',
          }),
          NOW,
        ),
      ).toEqual({})
    })
  })

  describe('time range', () => {
    it.each([
      ['before', '2026-12-27T09:00'],
      ['equal to', '2026-12-27T10:00'],
    ])('rejects an end time %s the start time', (_label, endTime) => {
      expect(validateBookingForm(buildForm({ endTime }), NOW)).toEqual({
        endTime: 'End time must be after start time.',
      })
    })

    it('accepts an end time one minute after the start time', () => {
      const form = buildForm({ endTime: '2026-12-27T10:01' })
      expect(validateBookingForm(form, NOW)).toEqual({})
    })
  })
})
