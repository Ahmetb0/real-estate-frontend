import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Property } from '../components/PropertyCard'
import { PropertiesPage } from './PropertiesPage'

function buildProperty(overrides: Partial<Property> = {}): Property {
  return {
    id: 1,
    title: 'Demo Izmir Flat',
    city: 'Izmir',
    address: '101 Sample Rd, Izmir',
    listingType: 'Sale',
    price: 240000,
    currency: 'USD',
    bedrooms: 3,
    areaSqm: 135,
    isAvailable: true,
    ...overrides,
  }
}

function applyCity(city: string) {
  fireEvent.change(screen.getByLabelText('City'), { target: { value: city } })
  fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
}

describe('PropertiesPage', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows a loading message and then the loaded properties', async () => {
    const loadProperties = vi.fn().mockResolvedValue([
      buildProperty(),
      buildProperty({ id: 2, title: 'Demo Istanbul Loft' }),
    ])
    render(<PropertiesPage loadProperties={loadProperties} />)

    expect(screen.getByText('Loading properties...')).toBeInTheDocument()
    expect(await screen.findByText('Demo Izmir Flat')).toBeInTheDocument()
    expect(screen.getByText('Demo Istanbul Loft')).toBeInTheDocument()
    expect(screen.queryByText('Loading properties...')).not.toBeInTheDocument()
    expect(loadProperties).toHaveBeenCalledExactlyOnceWith({})
  })

  it('hides properties that are not available', async () => {
    const loadProperties = vi.fn().mockResolvedValue([
      buildProperty(),
      buildProperty({ id: 2, title: 'Inactive Flat', isAvailable: false }),
    ])
    render(<PropertiesPage loadProperties={loadProperties} />)

    expect(await screen.findByText('Demo Izmir Flat')).toBeInTheDocument()
    expect(screen.queryByText('Inactive Flat')).not.toBeInTheDocument()
  })

  it('reloads with the applied filters', async () => {
    const loadProperties = vi.fn().mockResolvedValue([buildProperty()])
    render(<PropertiesPage loadProperties={loadProperties} />)
    await screen.findByText('Demo Izmir Flat')

    fireEvent.change(screen.getByLabelText('Max price'), {
      target: { value: '300000' },
    })
    applyCity('Izmir')

    await screen.findByText('Demo Izmir Flat')
    expect(loadProperties).toHaveBeenLastCalledWith({
      city: 'Izmir',
      maxPrice: 300000,
    })
  })

  it('shows an empty state when nothing matches', async () => {
    render(<PropertiesPage loadProperties={vi.fn().mockResolvedValue([])} />)

    expect(
      await screen.findByText('No properties match your filters.'),
    ).toBeInTheDocument()
  })

  it('shows an error and loads again on retry', async () => {
    const loadProperties = vi
      .fn()
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce([buildProperty()])
    render(<PropertiesPage loadProperties={loadProperties} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Properties could not be loaded.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Demo Izmir Flat')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('ignores a slow response from an earlier filter', async () => {
    let resolveFirst: (properties: Property[]) => void = () => {}
    const loadProperties = vi
      .fn()
      .mockReturnValueOnce(
        new Promise<Property[]>((resolve) => {
          resolveFirst = resolve
        }),
      )
      .mockResolvedValueOnce([buildProperty({ title: 'New Result' })])
    render(<PropertiesPage loadProperties={loadProperties} />)
    applyCity('Izmir')
    await screen.findByText('New Result')

    await act(async () => resolveFirst([buildProperty({ title: 'Old Result' })]))

    expect(screen.getByText('New Result')).toBeInTheDocument()
    expect(screen.queryByText('Old Result')).not.toBeInTheDocument()
  })
})
