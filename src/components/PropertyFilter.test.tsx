import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PropertyFilter } from './PropertyFilter'

function fillAndApply(city: string, maxPrice: string) {
  fireEvent.change(screen.getByLabelText('City'), { target: { value: city } })
  fireEvent.change(screen.getByLabelText('Max price'), {
    target: { value: maxPrice },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
}

describe('PropertyFilter', () => {
  afterEach(() => {
    cleanup()
  })

  it('applies a trimmed city and a numeric max price', () => {
    const onApply = vi.fn()
    render(<PropertyFilter onApply={onApply} />)

    fillAndApply('  Izmir ', '250000')

    expect(onApply).toHaveBeenCalledExactlyOnceWith({
      city: 'Izmir',
      maxPrice: 250000,
    })
  })

  it('leaves out blank filters', () => {
    const onApply = vi.fn()
    render(<PropertyFilter onApply={onApply} />)

    fillAndApply('   ', '')

    expect(onApply).toHaveBeenCalledExactlyOnceWith({})
  })

  it.each(['0', '-5'])('rejects a max price of %s', (maxPrice) => {
    const onApply = vi.fn()
    render(<PropertyFilter onApply={onApply} />)

    fillAndApply('Izmir', maxPrice)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Max price must be greater than zero.',
    )
    expect(onApply).not.toHaveBeenCalled()
  })

  it('clears both fields and applies empty filters', () => {
    const onApply = vi.fn()
    render(<PropertyFilter onApply={onApply} />)
    fillAndApply('Izmir', '250000')

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.getByLabelText('City')).toHaveValue('')
    expect(screen.getByLabelText('Max price')).toHaveValue(null)
    expect(onApply).toHaveBeenLastCalledWith({})
  })

  it('applies min price and listing type filters and validates price range', () => {
    const onApply = vi.fn()
    render(<PropertyFilter onApply={onApply} />)

    fireEvent.change(screen.getByLabelText('Listing type'), {
      target: { value: 'Rent' },
    })
    fireEvent.change(screen.getByLabelText('Min price'), {
      target: { value: '2000' },
    })
    fireEvent.change(screen.getByLabelText('Max price'), {
      target: { value: '1500' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Min price cannot exceed max price.',
    )
    expect(onApply).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Max price'), {
      target: { value: '3000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }))

    expect(onApply).toHaveBeenCalledExactlyOnceWith({
      minPrice: 2000,
      maxPrice: 3000,
      listingType: 'Rent',
    })
  })
})
