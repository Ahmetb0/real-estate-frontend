import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ApiError,
  cancelAppointment,
  createAppointment,
  getAppointments,
  getProperties,
  logout,
} from './api/client'
import type { BookingPropertyOption } from './components/BookingForm'
import { Navbar } from './components/Navbar'
import type { AppView } from './components/Navbar'
import type { Property as CardProperty } from './components/PropertyCard'
import type { PropertyFilters } from './components/PropertyFilter'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import type { DashboardAppointment } from './pages/DashboardPage'
import { PropertiesPage } from './pages/PropertiesPage'
import type { Appointment, Session } from './types/models'
import type { AppointmentStatus as DashboardStatus } from './utils/appointmentStatusGuard'
import type { BookingFormValues } from './utils/bookingValidation'
import './App.css'

const VIEW_HASHES: Record<AppView, string> = {
  properties: '#/properties',
  dashboard: '#/dashboard',
  auth: '#/auth',
}

function parseHashView(hash: string): AppView {
  const normalized = hash.replace(/^#\/?/, '').trim().toLowerCase()
  if (normalized === 'dashboard' || normalized === 'appointments') {
    return 'dashboard'
  }
  if (
    normalized === 'auth' ||
    normalized === 'login' ||
    normalized === 'register'
  ) {
    return 'auth'
  }
  return 'properties'
}

function mapApiStatus(status: string): DashboardStatus {
  const normalized = status.replace(/_/g, '').toLowerCase()
  switch (normalized) {
    case 'confirmed':
      return 'Confirmed'
    case 'cancelled':
      return 'Cancelled'
    case 'completed':
      return 'Completed'
    case 'pending':
    case 'pendinglatecancel':
    default:
      return 'Pending'
  }
}

function mergePropertyLists(
  existing: CardProperty[],
  incoming: CardProperty[],
): CardProperty[] {
  const byId = new Map<number, CardProperty>()
  for (const property of existing) {
    byId.set(property.id, property)
  }
  for (const property of incoming) {
    byId.set(property.id, property)
  }
  return Array.from(byId.values())
}

function App() {
  const [activeView, setActiveView] = useState<AppView>(() =>
    parseHashView(window.location.hash),
  )
  const [session, setSession] = useState<Session | null>(null)
  const [properties, setProperties] = useState<CardProperty[]>([])
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('')
  const [rawAppointments, setRawAppointments] = useState<Appointment[]>([])
  const [loadedAppointmentsSession, setLoadedAppointmentsSession] =
    useState<Session | null>(null)
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [dashboardNotice, setDashboardNotice] = useState<string | null>(null)

  const navigate = useCallback((view: AppView) => {
    setActiveView(view)
    const nextHash = VIEW_HASHES[view]
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
    }
  }, [])

  useEffect(() => {
    const handleHashChange = () => {
      setActiveView(parseHashView(window.location.hash))
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => {
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  const loadProperties = useCallback(async (filters: PropertyFilters) => {
    const loaded = await getProperties(filters)
    setProperties((prev) =>
      !filters.city && filters.maxPrice === undefined
        ? loaded
        : mergePropertyLists(prev, loaded),
    )
    return loaded
  }, [])

  useEffect(() => {
    if (activeView !== 'dashboard' || properties.length > 0) {
      return
    }
    let isCurrent = true
    getProperties().then(
      (loaded) => {
        if (isCurrent) {
          setProperties((prev) => mergePropertyLists(prev, loaded))
        }
      },
      () => {
        // Property dropdown gracefully falls back to manual property ID input.
      },
    )
    return () => {
      isCurrent = false
    }
  }, [activeView, properties.length])

  useEffect(() => {
    if (activeView !== 'dashboard' || !session) {
      return
    }
    let isCurrent = true

    getAppointments().then(
      (loaded) => {
        if (!isCurrent) return
        setRawAppointments(loaded)
        setLoadedAppointmentsSession(session)
        setDashboardError(null)
      },
      (error: unknown) => {
        if (!isCurrent) return
        setLoadedAppointmentsSession(session)
        if (error instanceof ApiError && error.status === 401) {
          logout()
          setSession(null)
          setRawAppointments([])
          setLoadedAppointmentsSession(null)
          setDashboardError('Your session has expired. Please sign in again.')
          return
        }
        setDashboardError(
          error instanceof Error
            ? error.message
            : 'Appointments could not be loaded.',
        )
      },
    )

    return () => {
      isCurrent = false
    }
  }, [activeView, session])

  const appointmentsLoading =
    activeView === 'dashboard' &&
    session !== null &&
    loadedAppointmentsSession !== session

  const handleBookViewing = useCallback(
    (property: CardProperty) => {
      setProperties((prev) => mergePropertyLists(prev, [property]))
      setSelectedPropertyId(String(property.id))
      setDashboardNotice(null)
      navigate('dashboard')
    },
    [navigate],
  )

  const handleAuthSuccess = useCallback(
    (nextSession: Session) => {
      setSession(nextSession)
      setLoadedAppointmentsSession(null)
      setDashboardError(null)
      setDashboardNotice(null)
      navigate('dashboard')
    },
    [navigate],
  )

  const handleLogout = useCallback(() => {
    logout()
    setSession(null)
    setRawAppointments([])
    setLoadedAppointmentsSession(null)
    setDashboardError(null)
    setDashboardNotice(null)
  }, [])

  const bookingPropertyOptions: BookingPropertyOption[] = useMemo(
    () =>
      properties
        .filter((property) => property.isAvailable)
        .map((property) => ({
          id: String(property.id),
          title: property.title,
          city: property.city,
        })),
    [properties],
  )

  const dashboardAppointments: DashboardAppointment[] = useMemo(() => {
    const titleById = new Map<number, string>(
      properties.map((property) => [property.id, property.title]),
    )

    return rawAppointments.map((appointment) => ({
      id: String(appointment.id),
      propertyId: String(appointment.propertyListingId),
      propertyTitle:
        titleById.get(appointment.propertyListingId) ??
        `Property #${appointment.propertyListingId}`,
      visitorName:
        appointment.notes?.trim() ||
        session?.user.fullName ||
        `Customer #${appointment.customerUserId}`,
      startTime: appointment.startUtc,
      endTime: appointment.endUtc,
      status: mapApiStatus(appointment.status),
    }))
  }, [properties, rawAppointments, session])

  const handleCreateAppointment = useCallback(
    async (values: BookingFormValues) => {
      setDashboardError(null)
      setDashboardNotice(null)

      if (!session) {
        throw new Error('Please sign in to book a viewing appointment.')
      }

      const propertyListingId = Number(values.propertyId)
      if (!Number.isInteger(propertyListingId) || propertyListingId <= 0) {
        throw new Error('Please select a valid property.')
      }

      try {
        const created = await createAppointment({
          propertyListingId,
          startUtc: values.startTime,
          endUtc: values.endTime,
          notes: values.visitorName,
        })
        setRawAppointments((prev) => [created, ...prev])
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          logout()
          setSession(null)
          setRawAppointments([])
        }
        throw error
      }
    },
    [session],
  )

  const handleCancelAppointment = useCallback(
    async (appointmentId: string) => {
      setDashboardError(null)
      setDashboardNotice(null)

      if (!session) {
        setDashboardError('Please sign in to cancel an appointment.')
        return
      }

      const numericId = Number(appointmentId)
      if (!Number.isInteger(numericId) || numericId <= 0) {
        return
      }

      try {
        const result = await cancelAppointment(numericId)
        const nextStatus =
          result.status === 'PENDING_LATE_CANCEL'
            ? 'PendingLateCancel'
            : mapApiStatus(result.status)
        setRawAppointments((prev) =>
          prev.map((item) =>
            item.id === numericId ? { ...item, status: nextStatus } : item,
          ),
        )
        if (result.status === 'PENDING_LATE_CANCEL') {
          setDashboardNotice(
            'Late cancellation requested and sent for agent review.',
          )
        }
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          logout()
          setSession(null)
          setRawAppointments([])
        }
        setDashboardError(
          error instanceof Error
            ? error.message
            : 'Appointment could not be cancelled.',
        )
      }
    },
    [session],
  )

  const handleConfirmAppointment = useCallback((appointmentId: string) => {
    const numericId = Number(appointmentId)
    setRawAppointments((prev) =>
      prev.map((item) =>
        item.id === numericId ? { ...item, status: 'Confirmed' } : item,
      ),
    )
  }, [])

  const handleCompleteAppointment = useCallback((appointmentId: string) => {
    const numericId = Number(appointmentId)
    setRawAppointments((prev) =>
      prev.map((item) =>
        item.id === numericId ? { ...item, status: 'Completed' } : item,
      ),
    )
  }, [])

  return (
    <div className="app-shell">
      <Navbar
        activeView={activeView}
        onNavigate={navigate}
        currentUser={session?.user ?? null}
        onLogout={handleLogout}
      />

      <div className="app-content">
        {activeView === 'properties' && (
          <PropertiesPage
            loadProperties={loadProperties}
            onBookViewing={handleBookViewing}
          />
        )}

        {activeView === 'dashboard' && (
          <div className="dashboard-wrapper">
            {!session && (
              <div className="session-banner" role="status">
                <span>
                  Sign in to view your saved appointments and submit booking
                  requests.
                </span>
                <button
                  type="button"
                  className="session-banner-btn"
                  onClick={() => navigate('auth')}
                >
                  Sign In
                </button>
              </div>
            )}

            {appointmentsLoading && (
              <p role="status" className="dashboard-feedback">
                Loading appointments...
              </p>
            )}

            {dashboardError && (
              <p role="alert" className="dashboard-feedback is-error">
                {dashboardError}
              </p>
            )}

            {dashboardNotice && (
              <p role="status" className="dashboard-feedback is-success">
                {dashboardNotice}
              </p>
            )}

            <DashboardPage
              appointments={dashboardAppointments}
              properties={bookingPropertyOptions}
              initialPropertyId={selectedPropertyId}
              onCreateAppointment={handleCreateAppointment}
              onCancelAppointment={handleCancelAppointment}
              onConfirmAppointment={handleConfirmAppointment}
              onCompleteAppointment={handleCompleteAppointment}
            />
          </div>
        )}

        {activeView === 'auth' && (
          <AuthPage onAuthSuccess={handleAuthSuccess} />
        )}
      </div>
    </div>
  )
}

export default App
