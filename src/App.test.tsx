import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_SESSION_STORAGE_KEY, logout } from './api/client'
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
    window.localStorage.clear()
    logout()
    window.location.hash = ''
    mockApiFetch()
  })

  afterEach(() => {
    cleanup()
    logout()
    window.localStorage.clear()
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

  it('labels navbar as Admin Dashboard and renders management view for Admin login', async () => {
    const adminSession: Session = {
      ...MOCK_SESSION,
      user: {
        id: 1,
        fullName: 'Admin User',
        email: 'admin@example.com',
        role: 'Admin',
      },
    }

    vi.restoreAllMocks()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/api/listings')) return jsonResponse(MOCK_PROPERTIES)
      if (url.includes('/api/auth/login')) return jsonResponse(adminSession)
      if (url.includes('/api/appointments'))
        return jsonResponse(MOCK_APPOINTMENTS)
      return jsonResponse({ error: 'Not found' }, 404)
    })

    render(<App />)
    await screen.findByText('Seaside Panorama Apartment')

    fireEvent.click(screen.getByRole('link', { name: 'Login / Register' }))
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'admin@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'Admin123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Admin Dashboard' }),
      ).toBeInTheDocument()
    })

    expect(
      screen.getByRole('link', { name: 'Admin Dashboard' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      screen.queryByRole('heading', { name: 'Book a Viewing Appointment' }),
    ).not.toBeInTheDocument()
  })

  it('rehydrates an existing session from localStorage on initial render and attaches Bearer token', async () => {
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(MOCK_SESSION),
    )
    window.location.hash = '#/dashboard'

    let authHeader: string | null = null
    vi.restoreAllMocks()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/api/listings')) return jsonResponse(MOCK_PROPERTIES)
      if (url.includes('/api/appointments')) {
        authHeader = new Headers(init?.headers).get('Authorization')
        return jsonResponse(MOCK_APPOINTMENTS)
      }
      return jsonResponse({ error: 'Not found' }, 404)
    })

    render(<App />)

    expect(screen.getByText('Deniz Arslan')).toBeInTheDocument()
    expect(screen.getByText('Customer')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument()
    expect(
      await screen.findByTestId('appointment-card-501'),
    ).toBeInTheDocument()
    expect(authHeader).toBe('Bearer test-jwt-token')
  })

  it('clears persisted session and prompts to sign in when backend rejects with 401', async () => {
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(MOCK_SESSION),
    )
    window.location.hash = '#/dashboard'

    vi.restoreAllMocks()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/api/listings')) return jsonResponse(MOCK_PROPERTIES)
      if (url.includes('/api/appointments')) {
        return jsonResponse({ error: 'Unauthorized' }, 401)
      }
      return jsonResponse({ error: 'Not found' }, 404)
    })

    render(<App />)

    expect(
      await screen.findByText('Your session has expired. Please sign in again.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Login / Register' }),
    ).toBeInTheDocument()
    expect(window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('persists Confirm and Complete actions via backend API and normalizes server status', async () => {
    const adminSession: Session = {
      ...MOCK_SESSION,
      user: {
        id: 1,
        fullName: 'Admin User',
        email: 'admin@example.com',
        role: 'Admin',
      },
    }
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(adminSession),
    )
    window.location.hash = '#/dashboard'

    const calledEndpoints: string[] = []
    vi.restoreAllMocks()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/api/listings')) return jsonResponse(MOCK_PROPERTIES)
      if (url.includes('/api/appointments/501/confirm')) {
        calledEndpoints.push('confirm')
        return jsonResponse({ id: 501, status: 'CONFIRMED' })
      }
      if (url.includes('/api/appointments/501/complete')) {
        calledEndpoints.push('complete')
        return jsonResponse({ id: 501, status: 'COMPLETED' })
      }
      if (url.includes('/api/appointments'))
        return jsonResponse(MOCK_APPOINTMENTS)
      return jsonResponse({ error: 'Not found' }, 404)
    })

    render(<App />)

    const card = await screen.findByTestId('appointment-card-501')
    expect(within(card).getByRole('status')).toHaveTextContent('Pending')

    fireEvent.click(within(card).getByRole('button', { name: 'Confirm' }))
    await waitFor(() => {
      expect(calledEndpoints).toContain('confirm')
      expect(within(card).getByRole('status')).toHaveTextContent('Confirmed')
    })

    fireEvent.click(within(card).getByRole('button', { name: 'Complete' }))
    await waitFor(() => {
      expect(calledEndpoints).toContain('complete')
      expect(within(card).getByRole('status')).toHaveTextContent('Completed')
    })
  })

  it('does not optimistically mark an appointment Confirmed when the API fails', async () => {
    const adminSession: Session = {
      ...MOCK_SESSION,
      user: {
        id: 1,
        fullName: 'Admin User',
        email: 'admin@example.com',
        role: 'Admin',
      },
    }
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(adminSession),
    )
    window.location.hash = '#/dashboard'

    vi.restoreAllMocks()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/api/listings')) return jsonResponse(MOCK_PROPERTIES)
      if (url.includes('/api/appointments/501/confirm')) {
        return jsonResponse({ error: 'Only assigned agents can confirm.' }, 403)
      }
      if (url.includes('/api/appointments'))
        return jsonResponse(MOCK_APPOINTMENTS)
      return jsonResponse({ error: 'Not found' }, 404)
    })

    render(<App />)

    const card = await screen.findByTestId('appointment-card-501')
    fireEvent.click(within(card).getByRole('button', { name: 'Confirm' }))

    expect(
      await screen.findByText('Only assigned agents can confirm.'),
    ).toBeInTheDocument()
    expect(within(card).getByRole('status')).toHaveTextContent('Pending')
  })
})
