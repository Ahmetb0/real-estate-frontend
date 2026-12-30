import { API_BASE_URL } from '../config'
import type {
  Appointment, CancellationResult, CreateAppointmentRequest, LateCancellation,
  LoginRequest, Property, PropertyFilters, RegisterRequest, Session, User,
} from '../types/models'

const base = API_BASE_URL.replace(/\/+$/, '') + '/api'
const reviews = '/appointments/late-cancellations'
let session: Session | undefined

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function logout() {
  session = undefined
}

interface Options {
  post?: boolean
  body?: object
  auth?: boolean
}

async function request<T>(path: string, options: Options = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  const current = session
  if (options.auth) {
    if (!current || Date.parse(current.expiresAtUtc) <= Date.now()) {
      logout()
      throw new ApiError(401, 'Sign in required')
    }
    headers.set('Authorization', 'Bearer ' + current.token)
  }
  if (options.body) headers.set('Content-Type', 'application/json')

  const response = await fetch(base + path, {
    method: options.post ? 'POST' : 'GET',
    headers,
    body: JSON.stringify(options.body),
  })
  if (!response.ok) {
    if (response.status === 401 && options.auth && session === current) logout()
    const problem = await response.json().catch(() => null)
    throw new ApiError(response.status, problem?.error ?? problem?.title ?? 'HTTP ' + response.status)
  }
  return response.json()
}

export function register(body: RegisterRequest) {
  return request<User>('/auth/register', { post: true, body })
}

// Keep the bearer token in memory only. A page reload requires a new login.
export async function login(body: LoginRequest) {
  logout()
  session = await request<Session>('/auth/login', { post: true, body })
  return session
}

export function getCurrentUser() {
  return request<User>('/auth/me', { auth: true })
}

export function getProperties({ city, maxPrice }: PropertyFilters = {}) {
  const query = new URLSearchParams()
  if (city?.trim()) query.set('city', city.trim())
  if (maxPrice !== undefined) query.set('maxPrice', String(maxPrice))
  return request<Property[]>('/listings' + (query.size ? '?' + query : ''))
}

export function getAppointments(propertyListingId?: number) {
  const query = propertyListingId === undefined ? '' : '?propertyListingId=' + propertyListingId
  return request<Appointment[]>('/appointments' + query, { auth: true })
}

export function createAppointment(input: CreateAppointmentRequest) {
  const body = {
    propertyListingId: input.propertyListingId,
    startUtc: new Date(input.startUtc).toISOString(),
    endUtc: new Date(input.endUtc).toISOString(),
    notes: input.notes,
  }
  return request<Appointment>('/appointments', { post: true, auth: true, body })
}

export function cancelAppointment(id: number) {
  return request<CancellationResult>('/appointments/' + id + '/cancel', { post: true, auth: true })
}

// The server scopes this queue to the assigned agent and checks ownership on each decision.
// These routes review late cancellations only, never ordinary booking requests.
export function getLateCancellations() {
  return request<LateCancellation[]>(reviews, { auth: true })
}

export async function reviewLateCancellation(id: number, decision: 'approve' | 'reject') {
  if (session?.user.role !== 'Agent') throw new ApiError(session ? 403 : 401, 'Agent login required')
  return request<CancellationResult>(reviews + '/' + id + '/' + decision, { post: true, auth: true })
}
