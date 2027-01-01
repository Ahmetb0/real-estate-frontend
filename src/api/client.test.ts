import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AUTH_SESSION_STORAGE_KEY,
  ApiError,
  completeAppointment,
  confirmAppointment,
  createProperty,
  extractApiErrorMessage,
  getAppointments,
  getProperties,
  getStoredSession,
  login,
  logout,
  register,
} from './client'

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('api client', () => {
  beforeEach(() => {
    window.localStorage.clear()
    logout()
  })

  afterEach(() => {
    logout()
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('sends role "Customer" by default when registering a user', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        jsonResponse(
          {
            id: 1,
            fullName: 'Jane Doe',
            email: 'jane@example.com',
            role: 'Customer',
          },
          201,
        ),
      )

    await register({
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    })

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(String(url)).toContain('/api/auth/register')
    expect(JSON.parse(String(init?.body))).toEqual({
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
      role: 'Customer',
    })
  })

  it('surfaces validation errors from ASP.NET ProblemDetails responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          title: 'One or more validation errors occurred.',
          status: 400,
          errors: {
            Password: ['Password must be at least 8 characters.'],
            Role: ['Role is required.'],
          },
        },
        400,
      ),
    )

    await expect(
      register({
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        password: 'short',
      }),
    ).rejects.toThrow(
      'Password must be at least 8 characters. Role is required.',
    )
  })

  it('parses error, message, detail, title, and status fallbacks cleanly', () => {
    expect(extractApiErrorMessage({ error: 'Email already exists.' }, 409)).toBe(
      'Email already exists.',
    )
    expect(extractApiErrorMessage({ message: 'Invalid credentials.' }, 401)).toBe(
      'Invalid credentials.',
    )
    expect(extractApiErrorMessage({ detail: 'Slot already booked.' }, 409)).toBe(
      'Slot already booked.',
    )
    expect(extractApiErrorMessage(null, 400)).toBe(
      'Invalid request. Please check your input and try again.',
    )
  })

  it('throws ApiError with parsed message on 409 conflict', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ message: 'An account with this email already exists.' }, 409),
    )

    try {
      await register({
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
      })
      expect.unreachable('Expected register to reject')
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect((error as ApiError).status).toBe(409)
      expect((error as ApiError).message).toBe(
        'An account with this email already exists.',
      )
    }
  })

  it('passes city, minPrice, maxPrice, and listingType query params in getProperties', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse([]))

    await getProperties({
      city: 'Izmir',
      minPrice: 100000,
      maxPrice: 300000,
      listingType: 'Sale',
    })

    const [url] = fetchSpy.mock.calls[0]
    expect(String(url)).toContain(
      '/api/listings?city=Izmir&minPrice=100000&maxPrice=300000&listingType=Sale',
    )
  })

  it('persists session to localStorage on login and clears it on logout', async () => {
    const session = {
      token: 'persisted-token',
      expiresAtUtc: '2099-01-01T00:00:00Z',
      user: {
        id: 5,
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        role: 'Customer',
      },
    }

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(session))

    await login({ email: 'jane@example.com', password: 'Password123!' })

    expect(
      JSON.parse(window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY) ?? ''),
    ).toEqual(session)

    logout()

    expect(window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('handles malformed JSON in localStorage safely without crashing', () => {
    window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, '{invalid-json')

    expect(getStoredSession()).toBeNull()
    expect(window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('clears persisted session from localStorage on 401 Unauthorized', async () => {
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'stale-token',
        expiresAtUtc: '2099-01-01T00:00:00Z',
        user: {
          id: 5,
          fullName: 'Jane Doe',
          email: 'jane@example.com',
          role: 'Customer',
        },
      }),
    )

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'Token expired' }, 401),
    )

    await expect(getAppointments()).rejects.toThrow('Token expired')
    expect(window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('calls POST /api/appointments/{id}/confirm and /complete with Bearer token', async () => {
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'admin-token',
        expiresAtUtc: '2099-01-01T00:00:00Z',
        user: {
          id: 1,
          fullName: 'Admin User',
          email: 'admin@example.com',
          role: 'Admin',
        },
      }),
    )

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ id: 501, status: 'CONFIRMED' }))
      .mockResolvedValueOnce(jsonResponse({ id: 501, status: 'COMPLETED' }))

    const confirmed = await confirmAppointment(501)
    expect(confirmed).toEqual({ id: 501, status: 'CONFIRMED' })
    expect(String(fetchSpy.mock.calls[0][0])).toContain(
      '/api/appointments/501/confirm',
    )
    expect(fetchSpy.mock.calls[0][1]?.method).toBe('POST')
    expect(
      new Headers(fetchSpy.mock.calls[0][1]?.headers).get('Authorization'),
    ).toBe('Bearer admin-token')

    const completed = await completeAppointment(501)
    expect(completed).toEqual({ id: 501, status: 'COMPLETED' })
    expect(String(fetchSpy.mock.calls[1][0])).toContain(
      '/api/appointments/501/complete',
    )
    expect(fetchSpy.mock.calls[1][1]?.method).toBe('POST')
    expect(
      new Headers(fetchSpy.mock.calls[1][1]?.headers).get('Authorization'),
    ).toBe('Bearer admin-token')
  })

  it('calls POST /api/properties with payload and Bearer token in createProperty', async () => {
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'agent-token',
        expiresAtUtc: '2099-01-01T00:00:00Z',
        user: {
          id: 7,
          fullName: 'Selin Kaya',
          email: 'selin@example.com',
          role: 'Agent',
        },
      }),
    )

    const createdProperty = {
      id: 202,
      title: 'Modern Seaside Residence',
      description: 'Corner flat with terrace.',
      city: 'Izmir',
      address: '120 Kordon Blvd',
      listingType: 'Sale',
      price: 285000,
      currency: 'USD',
      bedrooms: 3,
      areaSqm: 140,
      imageUrl: 'https://picsum.photos/seed/new-prop/800/500',
      isAvailable: true,
      agentId: 7,
      agentName: 'Selin Kaya',
      createdAtUtc: '2027-01-01T12:00:00Z',
    }

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(createdProperty, 201))

    const result = await createProperty({
      title: ' Modern Seaside Residence ',
      description: ' Corner flat with terrace. ',
      city: ' Izmir ',
      address: ' 120 Kordon Blvd ',
      listingType: 'Sale',
      price: 285000,
      currency: 'USD',
      bedrooms: 3,
      areaSqm: 140,
      imageUrl: ' https://picsum.photos/seed/new-prop/800/500 ',
    })

    expect(result).toEqual(createdProperty)
    expect(String(fetchSpy.mock.calls[0][0])).toContain('/api/properties')
    expect(fetchSpy.mock.calls[0][1]?.method).toBe('POST')
    expect(
      new Headers(fetchSpy.mock.calls[0][1]?.headers).get('Authorization'),
    ).toBe('Bearer agent-token')
    expect(JSON.parse(String(fetchSpy.mock.calls[0][1]?.body))).toEqual({
      title: 'Modern Seaside Residence',
      description: 'Corner flat with terrace.',
      city: 'Izmir',
      address: '120 Kordon Blvd',
      listingType: 'Sale',
      price: 285000,
      currency: 'USD',
      bedrooms: 3,
      areaSqm: 140,
      imageUrl: 'https://picsum.photos/seed/new-prop/800/500',
    })
  })
})
