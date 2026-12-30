export interface Property {
  id: number
  title: string
  city: string
  address: string
  listingType: string
  price: number
  currency: string
  bedrooms: number
  areaSqm: number
  isAvailable: boolean
}

export interface PropertyCardProps {
  property: Property
}

export function PropertyCard({ property }: PropertyCardProps) {
  const isRental = property.listingType === 'Rent'

  return (
    <article
      style={{
        border: '1px solid var(--border)',
        borderRadius: '8px',
        overflow: 'hidden',
        height: '100%',
      }}
    >
      <div
        style={{
          display: 'grid',
          placeItems: 'center',
          height: '140px',
          background: 'var(--code-bg)',
          fontSize: '0.85rem',
        }}
      >
        No photo available
      </div>
      <div style={{ display: 'grid', gap: '8px', padding: '14px' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
          {isRental ? 'For Rent' : 'For Sale'}
        </span>
        <h2 style={{ margin: 0 }}>{property.title}</h2>
        <p>{property.address || property.city}</p>
        <p>
          {`${property.bedrooms} ${property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}, ${property.areaSqm} m²`}
        </p>
        <strong style={{ color: 'var(--text-h)' }}>
          {`${property.price.toLocaleString('en-US')} ${property.currency}${isRental ? ' / month' : ''}`}
        </strong>
      </div>
    </article>
  )
}
