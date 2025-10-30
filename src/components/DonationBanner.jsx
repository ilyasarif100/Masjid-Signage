/**
 * DonationBanner Component
 * Optional banner displaying donation information
 * Optimized for large signage displays
 * 
 * @param {Object} donationInfo - Object with enabled flag and message
 */
export default function DonationBanner({ donationInfo }) {
  if (!donationInfo || !donationInfo.enabled) return null

  return (
    <div className="bg-white/10 backdrop-blur-md border-t border-white/10 text-white py-3 px-6">
      <div className="flex items-center justify-center gap-3">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        <p className="text-xl font-medium text-white/90">
          {donationInfo.message}
        </p>
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      </div>
    </div>
  )
}