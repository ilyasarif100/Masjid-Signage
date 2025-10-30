/**
 * AnnouncementsTicker Component
 * Scrolling ticker displaying announcements
 * Optimized for large signage displays
 * 
 * @param {Array<string>} announcements - Array of announcement strings
 */
import { useState, useEffect } from 'react'

export default function AnnouncementsTicker({ announcements }) {
  const [currentIndex, setCurrentIndex] = useState(0)

  // Don't render if no announcements
  if (!announcements || announcements.length === 0) return null

  // Cycle through announcements every 5 seconds
  useEffect(() => {
    if (announcements.length <= 1) return

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % announcements.length)
    }, 5000) // Change announcement every 5 seconds

    return () => clearInterval(interval)
  }, [announcements.length])

  const currentAnnouncement = announcements[currentIndex] || announcements[0]

  return (
    <div className="bg-white/10 backdrop-blur-md border-y border-white/10 text-white py-3 px-6 overflow-hidden">
      <div className="flex items-center justify-center gap-3">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
        <div className="flex-1 text-center">
          <p className="text-xl font-medium transition-opacity duration-500 text-white/90">
            {currentAnnouncement}
          </p>
        </div>
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </div>
    </div>
  )
}

