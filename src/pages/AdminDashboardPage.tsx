import { useState } from 'react'
import type { FormEvent } from 'react'
import { createProperty } from '../api/client'
import { AppointmentCard } from '../components/AppointmentCard'
import type { DashboardAppointment } from '../components/AppointmentCard'
import type { CreatePropertyInput, ListingType, Property } from '../types/models'
import type { AppointmentStatus } from '../utils/appointmentStatusGuard'

export interface AdminDashboardPageProps {
  roleLabel: 'Admin' | 'Agent'
  appointments: DashboardAppointment[]
  onStatusChange: (
    appointment: DashboardAppointment,
    nextStatus: AppointmentStatus,
  ) => void
  onCreateProperty?: (input: CreatePropertyInput) => Promise<Property | void>
}

type AdminSection = 'appointments' | 'add-property'
type AdminStatusFilter = 'All' | AppointmentStatus | 'Pending Late Cancel'

const ADMIN_STATUS_FILTERS: readonly AdminStatusFilter[] = [
  'All',
  'Pending',
  'Confirmed',
  'Completed',
  'Cancelled',
  'Pending Late Cancel',
]

interface PropertyFormState {
  title: string
  city: string
  address: string
  listingType: ListingType
  price: string
  currency: string
  bedrooms: string
  areaSqm: string
  imageUrl: string
  description: string
}

const INITIAL_PROPERTY_FORM: PropertyFormState = {
  title: '',
  city: '',
  address: '',
  listingType: 'Sale',
  price: '',
  currency: 'USD',
  bedrooms: '2',
  areaSqm: '',
  imageUrl: '',
  description: '',
}

function validatePropertyForm(form: PropertyFormState): string | null {
  if (!form.title.trim()) return 'Title is required.'
  if (!form.city.trim()) return 'City is required.'
  if (!form.address.trim()) return 'Address is required.'

  const price = Number(form.price)
  if (form.price.trim() === '' || !Number.isFinite(price) || price <= 0) {
    return 'Price must be greater than zero.'
  }

  if (!form.currency.trim()) return 'Currency is required.'

  const bedrooms = Number(form.bedrooms)
  if (
    form.bedrooms.trim() === '' ||
    !Number.isInteger(bedrooms) ||
    bedrooms < 0
  ) {
    return 'Bedrooms must be a whole number of 0 or more.'
  }

  const areaSqm = Number(form.areaSqm)
  if (form.areaSqm.trim() === '' || !Number.isFinite(areaSqm) || areaSqm <= 0) {
    return 'Area must be greater than zero.'
  }

  return null
}

