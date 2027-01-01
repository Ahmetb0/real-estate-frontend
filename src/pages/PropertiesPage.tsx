import { useEffect, useState } from 'react'
import { PropertyCard } from '../components/PropertyCard'
import type { Property } from '../components/PropertyCard'
import { PropertyFilter } from '../components/PropertyFilter'
import type { PropertyFilters } from '../components/PropertyFilter'

export interface PropertiesPageProps {
  /** Pass a stable function, for example getProperties from the API client. */
  loadProperties: (filters: PropertyFilters) => Promise<Property[]>
  onBookViewing?: (property: Property) => void
}

interface LoadResult {
  filters: PropertyFilters
  properties: Property[]
  failed: boolean
}

function PropertyList({
  properties,
  onBookViewing,
}: {
  properties: Property[]
  onBookViewing?: (property: Property) => void
}) {
  if (properties.length === 0) {
    return <p>No properties match your filters.</p>
  }

  return (
    <ul
      style={{
        listStyle: 'none',
        padding: 0,
        margin: 0,
        display: 'grid',
        gridTemplateColumns:
          'repeat(auto-fill, minmax(min(260px, 100%), 1fr))',
        gap: '16px',
      }}
    >
      {properties.map((property) => (
        <li key={property.id}>
          <PropertyCard property={property} onBookViewing={onBookViewing} />
        </li>
      ))}
    </ul>
  )
}

export function PropertiesPage({
  loadProperties,
  onBookViewing,
}: PropertiesPageProps) {
  // Every apply or retry sets a new object, which triggers a reload.
  const [filters, setFilters] = useState<PropertyFilters>({})
  const [result, setResult] = useState<LoadResult | null>(null)

  useEffect(() => {
    let isCurrent = true

    loadProperties(filters).then(
      (properties) => {
        if (isCurrent) setResult({ filters, properties, failed: false })
      },
      () => {
        if (isCurrent) setResult({ filters, properties: [], failed: true })
      },
    )

    return () => {
      isCurrent = false
    }
  }, [filters, loadProperties])

  const isLoading = result?.filters !== filters
  const properties = (result?.properties ?? []).filter(
    (property) => property.isAvailable,
  )

  return (
    <main
      style={{
        display: 'grid',
        gap: '24px',
        padding: '24px',
        textAlign: 'left',
      }}
    >
      <header>
        <h1>Properties</h1>
        <p>Browse homes for sale and rent.</p>
      </header>

      <PropertyFilter onApply={setFilters} />

      <section aria-label="Property list" aria-busy={isLoading}>
        {isLoading ? (
          <p role="status">Loading properties...</p>
        ) : result?.failed ? (
          <div role="alert">
            <p>Properties could not be loaded.</p>
            <button type="button" onClick={() => setFilters({ ...filters })}>
              Try again
            </button>
          </div>
        ) : (
          <PropertyList
            properties={properties}
            onBookViewing={onBookViewing}
          />
        )}
      </section>
    </main>
  )
}
