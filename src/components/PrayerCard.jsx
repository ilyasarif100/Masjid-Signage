import { calculateIqamaTime, formatTimeByFormat } from '../utils/prayerUtils'
import PrayerIcon from './PrayerIcon'

/**
 * PrayerCard Component
 * Compact horizontal card for prayer times
 * Designed for horizontal row layout - not vertical columns
 */
export default function PrayerCard({ prayer, isNext, timeFormat = '24' }) {
  // Defensive check - ensure prayer has required data
  if (!prayer || !prayer.athanTime) {
    return null
  }
  
  const iqamaTime = calculateIqamaTime(prayer.athanTime, prayer.offsetMinutes || 10)
  
  return (
    <div
      className={`
        relative rounded-2xl shadow-lg p-6 border w-full
        transition-all duration-300 ease-in-out backdrop-blur-md
        ${isNext 
          ? 'bg-white/20 border-white/40 ring-2 ring-white/30 shadow-2xl scale-[1.02]' 
          : 'bg-white/10 border-white/10 hover:bg-white/15'
        }
      `}
    >
      {/* Prayer Name & Icon */}
      <div className="flex items-center gap-3 mb-4">
        <PrayerIcon prayerName={prayer.name} className="w-8 h-8 text-white" />
        <h3 className={`text-2xl font-bold ${isNext ? 'text-white' : 'text-white'}`}>
          {prayer.name}
        </h3>
      </div>
      
      {/* Times - Side by Side */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className={`text-xs font-medium mb-1 ${isNext ? 'text-white/70' : 'text-white/60'}`}>
            ATHAN
          </div>
          <div className={`text-2xl font-bold ${isNext ? 'text-white' : 'text-white'}`}>
            {formatTimeByFormat(prayer.athanTime, timeFormat)}
          </div>
        </div>
        <div>
          <div className={`text-xs font-medium mb-1 ${isNext ? 'text-white/70' : 'text-white/60'}`}>
            IQAMA
          </div>
          <div className={`text-2xl font-bold text-white`}>
            {formatTimeByFormat(iqamaTime, timeFormat)}
          </div>
        </div>
      </div>
    </div>
  )
}