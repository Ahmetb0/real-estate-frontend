import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ApiError,
  cancelAppointment,
  completeAppointment,
  confirmAppointment,
  createAppointment,
  createProperty,
  deleteProperty,
  getAppointments,
  getManagedProperties,
  getProperties,
  getStoredSession,
  logout,
  persistSession,
  updateProperty,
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
import type {
  Appointment,
  AppointmentStatus as ApiAppointmentStatus,
  CreatePropertyInput,
  Session,
  UpdatePropertyInput,
} from './types/models'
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
  if (
    normalized === 'dashboard' ||
    normalized === 'appointments' ||
    normalized === 'admin' ||
    normalized === 'agent'
  ) {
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

function normalizeApiStatus(status: string): ApiAppointmentStatus {
  const normalized = status.replace(/[\s_-]+/g, '').toLowerCase()
  switch (normalized) {
    case 'confirmed':
      return 'Confirmed'
    case 'cancelled':
    case 'canceled':
      return 'Cancelled'
    case 'completed':
      return 'Completed'
    case 'pendinglatecancel':
      return 'PendingLateCancel'
    case 'pending':
    default:
      return 'Pending'
  }
}

function toDashboardStatus(status: ApiAppointmentStatus): DashboardStatus {
  return status === 'PendingLateCancel' ? 'Pending' : status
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
  const [session, setSession] = useState<Session | null>(() =>
    getStoredSession(),
  )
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
    const isUnfiltered =
      !filters.city &&
      filters.minPrice === undefined &&
      filters.maxPrice === undefined &&
      !filters.listingType
    setProperties((prev) =>
      isUnfiltered ? loaded : mergePropertyLists(prev, loaded),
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
      persistSession(nextSession)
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

    return rawAppointments.map((appointment) => {
      const normalizedStatus = normalizeApiStatus(appointment.status)
      return {
        id: String(appointment.id),
        propertyId: String(appointment.propertyListingId),
        propertyTitle:
          titleById.get(appointment.propertyListingId) ??
          `Property #${appointment.propertyListingId}`,
        visitorName:
          session?.user.id === appointment.customerUserId
            ? session.user.fullName
            : `Customer #${appointment.customerUserId}`,
        notes: appointment.notes?.trim() || undefined,
        startTime: appointment.startUtc,
        endTime: appointment.endUtc,
        status: toDashboardStatus(normalizedStatus),
        isPendingLateCancel: normalizedStatus === 'PendingLateCancel',
      }
    })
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
          setLoadedAppointmentsSession(null)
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
        if (result?.status) {
          const nextStatus = normalizeApiStatus(result.status)
          setRawAppointments((prev) =>
            prev.map((item) =>
              item.id === numericId ? { ...item, status: nextStatus } : item,
            ),
          )
          if (nextStatus === 'PendingLateCancel') {
            setDashboardNotice(
              'Late cancellation requested and sent for agent review.',
            )
          }
        } else {
          const refreshed = await getAppointments()
          setRawAppointments(refreshed)
        }
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          logout()
          setSession(null)
          setRawAppointments([])
          setLoadedAppointmentsSession(null)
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

  const handleConfirmAppointment = useCallback(
    async (appointmentId: string) => {
      setDashboardError(null)
      setDashboardNotice(null)

      if (!session) {
        setDashboardError('Please sign in to confirm an appointment.')
        return
      }

      const numericId = Number(appointmentId)
      if (!Number.isInteger(numericId) || numericId <= 0) {
        return
      }

      try {
        const updated = await confirmAppointment(numericId)
        if (updated?.status) {
          const nextStatus = normalizeApiStatus(updated.status)
          setRawAppointments((prev) =>
            prev.map((item) =>
              item.id === numericId
                ? { ...item, ...updated, status: nextStatus }
                : item,
            ),
          )
        } else {
          const refreshed = await getAppointments()
          setRawAppointments(refreshed)
        }
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          logout()
          setSession(null)
          setRawAppointments([])
          setLoadedAppointmentsSession(null)
        }
        setDashboardError(
          error instanceof Error
            ? error.message
            : 'Appointment could not be confirmed.',
        )
      }
    },
    [session],
  )

  const handleCompleteAppointment = useCallback(
    async (appointmentId: string) => {
      setDashboardError(null)
      setDashboardNotice(null)

      if (!session) {
        setDashboardError('Please sign in to complete an appointment.')
        return
      }

      const numericId = Number(appointmentId)
      if (!Number.isInteger(numericId) || numericId <= 0) {
        return
      }

      try {
        const updated = await completeAppointment(numericId)
        if (updated?.status) {
          const nextStatus = normalizeApiStatus(updated.status)
          setRawAppointments((prev) =>
            prev.map((item) =>
              item.id === numericId
                ? { ...item, ...updated, status: nextStatus }
                : item,
            ),
          )
        } else {
          const refreshed = await getAppointments()
          setRawAppointments(refreshed)
        }
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          logout()
          setSession(null)
          setRawAppointments([])
          setLoadedAppointmentsSession(null)
        }
        setDashboardError(
          error instanceof Error
            ? error.message
            : 'Appointment could not be completed.',
        )
      }
    },
    [session],
  )

  const handleCreateProperty = useCallback(
    async (input: CreatePropertyInput) => {
      try {
        const created = await createProperty(input)
        if (created) {
          setProperties((prev) => mergePropertyLists(prev, [created]))
        }
        return created
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          logout()
          setSession(null)
          setRawAppointments([])
          setLoadedAppointmentsSession(null)
        }
        throw error
      }
    },
    [],
  )

  const handleLoadManagedProperties = useCallback(async () => {
    try {
      return await getManagedProperties()
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        logout()
        setSession(null)
        setRawAppointments([])
        setLoadedAppointmentsSession(null)
      }
      throw error
    }
  }, [])

  const handleUpdateProperty = useCallback(
    async (id: number, input: UpdatePropertyInput) => {
      try {
        const updated = await updateProperty(id, input)
        if (updated) {
          setProperties((prev) => mergePropertyLists(prev, [updated]))
        }
        return updated
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          logout()
          setSession(null)
          setRawAppointments([])
          setLoadedAppointmentsSession(null)
        }
        throw error
      }
    },
    [],
  )

  const handleDeleteProperty = useCallback(async (id: number) => {
    try {
      await deleteProperty(id)
      setProperties((prev) => prev.filter((item) => item.id !== id))
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        logout()
        setSession(null)
        setRawAppointments([])
        setLoadedAppointmentsSession(null)
      }
      throw error
    }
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
              isAuthenticated={Boolean(session)}
              userRole={session?.user.role ?? null}
              onRequireAuth={() => navigate('auth')}
              onCreateAppointment={handleCreateAppointment}
              onCancelAppointment={handleCancelAppointment}
              onConfirmAppointment={handleConfirmAppointment}
              onCompleteAppointment={handleCompleteAppointment}
              onCreateProperty={handleCreateProperty}
              onLoadManagedProperties={handleLoadManagedProperties}
              onUpdateProperty={handleUpdateProperty}
              onDeleteProperty={handleDeleteProperty}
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
