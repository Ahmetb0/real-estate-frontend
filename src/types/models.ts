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
  role?: string
}

export interface Session {
  token: string
  expiresAtUtc: string
  user: User
}

export interface PropertyFilters {
  city?: string
  minPrice?: number
  maxPrice?: number
  listingType?: string
}

export type ListingType = 'Sale' | 'Rent'

export interface CreatePropertyInput {
  title: string
  description: string
  city: string
  address: string
  listingType: ListingType
  price: number
  currency: string
  bedrooms: number
  areaSqm: number
  imageUrl?: string
}

export interface UpdatePropertyInput extends CreatePropertyInput {
  isAvailable: boolean
  agentId?: number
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
  imageUrl?: string | null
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
  status: 'CANCELLED' | 'PENDING_LATE_CANCEL' | 'PENDING' | 'CONFIRMED' | string
}

export interface AppointmentStatusUpdateResult {
  id: number
  status: string
}

export interface LateCancellation {
  id: number
  propertyListingId: number
  startUtc: string
  status: 'PENDING_LATE_CANCEL'
}
