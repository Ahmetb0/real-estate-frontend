import { useState } from 'react'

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
  imageUrl?: string | null
  isAvailable: boolean
}

export interface PropertyCardProps {
  property: Property
  onBookViewing?: (property: Property) => void
}

function formatPrice({ price, currency, listingType }: Property): string {
  const amount = `${price.toLocaleString('en-US')} ${currency}`
  return listingType === 'Rent' ? `${amount} / month` : amount
}

function formatFeatures({ bedrooms, areaSqm }: Property): string {
  return `${bedrooms} ${bedrooms === 1 ? 'bedroom' : 'bedrooms'}, ${areaSqm} m²`
}

export function PropertyCard({ property, onBookViewing }: PropertyCardProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)
  const imageUrl = property.imageUrl?.trim() ?? ''
  const showImage = imageUrl !== '' && failedImageUrl !== imageUrl
  const isRent = property.listingType === 'Rent'

  return (
    <article className="property-card">
      <div className="property-card-media">
        {showImage ? (
          <img
            src={imageUrl}
            alt={property.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailedImageUrl(imageUrl)}
            className="property-card-img"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <span className="property-card-fallback">No photo available</span>
        )}
      </div>

      <div className="property-card-body">
        <span
          className={`listing-type-badge${isRent ? ' is-rent' : ' is-sale'}`}
        >
          {isRent ? 'For Rent' : 'For Sale'}
        </span>
        <h2 className="property-card-title">{property.title}</h2>
        <p className="property-card-location">
          {property.address || property.city}
        </p>
        <p className="property-card-features">{formatFeatures(property)}</p>

        <div className="property-card-footer">
          <strong className="property-card-price">
            {formatPrice(property)}
          </strong>
          {onBookViewing && (
            <button
              type="button"
              onClick={() => onBookViewing(property)}
              className="btn-primary property-card-cta"
            >
              Book Viewing
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
