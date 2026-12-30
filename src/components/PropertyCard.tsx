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

function formatPrice({ price, currency, listingType }: Property): string {
  const amount = `${price.toLocaleString('en-US')} ${currency}`
  return listingType === 'Rent' ? `${amount} / month` : amount
}

function formatFeatures({ bedrooms, areaSqm }: Property): string {
  return `${bedrooms} ${bedrooms === 1 ? 'bedroom' : 'bedrooms'}, ${areaSqm} m²`
}

export function PropertyCard({ property }: PropertyCardProps) {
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
          {property.listingType === 'Rent' ? 'For Rent' : 'For Sale'}
        </span>
        <h2 style={{ margin: 0 }}>{property.title}</h2>
        <p>{property.address || property.city}</p>
        <p>{formatFeatures(property)}</p>
        <strong style={{ color: 'var(--text-h)' }}>
          {formatPrice(property)}
        </strong>
      </div>
    </article>
  )
}
