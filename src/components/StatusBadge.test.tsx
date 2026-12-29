import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { AppointmentStatus } from '../utils/appointmentStatusGuard'
import { StatusBadge } from './StatusBadge'

describe('StatusBadge', () => {
  afterEach(() => {
    cleanup()
  })
  it.each<AppointmentStatus>([
    'Pending',
    'Confirmed',
    'Cancelled',
    'Completed',
  ])('renders status label and data-status attribute for %s', (status) => {
    render(<StatusBadge status={status} />)

    const badge = screen.getByRole('status')
    expect(badge).toHaveTextContent(status)
    expect(badge).toHaveAttribute('data-status', status)
  })
})
