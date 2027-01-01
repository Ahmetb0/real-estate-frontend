import { useState } from 'react'
import type { FormEvent } from 'react'

export interface PropertyFilters {
  city?: string
  minPrice?: number
  maxPrice?: number
  listingType?: string
}

export interface PropertyFilterProps {
  onApply: (filters: PropertyFilters) => void
}

function buildFilters(
  city: string,
  minPrice: number | null,
  maxPrice: number | null,
  listingType: string,
): PropertyFilters {
  const filters: PropertyFilters = {}
  if (city !== '') filters.city = city
  if (minPrice !== null) filters.minPrice = minPrice
  if (maxPrice !== null) filters.maxPrice = maxPrice
  if (listingType !== '') filters.listingType = listingType
  return filters
}

export function PropertyFilter({ onApply }: PropertyFilterProps) {
  const [city, setCity] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [listingType, setListingType] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsedMinPrice = minPrice.trim() === '' ? null : Number(minPrice)
    const parsedMaxPrice = maxPrice.trim() === '' ? null : Number(maxPrice)

    if (parsedMaxPrice !== null && !(parsedMaxPrice > 0)) {
      setError('Max price must be greater than zero.')
      return
    }
    if (parsedMinPrice !== null && !(parsedMinPrice > 0)) {
      setError('Min price must be greater than zero.')
      return
    }
    if (
      parsedMinPrice !== null &&
      parsedMaxPrice !== null &&
      parsedMinPrice > parsedMaxPrice
    ) {
      setError('Min price cannot exceed max price.')
      return
    }

    setError(null)
    onApply(
      buildFilters(
        city.trim(),
        parsedMinPrice,
        parsedMaxPrice,
        listingType.trim(),
      ),
    )
  }

  const handleClear = () => {
    setCity('')
    setMinPrice('')
    setMaxPrice('')
    setListingType('')
    setError(null)
    onApply({})
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Filter properties"
      className="property-filter"
    >
      <div className="form-field property-filter-field">
        <label htmlFor="filter-city">City</label>
        <input
          id="filter-city"
          type="text"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="e.g. Izmir"
          className="form-input"
        />
      </div>

      <div className="form-field property-filter-field">
        <label htmlFor="filter-listing-type">Listing type</label>
        <select
          id="filter-listing-type"
          value={listingType}
          onChange={(event) => setListingType(event.target.value)}
          className="form-input"
        >
          <option value="">All</option>
          <option value="Sale">Sale</option>
          <option value="Rent">Rent</option>
        </select>
      </div>

      <div className="form-field property-filter-field">
        <label htmlFor="filter-min-price">Min price</label>
        <input
          id="filter-min-price"
          type="number"
          min="1"
          value={minPrice}
          onChange={(event) => setMinPrice(event.target.value)}
          aria-invalid={error !== null}
          placeholder="e.g. 100000"
          className="form-input"
        />
      </div>

      <div className="form-field property-filter-field">
        <label htmlFor="filter-max-price">Max price</label>
        <input
          id="filter-max-price"
          type="number"
          min="1"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
          aria-invalid={error !== null}
          placeholder="e.g. 250000"
          className="form-input"
        />
      </div>

      <div className="property-filter-actions">
        <button type="submit" className="btn-primary">
          Apply filters
        </button>
        <button type="button" onClick={handleClear} className="btn-secondary">
          Clear filters
        </button>
      </div>

      {error && (
        <p role="alert" className="form-error property-filter-error">
          {error}
        </p>
      )}
    </form>
  )
}
