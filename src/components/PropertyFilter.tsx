import { useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'

export interface PropertyFilters {
  city?: string
  maxPrice?: number
}

export interface PropertyFilterProps {
  onApply: (filters: PropertyFilters) => void
}

const FIELD_STYLE: CSSProperties = { flex: '1 1 180px' }

const INPUT_STYLE: CSSProperties = {
  display: 'block',
  width: '100%',
  padding: '8px',
  boxSizing: 'border-box',
}

const BUTTON_STYLE: CSSProperties = {
  padding: '10px 16px',
  borderRadius: '6px',
  border: '1px solid var(--border)',
  backgroundColor: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
}

const PRIMARY_BUTTON_STYLE: CSSProperties = {
  ...BUTTON_STYLE,
  borderColor: 'transparent',
  backgroundColor: 'var(--accent)',
  color: '#fff',
  fontWeight: 600,
}

function buildFilters(city: string, maxPrice: number | null): PropertyFilters {
  const filters: PropertyFilters = {}
  if (city !== '') filters.city = city
  if (maxPrice !== null) filters.maxPrice = maxPrice
  return filters
}

export function PropertyFilter({ onApply }: PropertyFilterProps) {
  const [city, setCity] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsedMaxPrice = maxPrice.trim() === '' ? null : Number(maxPrice)

    if (parsedMaxPrice !== null && !(parsedMaxPrice > 0)) {
      setError('Max price must be greater than zero.')
      return
    }

    setError(null)
    onApply(buildFilters(city.trim(), parsedMaxPrice))
  }

  const handleClear = () => {
    setCity('')
    setMaxPrice('')
    setError(null)
    onApply({})
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Filter properties"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'end',
        gap: '12px',
        padding: '16px',
        border: '1px solid var(--border)',
        borderRadius: '8px',
      }}
    >
      <div style={FIELD_STYLE}>
        <label htmlFor="filter-city">City</label>
        <input
          id="filter-city"
          type="text"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="e.g. Izmir"
          style={INPUT_STYLE}
        />
      </div>
      <div style={FIELD_STYLE}>
        <label htmlFor="filter-max-price">Max price</label>
        <input
          id="filter-max-price"
          type="number"
          min="1"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
          aria-invalid={error !== null}
          placeholder="e.g. 250000"
          style={INPUT_STYLE}
        />
      </div>
      <button type="submit" style={PRIMARY_BUTTON_STYLE}>
        Apply filters
      </button>
      <button type="button" onClick={handleClear} style={BUTTON_STYLE}>
        Clear filters
      </button>
      {error && (
        <p
          role="alert"
          style={{ flexBasis: '100%', color: '#dc2626', fontSize: '0.85rem' }}
        >
          {error}
        </p>
      )}
    </form>
  )
}
