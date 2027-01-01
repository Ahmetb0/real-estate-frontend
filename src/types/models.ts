export interface User {
  id: number
  fullName: string
  email: string
  role: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest extends LoginRequest {
  fullName: string
}

export interface Session {
  token: string
  expiresAtUtc: string
  user: User
}

export interface PropertyFilters {
  city?: string
  maxPrice?: number
}

export interface Property {
  id: number
  title: string
  description: string
  city: string
  address: string
  listingType: string
  price: number
  currency: string
  bedrooms: number
  areaSqm: number
  isAvailable: boolean
  agentId: number
  agentName: string
  createdAtUtc: string
}

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Cancelled'
  | 'PendingLateCancel'
  | 'Completed'

export interface CreateAppointmentRequest {
  propertyListingId: number
  startUtc: string
  endUtc: string
  notes?: string | null
}

export interface Appointment extends CreateAppointmentRequest {
  id: number
  agentId: number
  customerUserId: number
  status: AppointmentStatus
  createdAtUtc: string
}

export interface CancellationResult {
  id: number
  status: 'CANCELLED' | 'PENDING_LATE_CANCEL' | 'PENDING' | 'CONFIRMED'
}

export interface LateCancellation {
  id: number
  propertyListingId: number
  startUtc: string
  status: 'PENDING_LATE_CANCEL'
}
