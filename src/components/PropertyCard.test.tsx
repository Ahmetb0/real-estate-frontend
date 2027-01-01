import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

  it('renders the property image when imageUrl is provided', () => {
    const imageUrl = 'https://picsum.photos/seed/prop-1/800/500'
    render(<PropertyCard property={{ ...PROPERTY, imageUrl }} />)

    const image = screen.getByRole('img', { name: 'Demo Seaside Apartment' })
    expect(image).toHaveAttribute('src', imageUrl)
    expect(image).toHaveAttribute('alt', 'Demo Seaside Apartment')
    expect(image).toHaveAttribute('loading', 'lazy')
    expect(image).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(screen.queryByText('No photo available')).not.toBeInTheDocument()
  })

  it('shows the fallback text when imageUrl is missing or null', () => {
    const { rerender } = render(
      <PropertyCard property={{ ...PROPERTY, imageUrl: undefined }} />,
    )
    expect(screen.getByText('No photo available')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()

    rerender(<PropertyCard property={{ ...PROPERTY, imageUrl: null }} />)
    expect(screen.getByText('No photo available')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('falls back to placeholder on image load error and resets when imageUrl changes', () => {
    const brokenUrl = 'https://picsum.photos/seed/broken/800/500'
    const nextUrl = 'https://picsum.photos/seed/prop-2/800/500'

    const { rerender } = render(
      <PropertyCard property={{ ...PROPERTY, imageUrl: brokenUrl }} />,
    )

    fireEvent.error(screen.getByRole('img', { name: 'Demo Seaside Apartment' }))
    expect(screen.getByText('No photo available')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()

    rerender(<PropertyCard property={{ ...PROPERTY, imageUrl: nextUrl }} />)
    const updatedImage = screen.getByRole('img', {
      name: 'Demo Seaside Apartment',
    })
    expect(updatedImage).toHaveAttribute('src', nextUrl)
    expect(screen.queryByText('No photo available')).not.toBeInTheDocument()
  })
})
