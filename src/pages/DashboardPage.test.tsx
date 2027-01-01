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
import type { Property } from '../types/models'

const FIXED_NOW = new Date('2026-06-01T09:00:00Z')

const SAMPLE_APPOINTMENTS: DashboardAppointment[] = [
  {
    id: 'apt-1',
    propertyId: 'prop-1',
    propertyTitle: 'Seaside Villa',
    visitorName: 'Ali Yilmaz',
    notes: 'Initial property walkthrough.',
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

  it('renders dedicated Agent Dashboard with status guard restrictions and no customer booking form', () => {
    render(
      <DashboardPage
        userRole="Agent"
        initialAppointments={SAMPLE_APPOINTMENTS}
        now={() => FIXED_NOW}
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Agent Dashboard' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Book a Viewing Appointment' }),
    ).not.toBeInTheDocument()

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

  it('renders Admin Dashboard with Pending Late Cancel filter and management actions', () => {
    render(
      <DashboardPage
        userRole="admin"
        initialAppointments={[
          { ...SAMPLE_APPOINTMENTS[0], isPendingLateCancel: true },
          SAMPLE_APPOINTMENTS[1],
        ]}
        now={() => FIXED_NOW}
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Admin Dashboard' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Book a Viewing Appointment' }),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Pending Late Cancel' }))

    expect(screen.getByTestId('appointment-card-apt-1')).toBeInTheDocument()
    expect(
      screen.queryByTestId('appointment-card-apt-2'),
    ).not.toBeInTheDocument()
  })

  it('hides Confirm and Complete buttons for Customer role and enforces Cancel guard', () => {
    render(
      <DashboardPage
        userRole="Customer"
        initialAppointments={SAMPLE_APPOINTMENTS}
        now={() => FIXED_NOW}
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Book a Viewing Appointment' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('tab', { name: 'Add Property' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('tab', { name: 'Manage Properties' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Add New Property' }),
    ).not.toBeInTheDocument()

    const pendingRow = screen.getByTestId('appointment-card-apt-1')
    expect(
      within(pendingRow).queryByRole('button', { name: /confirm/i }),
    ).not.toBeInTheDocument()
    expect(
      within(pendingRow).queryByRole('button', { name: /complete/i }),
    ).not.toBeInTheDocument()
    expect(
      within(pendingRow).getByRole('button', { name: /cancel/i }),
    ).toBeEnabled()

    const confirmedRow = screen.getByTestId('appointment-card-apt-2')
    expect(
      within(confirmedRow).queryByRole('button', { name: /confirm/i }),
    ).not.toBeInTheDocument()
    expect(
      within(confirmedRow).queryByRole('button', { name: /complete/i }),
    ).not.toBeInTheDocument()
    expect(
      within(confirmedRow).getByRole('button', { name: /cancel/i }),
    ).toBeEnabled()

    const cancelledRow = screen.getByTestId('appointment-card-apt-3')
    expect(
      within(cancelledRow).getByRole('button', { name: /cancel/i }),
    ).toBeDisabled()

    const completedRow = screen.getByTestId('appointment-card-apt-4')
    expect(
      within(completedRow).getByRole('button', { name: /cancel/i }),
    ).toBeDisabled()
  })

  it('shows a sign-in prompt and hides management controls when unauthenticated', () => {
    const onRequireAuth = vi.fn()

    render(
      <DashboardPage
        isAuthenticated={false}
        userRole="Admin"
        initialAppointments={SAMPLE_APPOINTMENTS}
        onRequireAuth={onRequireAuth}
        now={() => FIXED_NOW}
      />,
    )

    expect(screen.getByText('Sign in required to book')).toBeInTheDocument()
    expect(
      screen.getByText('Sign in to view your appointments.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^confirm$/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^complete$/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByTestId('appointment-card-apt-1'),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sign In / Register' }))
    expect(onRequireAuth).toHaveBeenCalledTimes(1)
  })

  it('displays Notes label separately from Visitor label', () => {
    render(
      <DashboardPage
        userRole="Customer"
        initialAppointments={[SAMPLE_APPOINTMENTS[0]]}
        now={() => FIXED_NOW}
      />,
    )

    const card = screen.getByTestId('appointment-card-apt-1')
    expect(within(card).getByText('Visitor: Ali Yilmaz')).toBeInTheDocument()
    expect(
      within(card).getByText('Notes: Initial property walkthrough.'),
    ).toBeInTheDocument()
  })

  it('cancels a Pending appointment and updates its badge and button state', async () => {
    const onCancelAppointment = vi.fn()

    render(
      <DashboardPage
        userRole="Customer"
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
        userRole="Customer"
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

  it('allows Admin and Agent to open Add Property, validate, submit, and see success banner', async () => {
    const onCreateProperty = vi.fn().mockResolvedValue(undefined)

    render(
      <DashboardPage
        userRole="Admin"
        initialAppointments={[]}
        onCreateProperty={onCreateProperty}
        now={() => FIXED_NOW}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Add Property' }))
    expect(
      screen.getByRole('heading', { name: 'Add New Property' }),
    ).toBeInTheDocument()

    // Submitting empty form triggers validation without calling API
    fireEvent.click(screen.getByRole('button', { name: 'Publish Property' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required.')
    expect(onCreateProperty).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Modern Seaside Residence' },
    })
    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Izmir' },
    })
    fireEvent.change(screen.getByLabelText('Listing Type'), {
      target: { value: 'Rent' },
    })
    fireEvent.change(screen.getByLabelText('Address'), {
      target: { value: '120 Kordon Blvd' },
    })
    fireEvent.change(screen.getByLabelText('Price'), {
      target: { value: '2400' },
    })
    fireEvent.change(screen.getByLabelText('Currency'), {
      target: { value: 'EUR' },
    })
    fireEvent.change(screen.getByLabelText('Bedrooms'), {
      target: { value: '3' },
    })
    fireEvent.change(screen.getByLabelText('Area (m²)'), {
      target: { value: '135' },
    })
    fireEvent.change(screen.getByLabelText('Image URL (optional)'), {
      target: { value: 'https://picsum.photos/seed/new-prop/800/500' },
    })
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Sunny waterfront apartment with balcony.' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Publish Property' }))

    await waitFor(() => {
      expect(onCreateProperty).toHaveBeenCalledWith({
        title: 'Modern Seaside Residence',
        description: 'Sunny waterfront apartment with balcony.',
        city: 'Izmir',
        address: '120 Kordon Blvd',
        listingType: 'Rent',
        price: 2400,
        currency: 'EUR',
        bedrooms: 3,
        areaSqm: 135,
        imageUrl: 'https://picsum.photos/seed/new-prop/800/500',
      })
      expect(screen.getByRole('status')).toHaveTextContent(
        'Property created successfully. It is now visible on the Properties page.',
      )
    })

    expect(screen.getByLabelText('Title')).toHaveValue('')
    expect(screen.getByLabelText('Currency')).toHaveValue('USD')
  })

  it('allows Admin and Agent to manage properties: deactivate, reactivate, and delete listings', async () => {
    const sampleProperties: Property[] = [
      {
        id: 10,
        title: 'Seaside Panorama Apartment',
        description: 'Bright coastal home.',
        city: 'Izmir',
        address: '42 Kordon St',
        listingType: 'Sale',
        price: 320000,
        currency: 'USD',
        bedrooms: 3,
        areaSqm: 145,
        imageUrl: 'https://picsum.photos/seed/prop-10/800/500',
        isAvailable: true,
        agentId: 7,
        agentName: 'Selin Kaya',
        createdAtUtc: '2026-05-01T10:00:00Z',
      },
      {
        id: 11,
        title: 'Central Studio Loft',
        description: 'Compact city studio.',
        city: 'Istanbul',
        address: '18 Market St',
        listingType: 'Rent',
        price: 1450,
        currency: 'USD',
        bedrooms: 1,
        areaSqm: 58,
        isAvailable: false,
        agentId: 7,
        agentName: 'Selin Kaya',
        createdAtUtc: '2026-05-02T10:00:00Z',
      },
    ]

    const onLoadManagedProperties = vi.fn().mockResolvedValue(sampleProperties)
    const onUpdateProperty = vi.fn().mockImplementation(async (id, input) => ({
      ...sampleProperties.find((item) => item.id === id)!,
      ...input,
    }))
    const onDeleteProperty = vi.fn().mockResolvedValue(undefined)

    render(
      <DashboardPage
        userRole="Agent"
        initialAppointments={[]}
        onLoadManagedProperties={onLoadManagedProperties}
        onUpdateProperty={onUpdateProperty}
        onDeleteProperty={onDeleteProperty}
        now={() => FIXED_NOW}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Manage Properties' }))

    const activeCard = await screen.findByTestId('managed-property-10')
    const inactiveCard = screen.getByTestId('managed-property-11')

    expect(onLoadManagedProperties).toHaveBeenCalledTimes(1)
    expect(within(activeCard).getByText('Available')).toBeInTheDocument()
    expect(
      within(inactiveCard).getByText('Inactive / Off-Market'),
    ).toBeInTheDocument()

    // Deactivate active listing
    fireEvent.click(
      within(activeCard).getByRole('button', { name: 'Deactivate' }),
    )

    await waitFor(() => {
      expect(onUpdateProperty).toHaveBeenCalledWith(10, {
        title: 'Seaside Panorama Apartment',
        description: 'Bright coastal home.',
        city: 'Izmir',
        address: '42 Kordon St',
        listingType: 'Sale',
        price: 320000,
        currency: 'USD',
        bedrooms: 3,
        areaSqm: 145,
        imageUrl: 'https://picsum.photos/seed/prop-10/800/500',
        isAvailable: false,
        agentId: 7,
      })
      expect(
        within(activeCard).getByText('Inactive / Off-Market'),
      ).toBeInTheDocument()
      expect(
        within(activeCard).getByRole('button', { name: 'Reactivate' }),
      ).toBeInTheDocument()
    })

    // Delete listing with inline confirmation
    fireEvent.click(
      within(inactiveCard).getByRole('button', { name: 'Delete' }),
    )
    fireEvent.click(
      within(inactiveCard).getByRole('button', { name: 'Confirm Delete' }),
    )

    await waitFor(() => {
      expect(onDeleteProperty).toHaveBeenCalledWith(11)
      expect(
        screen.queryByTestId('managed-property-11'),
      ).not.toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent(
        '"Central Studio Loft" has been deleted.',
      )
    })
  })
})
