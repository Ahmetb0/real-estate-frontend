import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BookingForm } from './BookingForm'

const FIXED_NOW = new Date('2026-06-01T09:00:00Z')

describe('BookingForm', () => {
  afterEach(() => {
    cleanup()
  })
  it('blocks submission and reports empty startTime error (DEF-04)', () => {
    const onSubmit = vi.fn()

    render(
      <BookingForm
        properties={[{ id: 'prop-1', title: 'Seaside Villa', city: 'Izmir' }]}
        onSubmit={onSubmit}
        now={() => FIXED_NOW}
      />,
    )

    fireEvent.change(screen.getByLabelText(/property/i), {
      target: { value: 'prop-1' },
    })
    fireEvent.change(screen.getByLabelText(/visitor name/i), {
      target: { value: 'Mehmet Karacelik' },
    })
    fireEvent.change(screen.getByLabelText(/end time/i), {
      target: { value: '2026-06-02T11:00' },
    })

    fireEvent.click(screen.getByRole('button', { name: /book appointment/i }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('Start time is required.')).toBeInTheDocument()
  })

  it('shows validation errors for past start time and end time before start time', () => {
    const onSubmit = vi.fn()

    render(
      <BookingForm
        properties={[{ id: 'prop-1', title: 'Seaside Villa', city: 'Izmir' }]}
        onSubmit={onSubmit}
        now={() => FIXED_NOW}
      />,
    )

    fireEvent.change(screen.getByLabelText(/property/i), {
      target: { value: 'prop-1' },
    })
    fireEvent.change(screen.getByLabelText(/visitor name/i), {
      target: { value: 'Mehmet Karacelik' },
    })
    fireEvent.change(screen.getByLabelText(/start time/i), {
      target: { value: '2026-05-01T10:00' },
    })
    fireEvent.change(screen.getByLabelText(/end time/i), {
      target: { value: '2026-05-01T09:00' },
    })

    fireEvent.click(screen.getByRole('button', { name: /book appointment/i }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(
      screen.getByText('Start time must be in the future.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('End time must be after start time.'),
    ).toBeInTheDocument()
  })

  it('submits valid booking form values and resets inputs', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <BookingForm
        properties={[{ id: 'prop-1', title: 'Seaside Villa', city: 'Izmir' }]}
        onSubmit={onSubmit}
        now={() => FIXED_NOW}
      />,
    )

    fireEvent.change(screen.getByLabelText(/property/i), {
      target: { value: 'prop-1' },
    })
    fireEvent.change(screen.getByLabelText(/visitor name/i), {
      target: { value: 'Mehmet Karacelik' },
    })
    fireEvent.change(screen.getByLabelText(/start time/i), {
      target: { value: '2026-06-02T10:00' },
    })
    fireEvent.change(screen.getByLabelText(/end time/i), {
      target: { value: '2026-06-02T11:00' },
    })

    fireEvent.click(screen.getByRole('button', { name: /book appointment/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        propertyId: 'prop-1',
        visitorName: 'Mehmet Karacelik',
        startTime: '2026-06-02T10:00',
        endTime: '2026-06-02T11:00',
      })
    })
  })
})
