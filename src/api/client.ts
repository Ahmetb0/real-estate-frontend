import { API_BASE_URL } from '../config'
import type {
  Appointment,
  AppointmentStatusUpdateResult,
  CancellationResult,
  CreateAppointmentRequest,
  CreatePropertyInput,
  LateCancellation,
  LoginRequest,
  Property,
  PropertyFilters,
  RegisterRequest,
  Session,
  UpdatePropertyInput,
  User,
} from '../types/models'

export const AUTH_SESSION_STORAGE_KEY = 'propview_auth_session'

const base = API_BASE_URL.replace(/\/+$/, '') + '/api'
const reviews = '/appointments/late-cancellations'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function isExpired(expiresAtUtc?: string): boolean {
  if (!expiresAtUtc) return false
  const parsed = Date.parse(expiresAtUtc)
  return !Number.isNaN(parsed) && parsed <= Date.now()
}

function isValidSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  if (typeof record.token !== 'string' || record.token.trim() === '') {
    return false
  }
  if (
    record.expiresAtUtc !== undefined &&
    typeof record.expiresAtUtc !== 'string'
  ) {
    return false
  }
  if (!record.user || typeof record.user !== 'object') return false
  const user = record.user as Record<string, unknown>
  return (
    typeof user.id === 'number' &&
    typeof user.fullName === 'string' &&
    typeof user.email === 'string' &&
    typeof user.role === 'string'
  )
}

function removeStoredSession(): void {
  try {
    globalThis.localStorage?.removeItem(AUTH_SESSION_STORAGE_KEY)
  } catch {
    // Ignore storage access errors in restricted environments.
  }
}

function writeStoredSession(nextSession: Session): void {
  try {
    globalThis.localStorage?.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(nextSession),
    )
  } catch {
    // Ignore storage quota or access errors.
  }
}

function readStoredSession(): Session | null {
  try {
    const raw = globalThis.localStorage?.getItem(AUTH_SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isValidSession(parsed) || isExpired(parsed.expiresAtUtc)) {
      removeStoredSession()
      return null
    }
    return parsed
  } catch {
    removeStoredSession()
    return null
  }
}

let session: Session | undefined = readStoredSession() ?? undefined

export function getStoredSession(): Session | null {
  const stored = readStoredSession()
  session = stored ?? undefined
  return stored
}

export function persistSession(nextSession: Session): void {
  session = nextSession
  writeStoredSession(nextSession)
}

export function logout() {
  session = undefined
  removeStoredSession()
}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  post?: boolean
  body?: object
  auth?: boolean
}

function collectValidationErrors(errors: unknown): string[] {
  const messages: string[] = []

  if (Array.isArray(errors)) {
    for (const item of errors) {
      if (typeof item === 'string' && item.trim()) {
        messages.push(item.trim())
      } else if (item && typeof item === 'object') {
        const record = item as Record<string, unknown>
        const text = record.message ?? record.description ?? record.error
        if (typeof text === 'string' && text.trim()) {
          messages.push(text.trim())
        }
      }
    }
    return messages
  }

  if (errors && typeof errors === 'object') {
    for (const value of Object.values(errors as Record<string, unknown>)) {
      if (typeof value === 'string' && value.trim()) {
        messages.push(value.trim())
      } else if (Array.isArray(value)) {
        for (const entry of value) {
          if (typeof entry === 'string' && entry.trim()) {
            messages.push(entry.trim())
          }
        }
      }
    }
  }

  return messages
}

function fallbackStatusMessage(status: number): string {
  switch (status) {
    case 400:
      return 'Invalid request. Please check your input and try again.'
    case 401:
      return 'Authentication required. Please sign in and try again.'
    case 403:
      return 'You do not have permission to perform this action.'
    case 404:
      return 'The requested resource was not found.'
    case 409:
      return 'This request conflicts with existing data.'
    default:
      return `Request failed with status ${status}.`
  }
}

export function extractApiErrorMessage(
  problem: unknown,
  status: number,
): string {
  if (typeof problem === 'string' && problem.trim()) {
    return problem.trim()
  }

  if (problem && typeof problem === 'object') {
    const record = problem as Record<string, unknown>

    const validationMessages = collectValidationErrors(record.errors)
    if (validationMessages.length > 0) {
      return Array.from(new Set(validationMessages)).join(' ')
    }

    for (const key of ['error', 'message', 'detail', 'title'] as const) {
      const candidate = record[key]
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim()
      }
    }
  }

  return fallbackStatusMessage(status)
}

async function parseErrorBody(response: Response): Promise<unknown> {
  const rawText = await response.text().catch(() => '')
  if (!rawText.trim()) {
    return null
  }
  try {
    return JSON.parse(rawText) as unknown
  } catch {
    return rawText.trim().startsWith('<') ? null : rawText.trim()
  }
}

