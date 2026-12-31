import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { PropertyCard } from './PropertyCard'
import type { Property } from './PropertyCard'

const PROPERTY: Property = {
  id: 1,
  title: 'Demo Seaside Apartment',
  city: 'Izmir',
  address: '101 Sample Rd, Izmir',
  listingType: 'Sale',
  price: 240000,
  currency: 'USD',
  bedrooms: 3,
  areaSqm: 135,
  isAvailable: true,
}

describe('PropertyCard', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows the title, location, listing type, price and features', () => {
    render(<PropertyCard property={PROPERTY} />)

    expect(
      screen.getByRole('heading', { name: 'Demo Seaside Apartment' }),
    ).toBeInTheDocument()
    expect(screen.getByText('101 Sample Rd, Izmir')).toBeInTheDocument()
    expect(screen.getByText('For Sale')).toBeInTheDocument()
    expect(screen.getByText('240,000 USD')).toBeInTheDocument()
    expect(screen.getByText('3 bedrooms, 135 m²')).toBeInTheDocument()
  })

  it('shows a monthly price and singular bedroom for a rental', () => {
    render(
      <PropertyCard
        property={{
          ...PROPERTY,
          listingType: 'Rent',
          price: 1450,
          bedrooms: 1,
        }}
      />,
    )

    expect(screen.getByText('For Rent')).toBeInTheDocument()
    expect(screen.getByText('1,450 USD / month')).toBeInTheDocument()
    expect(screen.getByText('1 bedroom, 135 m²')).toBeInTheDocument()
  })

  it('falls back to the city when the address is empty', () => {
    render(<PropertyCard property={{ ...PROPERTY, address: '' }} />)
    expect(screen.getByText('Izmir')).toBeInTheDocument()
  })
})
