/**
 * PrayerIcon Component
 * Displays universal icons for prayers that work across all devices
 * Uses SVG icons or simple text symbols
 */

const iconMap = {
  // Fajr: crack of dawn — first light at horizon with sun just peeking
  'Fajr': (
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      {/* Horizon */}
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15.5h18" />
      {/* Sun peeking at horizon (semi-circle) */}
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 15.5a5 5 0 0110 0" />
      {/* Subtle rays */}
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8.5v1.5M8.8 9.3l-1 .9M15.2 9.3l1 .9" />
    </svg>
  ),
  'Dhuhr': (
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  // Jumuah: Friday prayer - same as Dhuhr but often shown with mosque indicator
  'Jumuah': (
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  // Asr: second afternoon — sun around 45° above horizon with strong rays
  'Asr': (
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      {/* Horizon */}
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 18h18" />
      {/* Sun at ~45° (upper-right quadrant) */}
      <circle cx="16" cy="10" r="3" strokeWidth={1.5} />
      {/* Rays beaming like midday, oriented around the sun */}
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="
        M16 5.8 v1.0
        M19.2 7.0 l-.8.5
        M20.2 10 h-1.0
        M19.2 13.0 l-.8-.5
        M16 14.2 v-1.0
        M12.8 13.0 l.8-.5
        M11.8 10 h1.0
        M12.8 7.0 l.8.5
      " />
    </svg>
  ),
  // Maghrib: sun has just set completely — sun below horizon with afterglow
  'Maghrib': (
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      {/* Horizon */}
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 14.5h18" />
      {/* Sun below horizon (hidden semi-circle) */}
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 14.5a5 5 0 0110 0" className="opacity-60" />
      {/* Afterglow line */}
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 16.5h14" />
    </svg>
  ),
  'Isha': (
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  ),
  'default': (
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  )
}

export default function PrayerIcon({ prayerName, className = "w-8 h-8" }) {
  const icon = iconMap[prayerName] || iconMap['default']
  
  return (
    <div className={className} role="img" aria-label={prayerName}>
      {icon}
    </div>
  )
}