async function request<T>(path: string, options: Options = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.auth && !session) {
    session = readStoredSession() ?? undefined
  }
  const current = session
  if (options.auth) {
    if (!current || isExpired(current.expiresAtUtc)) {
      logout()
      throw new ApiError(401, 'Sign in required')
    }
    headers.set('Authorization', 'Bearer ' + current.token)
  }
  if (options.body) headers.set('Content-Type', 'application/json')

  const method = options.method ?? (options.post ? 'POST' : 'GET')
  const response = await fetch(base + path, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  if (!response.ok) {
    if (response.status === 401 && options.auth && session === current) logout()
    const problem = await parseErrorBody(response)
    throw new ApiError(
      response.status,
      extractApiErrorMessage(problem, response.status),
    )
  }
  if (response.status === 204) {
    return undefined as T
  }
  const rawText = await response.text()
  return (rawText.trim() ? JSON.parse(rawText) : undefined) as T
}

export function register(body: RegisterRequest) {
  return request<User>('/auth/register', {
    post: true,
    body: {
      fullName: body.fullName,
      email: body.email,
      password: body.password,
      role: body.role?.trim() || 'Customer',
    },
  })
}

export async function login(body: LoginRequest) {
  logout()
  const nextSession = await request<Session>('/auth/login', {
    post: true,
    body,
  })
  persistSession(nextSession)
  return nextSession
}

export function getCurrentUser() {
  return request<User>('/auth/me', { auth: true })
}

export function getProperties({
  city,
  minPrice,
  maxPrice,
  listingType,
}: PropertyFilters = {}) {
  const query = new URLSearchParams()
  if (city?.trim()) query.set('city', city.trim())
  if (minPrice !== undefined) query.set('minPrice', String(minPrice))
  if (maxPrice !== undefined) query.set('maxPrice', String(maxPrice))
  if (listingType?.trim()) query.set('listingType', listingType.trim())
  return request<Property[]>('/listings' + (query.size ? '?' + query : ''))
}

export function createProperty(input: CreatePropertyInput) {
  const trimmedImageUrl = input.imageUrl?.trim()
  const body = {
    title: input.title.trim(),
    description: input.description.trim(),
    city: input.city.trim(),
    address: input.address.trim(),
    listingType: input.listingType,
    price: input.price,
    currency: input.currency.trim() || 'USD',
    bedrooms: input.bedrooms,
    areaSqm: input.areaSqm,
    ...(trimmedImageUrl ? { imageUrl: trimmedImageUrl } : {}),
  }
  return request<Property>('/properties', {
    post: true,
    auth: true,
    body,
  })
}

export function getManagedProperties() {
  return request<Property[]>('/properties', { auth: true })
}

export function updateProperty(id: number, input: UpdatePropertyInput) {
  const trimmedImageUrl = input.imageUrl?.trim()
  const body = {
    title: input.title.trim(),
    description: input.description.trim(),
    city: input.city.trim(),
    address: input.address.trim(),
    listingType: input.listingType,
    price: input.price,
    currency: input.currency.trim() || 'USD',
    bedrooms: input.bedrooms,
    areaSqm: input.areaSqm,
    isAvailable: input.isAvailable,
    ...(trimmedImageUrl ? { imageUrl: trimmedImageUrl } : {}),
    ...(input.agentId !== undefined ? { agentId: input.agentId } : {}),
  }
  return request<Property>('/properties/' + id, {
    method: 'PUT',
    auth: true,
    body,
  })
}

export function deleteProperty(id: number) {
  return request<void>('/properties/' + id, {
    method: 'DELETE',
    auth: true,
  })
}

export function getAppointments(propertyListingId?: number) {
  const query =
    propertyListingId === undefined
      ? ''
      : '?propertyListingId=' + propertyListingId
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
  return request<CancellationResult>('/appointments/' + id + '/cancel', {
    post: true,
    auth: true,
  })
}

export function confirmAppointment(id: number) {
  return request<AppointmentStatusUpdateResult | undefined>(
    '/appointments/' + id + '/confirm',
    {
      post: true,
      auth: true,
    },
  )
}

export function completeAppointment(id: number) {
  return request<AppointmentStatusUpdateResult | undefined>(
    '/appointments/' + id + '/complete',
    {
      post: true,
      auth: true,
    },
  )
}

// The server scopes this queue to the assigned agent and checks ownership on each decision.
// These routes review late cancellations only, never ordinary booking requests.
export function getLateCancellations() {
  return request<LateCancellation[]>(reviews, { auth: true })
}

export async function reviewLateCancellation(
  id: number,
  decision: 'approve' | 'reject',
) {
  if (!session) {
    session = readStoredSession() ?? undefined
  }
  if (session?.user.role !== 'Agent')
    throw new ApiError(session ? 403 : 401, 'Agent login required')
  return request<CancellationResult>(reviews + '/' + id + '/' + decision, {
    post: true,
    auth: true,
  })
}