export function AdminDashboardPage({
  roleLabel,
  appointments,
  onStatusChange,
  onCreateProperty = createProperty,
}: AdminDashboardPageProps) {
  const [activeSection, setActiveSection] =
    useState<AdminSection>('appointments')
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('All')
  const [propertyForm, setPropertyForm] = useState<PropertyFormState>(
    INITIAL_PROPERTY_FORM,
  )
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)
  const [isSubmittingProperty, setIsSubmittingProperty] = useState(false)

  const filteredAppointments =
    statusFilter === 'All'
      ? appointments
      : statusFilter === 'Pending Late Cancel'
        ? appointments.filter((item) => item.isPendingLateCancel)
        : appointments.filter((item) => item.status === statusFilter)

  const summary = {
    total: appointments.length,
    pending: appointments.filter((item) => item.status === 'Pending').length,
    confirmed: appointments.filter((item) => item.status === 'Confirmed')
      .length,
    completed: appointments.filter((item) => item.status === 'Completed')
      .length,
    cancelled: appointments.filter((item) => item.status === 'Cancelled')
      .length,
    lateCancel: appointments.filter((item) => item.isPendingLateCancel).length,
  }

  const updateField = <K extends keyof PropertyFormState>(
    field: K,
    value: PropertyFormState[K],
  ) => {
    setPropertyForm((prev) => ({ ...prev, [field]: value }))
    setFormError(null)
    setFormSuccess(null)
  }

  const handlePropertySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setFormSuccess(null)

    const validationError = validatePropertyForm(propertyForm)
    if (validationError) {
      setFormError(validationError)
      return
    }

    const payload: CreatePropertyInput = {
      title: propertyForm.title.trim(),
      description: propertyForm.description.trim(),
      city: propertyForm.city.trim(),
      address: propertyForm.address.trim(),
      listingType: propertyForm.listingType,
      price: Number(propertyForm.price),
      currency: propertyForm.currency.trim().toUpperCase(),
      bedrooms: Number(propertyForm.bedrooms),
      areaSqm: Number(propertyForm.areaSqm),
      ...(propertyForm.imageUrl.trim()
        ? { imageUrl: propertyForm.imageUrl.trim() }
        : {}),
    }

    setIsSubmittingProperty(true)
    try {
      await onCreateProperty(payload)
      setPropertyForm(INITIAL_PROPERTY_FORM)
      setFormSuccess(
        'Property created successfully. It is now visible on the Properties page.',
      )
    } catch (error: unknown) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Property could not be created. Please try again.',
      )
    } finally {
      setIsSubmittingProperty(false)
    }
  }

  return (
    <main className="page-container admin-dashboard-page">
      <header className="admin-dashboard-header">
        <div className="page-header">
          <h1>
            {roleLabel === 'Admin' ? 'Admin Dashboard' : 'Agent Dashboard'}
          </h1>
          <p>
            {roleLabel === 'Admin'
              ? 'Oversee all property viewing requests, manage statuses, and publish listings.'
              : 'Review incoming viewing requests, manage statuses, and publish listings.'}
          </p>
        </div>

        <div
          className="admin-section-tabs"
          role="tablist"
          aria-label="Management sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'appointments'}
            className={`admin-section-tab${activeSection === 'appointments' ? ' is-active' : ''}`}
            onClick={() => setActiveSection('appointments')}
          >
            Appointments
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'add-property'}
            className={`admin-section-tab${activeSection === 'add-property' ? ' is-active' : ''}`}
            onClick={() => setActiveSection('add-property')}
          >
            Add Property
          </button>
        </div>
      </header>

      {activeSection === 'appointments' ? (
        <>
          <section
            className="admin-dashboard-kpi-grid"
            aria-label="Appointment summary"
          >
            <div className="kpi-card">
              <span className="kpi-label">Total</span>
              <strong className="kpi-value">{summary.total}</strong>
            </div>
            <div className="kpi-card is-pending">
              <span className="kpi-label">Pending</span>
              <strong className="kpi-value">{summary.pending}</strong>
            </div>
            <div className="kpi-card is-confirmed">
              <span className="kpi-label">Confirmed</span>
              <strong className="kpi-value">{summary.confirmed}</strong>
            </div>
            <div className="kpi-card is-completed">
              <span className="kpi-label">Completed</span>
              <strong className="kpi-value">{summary.completed}</strong>
            </div>
            <div className="kpi-card is-cancelled">
              <span className="kpi-label">Cancelled</span>
              <strong className="kpi-value">{summary.cancelled}</strong>
            </div>
            <div className="kpi-card is-late-cancel">
              <span className="kpi-label">Pending Late Cancel</span>
              <strong className="kpi-value">{summary.lateCancel}</strong>
            </div>
          </section>

          <section
            aria-label="Appointment management list"
            className="dashboard-appointments-panel"
          >
            <div className="dashboard-appointments-header">
              <h2>Appointments ({filteredAppointments.length})</h2>
              <div className="filter-pill-group">
                {ADMIN_STATUS_FILTERS.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setStatusFilter(filter)}
                    aria-pressed={statusFilter === filter}
                    className={`filter-pill${statusFilter === filter ? ' is-active' : ''}`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="dashboard-empty-state">
                <p className="dashboard-empty-title">No appointments found.</p>
                <p className="dashboard-empty-subtitle">
                  {statusFilter !== 'All'
                    ? 'Try switching to another status filter to view more appointments.'
                    : 'Incoming viewing requests will appear here for review.'}
                </p>
              </div>
            ) : (
              <ul className="appointment-list">
                {filteredAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    canManageStatus={true}
                    onStatusChange={onStatusChange}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <section
          aria-label="Add new property"
          className="add-property-panel"
        >
          <div className="add-property-header">
            <h2>Add New Property</h2>
            <p>
              Publish a new property listing to make it immediately available on
              the Properties page.
            </p>
          </div>

          <form
            onSubmit={handlePropertySubmit}
            noValidate
            className="add-property-form"
          >
            <div className="add-property-grid">
              <div className="form-field add-property-span-2">
                <label htmlFor="property-title">Title</label>
                <input
                  id="property-title"
                  name="title"
                  type="text"
                  value={propertyForm.title}
                  onChange={(event) => updateField('title', event.target.value)}
                  placeholder="e.g. Modern Seaside Residence"
                  className="form-input"
                />
              </div>

              <div className="form-field">
                <label htmlFor="property-city">City</label>
                <input
                  id="property-city"
                  name="city"
                  type="text"
                  value={propertyForm.city}
                  onChange={(event) => updateField('city', event.target.value)}
                  placeholder="e.g. Izmir"
                  className="form-input"
                />
              </div>

              <div className="form-field">
                <label htmlFor="property-listing-type">Listing Type</label>
                <select
                  id="property-listing-type"
                  name="listingType"
                  value={propertyForm.listingType}
                  onChange={(event) =>
                    updateField(
                      'listingType',
                      event.target.value as ListingType,
                    )
                  }
                  className="form-input"
                >
                  <option value="Sale">Sale</option>
                  <option value="Rent">Rent</option>
                </select>
              </div>

              <div className="form-field add-property-span-2">
                <label htmlFor="property-address">Address</label>
                <input
                  id="property-address"
                  name="address"
                  type="text"
                  value={propertyForm.address}
                  onChange={(event) =>
                    updateField('address', event.target.value)
                  }
                  placeholder="e.g. 120 Kordon Blvd, Alsancak"
                  className="form-input"
                />
              </div>

              <div className="form-field">
                <label htmlFor="property-price">Price</label>
                <input
                  id="property-price"
                  name="price"
                  type="number"
                  min="1"
                  value={propertyForm.price}
                  onChange={(event) => updateField('price', event.target.value)}
                  placeholder="e.g. 285000"
                  className="form-input"
                />
              </div>

              <div className="form-field">
                <label htmlFor="property-currency">Currency</label>
                <input
                  id="property-currency"
                  name="currency"
                  type="text"
                  value={propertyForm.currency}
                  onChange={(event) =>
                    updateField('currency', event.target.value)
                  }
                  placeholder="USD"
                  className="form-input"
                />
              </div>

              <div className="form-field">
                <label htmlFor="property-bedrooms">Bedrooms</label>
                <input
                  id="property-bedrooms"
                  name="bedrooms"
                  type="number"
                  min="0"
                  step="1"
                  value={propertyForm.bedrooms}
                  onChange={(event) =>
                    updateField('bedrooms', event.target.value)
                  }
                  className="form-input"
                />
              </div>

              <div className="form-field">
                <label htmlFor="property-area">Area (m²)</label>
                <input
                  id="property-area"
                  name="areaSqm"
                  type="number"
                  min="1"
                  value={propertyForm.areaSqm}
                  onChange={(event) =>
                    updateField('areaSqm', event.target.value)
                  }
                  placeholder="e.g. 140"
                  className="form-input"
                />
              </div>

              <div className="form-field add-property-span-2">
                <label htmlFor="property-image-url">Image URL (optional)</label>
                <input
                  id="property-image-url"
                  name="imageUrl"
                  type="url"
                  value={propertyForm.imageUrl}
                  onChange={(event) =>
                    updateField('imageUrl', event.target.value)
                  }
                  placeholder="https://picsum.photos/seed/new-prop/800/500"
                  className="form-input"
                />
              </div>

              <div className="form-field add-property-span-2">
                <label htmlFor="property-description">Description</label>
                <textarea
                  id="property-description"
                  name="description"
                  rows={4}
                  value={propertyForm.description}
                  onChange={(event) =>
                    updateField('description', event.target.value)
                  }
                  placeholder="Describe the property features, neighborhood, and highlights..."
                  className="form-input add-property-textarea"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="auth-error">
                {formError}
              </p>
            )}

            {formSuccess && (
              <p role="status" className="auth-notice">
                {formSuccess}
              </p>
            )}

            <div className="add-property-actions">
              <button
                type="submit"
                className="btn-primary"
                disabled={isSubmittingProperty}
              >
                {isSubmittingProperty ? 'Publishing...' : 'Publish Property'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={isSubmittingProperty}
                onClick={() => {
                  setPropertyForm(INITIAL_PROPERTY_FORM)
                  setFormError(null)
                  setFormSuccess(null)
                }}
              >
                Reset
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  )
}
