import { useState } from 'react'
import type { FormEvent } from 'react'

export interface PropertyFilters {
  city?: string
  maxPrice?: number
}

export interface PropertyFilterProps {
  onApply: (filters: PropertyFilters) => void
}

export function PropertyFilter({ onApply }: PropertyFilterProps) {
  const [city, setCity] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const filters: PropertyFilters = {}

    if (city.trim() !== '') {
      filters.city = city.trim()
    }
    if (maxPrice.trim() !== '') {
      const parsed = Number(maxPrice)
      if (!(parsed > 0)) {
        setError('Max price must be greater than zero.')
        return
      }
      filters.maxPrice = parsed
    }

    setError(null)
    onApply(filters)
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
      <div style={{ flex: '1 1 180px' }}>
        <label htmlFor="filter-city">City</label>
        <input
          id="filter-city"
          type="text"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="e.g. Izmir"
          style={{
            display: 'block',
            width: '100%',
            padding: '8px',
            boxSizing: 'border-box',
          }}
        />
      </div>
      <div style={{ flex: '1 1 180px' }}>
        <label htmlFor="filter-max-price">Max price</label>
        <input
          id="filter-max-price"
          type="number"
          min="1"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
          aria-invalid={error !== null}
          placeholder="e.g. 250000"
          style={{
            display: 'block',
            width: '100%',
            padding: '8px',
            boxSizing: 'border-box',
          }}
        />
      </div>
      <button
        type="submit"
        style={{
          padding: '10px 16px',
          borderRadius: '6px',
          border: 'none',
          backgroundColor: 'var(--accent)',
          color: '#fff',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Apply filters
      </button>
      <button
        type="button"
        onClick={handleClear}
        style={{
          padding: '10px 16px',
          borderRadius: '6px',
          border: '1px solid var(--border)',
          backgroundColor: 'transparent',
          color: 'inherit',
          cursor: 'pointer',
        }}
      >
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
