import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { logout } from './api/client'
import App from './App'
import type { Appointment, Property, Session } from './types/models'

const MOCK_PROPERTIES: Property[] = [
  {
    id: 101,
    title: 'Seaside Panorama Apartment',
    description: 'Bright coastal home with sea view.',
    city: 'Izmir',
    address: '42 Kordon St, Izmir',
    listingType: 'Sale',
    price: 320000,
    currency: 'USD',
    bedrooms: 3,
    areaSqm: 145,
    isAvailable: true,
    agentId: 7,
    agentName: 'Selin Kaya',
    createdAtUtc: '2026-05-01T10:00:00Z',
  },
]

const MOCK_SESSION: Session = {
  token: 'test-jwt-token',
  expiresAtUtc: '2099-01-01T00:00:00Z',
  user: {
    id: 12,
    fullName: 'Deniz Arslan',
    email: 'deniz@example.com',
    role: 'Customer',
  },
}

const MOCK_APPOINTMENTS: Appointment[] = [
  {
    id: 501,
    propertyListingId: 101,
    agentId: 7,
    customerUserId: 12,
    startUtc: '2027-06-02T10:00:00Z',
    endUtc: '2027-06-02T11:00:00Z',
    notes: 'Deniz Arslan',
    status: 'Pending',
    createdAtUtc: '2026-06-01T09:00:00Z',
  },
]

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApiFetch() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input.toString()

    if (url.includes('/api/listings')) {
      return jsonResponse(MOCK_PROPERTIES)
    }
    if (url.includes('/api/auth/login')) {
      return jsonResponse(MOCK_SESSION)
    }
    if (url.includes('/api/appointments')) {
      return jsonResponse(MOCK_APPOINTMENTS)
    }
    return jsonResponse({ error: 'Not found' }, 404)
  })
}

describe('App', () => {
  beforeEach(() => {
    logout()
    window.location.hash = ''
    mockApiFetch()
  })

  afterEach(() => {
    cleanup()
    logout()
    window.location.hash = ''
    vi.restoreAllMocks()
  })

  it('renders the Navbar and default Properties view', async () => {
    render(<App />)

    expect(screen.getByText('PropView')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Properties' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Login / Register' }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', { name: 'Properties' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('Seaside Panorama Apartment'),
    ).toBeInTheDocument()
  })

  it('switches navigation between Dashboard and Auth views', async () => {
    render(<App />)
    await screen.findByText('Seaside Panorama Apartment')

    fireEvent.click(screen.getByRole('link', { name: 'Dashboard' }))
    expect(
      screen.getByRole('heading', { name: 'Appointment Dashboard' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Dashboard' }),
    ).toHaveAttribute('aria-current', 'page')

    fireEvent.click(screen.getByRole('link', { name: 'Login / Register' }))
    expect(
      screen.getByRole('heading', { name: 'Sign In' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Login / Register' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('navigates to Dashboard with the property pre-selected when clicking Book Viewing', async () => {
    render(<App />)
    await screen.findByText('Seaside Panorama Apartment')

    fireEvent.click(screen.getByRole('button', { name: 'Book Viewing' }))

    expect(
      screen.getByRole('heading', { name: 'Appointment Dashboard' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Property')).toHaveValue('101')
  })

  it('updates session state immediately on login and logout', async () => {
    render(<App />)
    await screen.findByText('Seaside Panorama Apartment')

    fireEvent.click(screen.getByRole('link', { name: 'Login / Register' }))
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'deniz@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secret123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Appointment Dashboard' }),
      ).toBeInTheDocument()
    })

    expect(screen.getByText('Deniz Arslan')).toBeInTheDocument()
    expect(screen.getByText('Customer')).toBeInTheDocument()
    expect(
      await screen.findByTestId('appointment-card-501'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }))

    expect(
      screen.getByRole('link', { name: 'Login / Register' }),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('appointment-card-501')).not.toBeInTheDocument()
  })
})
