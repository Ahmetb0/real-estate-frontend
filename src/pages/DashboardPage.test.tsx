import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from './DashboardPage'
import type { DashboardAppointment } from './DashboardPage'

const FIXED_NOW = new Date('2026-06-01T09:00:00Z')

const SAMPLE_APPOINTMENTS: DashboardAppointment[] = [
  {
    id: 'apt-1',
    propertyId: 'prop-1',
    propertyTitle: 'Seaside Villa',
    visitorName: 'Ali Yilmaz',
    startTime: '2026-06-02T10:00:00Z',
    endTime: '2026-06-02T11:00:00Z',
    status: 'Pending',
  },
  {
    id: 'apt-2',
    propertyId: 'prop-2',
    propertyTitle: 'City Loft',
    visitorName: 'Ayse Demir',
    startTime: '2026-06-03T14:00:00Z',
    endTime: '2026-06-03T15:00:00Z',
    status: 'Confirmed',
  },
  {
    id: 'apt-3',
    propertyId: 'prop-1',
    propertyTitle: 'Seaside Villa',
    visitorName: 'Can Kaya',
    startTime: '2026-06-04T09:00:00Z',
    endTime: '2026-06-04T10:00:00Z',
    status: 'Cancelled',
  },
  {
    id: 'apt-4',
    propertyId: 'prop-2',
    propertyTitle: 'City Loft',
    visitorName: 'Zeynep Ak',
    startTime: '2026-06-05T12:00:00Z',
    endTime: '2026-06-05T13:00:00Z',
    status: 'Completed',
  },
]

describe('DashboardPage', () => {
  afterEach(() => {
    cleanup()
  })
  it('enforces appointmentStatusGuard button restrictions per status', () => {
    render(
      <DashboardPage
        initialAppointments={SAMPLE_APPOINTMENTS}
        now={() => FIXED_NOW}
      />,
    )

    const pendingRow = screen.getByTestId('appointment-card-apt-1')
    expect(
      within(pendingRow).getByRole('button', { name: /confirm/i }),
    ).toBeEnabled()
    expect(
      within(pendingRow).getByRole('button', { name: /cancel/i }),
    ).toBeEnabled()
    expect(
      within(pendingRow).getByRole('button', { name: /complete/i }),
    ).toBeDisabled()

    const confirmedRow = screen.getByTestId('appointment-card-apt-2')
    expect(
      within(confirmedRow).getByRole('button', { name: /confirm/i }),
    ).toBeDisabled()
    expect(
      within(confirmedRow).getByRole('button', { name: /cancel/i }),
    ).toBeEnabled()
    expect(
      within(confirmedRow).getByRole('button', { name: /complete/i }),
    ).toBeEnabled()

    const cancelledRow = screen.getByTestId('appointment-card-apt-3')
    expect(
      within(cancelledRow).getByRole('button', { name: /cancel/i }),
    ).toBeDisabled()
    expect(
      within(cancelledRow).getByRole('button', { name: /confirm/i }),
    ).toBeDisabled()
    expect(
      within(cancelledRow).getByRole('button', { name: /complete/i }),
    ).toBeDisabled()

    const completedRow = screen.getByTestId('appointment-card-apt-4')
    expect(
      within(completedRow).getByRole('button', { name: /cancel/i }),
    ).toBeDisabled()
    expect(
      within(completedRow).getByRole('button', { name: /confirm/i }),
    ).toBeDisabled()
    expect(
      within(completedRow).getByRole('button', { name: /complete/i }),
    ).toBeDisabled()
  })

  it('cancels a Pending appointment and updates its badge and button state', async () => {
    const onCancelAppointment = vi.fn()

    render(
      <DashboardPage
        initialAppointments={[SAMPLE_APPOINTMENTS[0]]}
        onCancelAppointment={onCancelAppointment}
        now={() => FIXED_NOW}
      />,
    )

    const card = screen.getByTestId('appointment-card-apt-1')
    const cancelBtn = within(card).getByRole('button', { name: /cancel/i })

    fireEvent.click(cancelBtn)

    await waitFor(() => {
      expect(onCancelAppointment).toHaveBeenCalledWith('apt-1')
      expect(within(card).getByRole('status')).toHaveTextContent('Cancelled')
      expect(cancelBtn).toBeDisabled()
    })
  })

  it('creates a new Pending appointment from the embedded booking form', async () => {
    render(
      <DashboardPage
        properties={[{ id: 'prop-1', title: 'Seaside Villa', city: 'Izmir' }]}
        initialAppointments={[]}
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
      expect(screen.getByText(/Mehmet Karacelik/)).toBeInTheDocument()
      expect(
        screen
          .getAllByRole('status')
          .some((el) => el.textContent === 'Pending'),
      ).toBe(true)
    })
  })
})
