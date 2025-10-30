import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { masjidData as defaultMasjidData, prayerTimes as defaultPrayerTimes, jumuahTimes as defaultJumuahTimes, announcements as defaultAnnouncements, donationInfo as defaultDonationInfo, displaySettings as defaultDisplaySettings } from '../data/prayerData'
import { getNextPrayer, calculateIqamaTime, getCurrentPrayerTimes, formatTimeByFormat } from '../utils/prayerUtils'
import PrayerCard from '../components/PrayerCard'
import PrayerIcon from '../components/PrayerIcon'
import AnnouncementsTicker from '../components/AnnouncementsTicker'
import DonationBanner from '../components/DonationBanner'

/**
 * Display Page Component
 * Main signage display page - optimized for masjid goers
 * 
 * Layout priority:
 * 1. Masjid name & current time (header)
 * 2. Next prayer (large, prominent)
 * 3. All prayer times (horizontal row)
 * 4. Announcements & donations (footer)
 */
export default function Display() {
  const navigate = useNavigate()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [nextPrayer, setNextPrayer] = useState(null)
  const [masjidData, setMasjidData] = useState(defaultMasjidData)
  const [prayerTimes, setPrayerTimes] = useState(defaultPrayerTimes)
  const [jumuahTimes, setJumuahTimes] = useState(defaultJumuahTimes)
  const [currentPrayerTimes, setCurrentPrayerTimes] = useState([])
  const [announcements, setAnnouncements] = useState(defaultAnnouncements)
  const [donationInfo, setDonationInfo] = useState(defaultDonationInfo)
  const [displaySettings, setDisplaySettings] = useState(defaultDisplaySettings)
  const [showConfigButton, setShowConfigButton] = useState(false)
  const [showAthanCountdown, setShowAthanCountdown] = useState(false)
  const [showAthanMessage, setShowAthanMessage] = useState(false)
  const [athanCountdownPrayer, setAthanCountdownPrayer] = useState(null)
  const [athanMessagePrayer, setAthanMessagePrayer] = useState(null)
  const [showIqamaCountdown, setShowIqamaCountdown] = useState(false)
  const [showIqamaSilence, setShowIqamaSilence] = useState(false)
  const [athanMessageStartTime, setAthanMessageStartTime] = useState(null)
  const [iqamaSilenceStartTime, setIqamaSilenceStartTime] = useState(null)
  const [iqamaSilencePrayer, setIqamaSilencePrayer] = useState(null)
  const [dismissedIqamaPrayerId, setDismissedIqamaPrayerId] = useState(null) // Track which prayer's silence screen was dismissed

  // Load configuration from localStorage
  useEffect(() => {
    const savedConfig = localStorage.getItem('masjidConfig')
    let prayerSchedule = defaultPrayerTimes
    let jumuahSchedule = defaultJumuahTimes
    
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig)
        if (config.masjidData) setMasjidData(config.masjidData)
        if (config.prayerTimes) {
          prayerSchedule = config.prayerTimes
          setPrayerTimes(config.prayerTimes)
        }
        if (config.jumuahTimes) {
          jumuahSchedule = config.jumuahTimes
          setJumuahTimes(config.jumuahTimes)
        }
        if (config.announcements) setAnnouncements(config.announcements)
        if (config.donationInfo) setDonationInfo(config.donationInfo)
        if (config.displaySettings) setDisplaySettings(config.displaySettings)
      } catch (e) {
        console.error('Error loading config:', e)
      }
    }
    
    // Get current prayer times based on today's date
    try {
      const todayTimes = getCurrentPrayerTimes(prayerSchedule, new Date(), jumuahSchedule)
      setCurrentPrayerTimes(todayTimes)
    } catch (e) {
      console.error('Error calculating prayer times:', e)
      // Fallback to defaults if there's an error
      const fallbackTimes = getCurrentPrayerTimes(defaultPrayerTimes, new Date(), defaultJumuahTimes)
      setCurrentPrayerTimes(fallbackTimes)
    }
  }, [])

  // Update current time every second
  useEffect(() => {
    setCurrentTime(new Date())
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Update current prayer times when date changes (or prayer schedule changes)
  useEffect(() => {
    // Load saved config or use default
    const savedConfig = localStorage.getItem('masjidConfig')
    let prayerSchedule = defaultPrayerTimes
    let jumuahSchedule = defaultJumuahTimes
    
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig)
        if (config.prayerTimes) prayerSchedule = config.prayerTimes
        if (config.jumuahTimes) jumuahSchedule = config.jumuahTimes
      } catch (e) {
        console.error('Error loading config:', e)
      }
    }
    
    // Get current prayer times based on today's date
    try {
      const todayTimes = getCurrentPrayerTimes(prayerSchedule, currentTime, jumuahSchedule)
      setCurrentPrayerTimes(todayTimes)
    } catch (e) {
      console.error('Error calculating prayer times:', e)
      // Fallback to defaults if there's an error
      const fallbackTimes = getCurrentPrayerTimes(defaultPrayerTimes, currentTime, defaultJumuahTimes)
      setCurrentPrayerTimes(fallbackTimes)
    }
  }, [currentTime, prayerTimes, jumuahTimes])

  // Update next prayer when current prayer times or time changes (include Jumuah on Friday)
  useEffect(() => {
    const todayIsFriday = currentTime.getDay() === 5
    let allPrayers = [...currentPrayerTimes]
    
    // On Friday, add Jumuah prayers to the list for next prayer calculation
    if (todayIsFriday && jumuahTimes && jumuahTimes.length > 0) {
      const jumuahPrayers = jumuahTimes.slice(0, 3).map((jumuah, index) => ({
        name: getJumuahName(index, jumuahTimes.length),
        icon: 'sun',
        athanTime: jumuah.athanTime || '12:00',
        offsetMinutes: jumuah.offsetMinutes || 10,
      }))
      
      // Insert Jumuah before Asr (for correct ordering in next prayer calculation)
      const asrIndex = allPrayers.findIndex(p => p.name === 'Asr')
      if (asrIndex >= 0) {
        allPrayers.splice(asrIndex, 0, ...jumuahPrayers)
      } else {
        allPrayers.push(...jumuahPrayers)
      }
    }
    
    if (allPrayers.length > 0) {
      const next = getNextPrayer(allPrayers, currentTime)
      setNextPrayer(next)
    }
  }, [currentTime, currentPrayerTimes, jumuahTimes])

  // Hide config button after 3 seconds of inactivity, show on mouse movement
  useEffect(() => {
    let hideTimer
    const handleMouseMove = () => {
      setShowConfigButton(true)
      clearTimeout(hideTimer)
      hideTimer = setTimeout(() => {
        setShowConfigButton(false)
      }, 3000)
    }

    window.addEventListener('mousemove', handleMouseMove)
    hideTimer = setTimeout(() => setShowConfigButton(false), 3000)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      clearTimeout(hideTimer)
    }
  }, [])

  // Format date and time for display
  const formattedDate = currentTime.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const formattedTime = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: displaySettings?.timeFormat !== '24',
  })

  // Helper: ordinal label for Jumuah names
  const getJumuahName = (index, total) => {
    if (!total || total <= 1) return 'Jumuah'
    const n = index + 1
    const suffix = (n % 10 === 1 && n % 100 !== 11)
      ? 'st'
      : (n % 10 === 2 && n % 100 !== 12)
      ? 'nd'
      : (n % 10 === 3 && n % 100 !== 13)
      ? 'rd'
      : 'th'
    return `${n}${suffix} Jumuah`
  }

  // Helper: merge today's regular prayers with Jumuah on Friday (for logic that needs full set)
  const getPrayersForToday = () => {
    const isFridayToday = currentTime.getDay() === 5
    if (!isFridayToday || !jumuahTimes || jumuahTimes.length === 0) return currentPrayerTimes

    const jumuahPrayers = jumuahTimes.slice(0, 3).map((j, index) => ({
      name: getJumuahName(index, jumuahTimes.length),
      icon: 'sun',
      athanTime: j.athanTime || '12:00',
      offsetMinutes: j.offsetMinutes || 10,
    }))

    const merged = [...currentPrayerTimes]
    const asrIndex = merged.findIndex(p => p.name === 'Asr')
    if (asrIndex >= 0) {
      merged.splice(asrIndex, 0, ...jumuahPrayers)
    } else {
      merged.push(...jumuahPrayers)
    }
    return merged
  }

  // Calculate countdown until next prayer
  const calculateCountdown = (targetTime) => {
    const now = currentTime
    const [targetHours, targetMinutes] = targetTime.split(':').map(Number)
    const target = new Date(now)
    target.setHours(targetHours, targetMinutes, 0, 0)
    
    // If target time has passed today, assume it's for tomorrow
    if (target < now) {
      target.setDate(target.getDate() + 1)
    }
    
    const diff = target - now
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)
    
    return { hours, minutes, seconds, totalMinutes: Math.floor(diff / (1000 * 60)) }
  }

  // Get current prayer (from Athan time until 10 minutes after Iqama)
  const getCurrentPrayer = () => {
    const prayersForToday = getPrayersForToday()
    if (!prayersForToday.length) return null
    
    const now = currentTime
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentSecond = now.getSeconds()
    const currentTotalMinutes = currentHour * 60 + currentMinute
    const currentTotalSeconds = currentTotalMinutes * 60 + currentSecond
    
    for (let i = 0; i < prayersForToday.length; i++) {
      const prayer = prayersForToday[i]
      if (!prayer || !prayer.athanTime) continue
      
      const [prayerHours, prayerMinutes] = prayer.athanTime.split(':').map(Number)
      const prayerTotalMinutes = prayerHours * 60 + prayerMinutes
      const iqamaTime = calculateIqamaTime(prayer.athanTime, prayer.offsetMinutes || 10)
      const [iqamaHours, iqamaMinutes] = iqamaTime.split(':').map(Number)
      const iqamaTotalMinutes = iqamaHours * 60 + iqamaMinutes
      const iqamaTotalSeconds = iqamaTotalMinutes * 60
      
      // Check if current time is between Athan and 10 minutes after Iqama
      const secondsSinceIqama = currentTotalSeconds - iqamaTotalSeconds
      const isAfterAthan = currentTotalMinutes >= prayerTotalMinutes
      const isWithin10MinutesAfterIqama = secondsSinceIqama >= 0 && secondsSinceIqama <= 600
      
      if (isAfterAthan && (currentTotalMinutes < iqamaTotalMinutes || isWithin10MinutesAfterIqama)) {
        return {
          prayer,
          iqamaTime,
          minutesUntilIqama: currentTotalMinutes < iqamaTotalMinutes 
            ? iqamaTotalMinutes - currentTotalMinutes 
            : 0
        }
      }
    }
    
    return null
  }

  const currentPrayer = getCurrentPrayer()
  const athanCountdown = nextPrayer ? calculateCountdown(nextPrayer.athanTime) : null
  // Only show Iqama countdown if we're before Iqama time (not after)
  const iqamaCountdownInProgress = currentPrayer ? (() => {
    const now = currentTime
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentSecond = now.getSeconds()
    const [iqamaHours, iqamaMinutes] = currentPrayer.iqamaTime.split(':').map(Number)
    
    // Check if current time is before Iqama time today
    const currentTotalMinutes = currentHour * 60 + currentMinute
    const iqamaTotalMinutes = iqamaHours * 60 + iqamaMinutes
    const currentTotalSeconds = currentTotalMinutes * 60 + currentSecond
    const iqamaTotalSeconds = iqamaTotalMinutes * 60
    
    // Only show countdown if we're before Iqama time
    if (currentTotalSeconds < iqamaTotalSeconds) {
      return calculateCountdown(currentPrayer.iqamaTime)
    }
    return null
  })() : null
  
  // Check which prayer's Iqama is about to start or just started
  const getIqamaPrayerInfo = () => {
    const prayersForToday = getPrayersForToday()
    if (!prayersForToday.length) return null
    
    const now = currentTime
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentSecond = now.getSeconds()
    const currentTotalMinutes = currentHour * 60 + currentMinute
    const currentTotalSeconds = currentTotalMinutes * 60 + currentSecond
    
    for (let i = 0; i < prayersForToday.length; i++) {
      const prayer = prayersForToday[i]
      if (!prayer || !prayer.athanTime) continue
      
      const [prayerHours, prayerMinutes] = prayer.athanTime.split(':').map(Number)
      const prayerTotalMinutes = prayerHours * 60 + prayerMinutes
      const iqamaTime = calculateIqamaTime(prayer.athanTime, prayer.offsetMinutes || 10)
      const [iqamaHours, iqamaMinutes] = iqamaTime.split(':').map(Number)
      const iqamaTotalMinutes = iqamaHours * 60 + iqamaMinutes
      const iqamaTotalSeconds = iqamaTotalMinutes * 60
      
      // Check if we're within 30 seconds before Iqama, at Iqama, or just after (within 10 minutes)
      const secondsUntilIqama = iqamaTotalSeconds - currentTotalSeconds
      const secondsSinceIqama = currentTotalSeconds - iqamaTotalSeconds
      
      // If we're at or just past Athan, and either:
      // 1. Within 30 seconds before Iqama (for countdown), OR
      // 2. At or within 10 minutes after Iqama (for silence screen)
      if (currentTotalMinutes >= prayerTotalMinutes && 
          ((secondsUntilIqama > 0 && secondsUntilIqama <= 30) || 
           (secondsSinceIqama >= 0 && secondsSinceIqama <= 600))) {
        return {
          prayer,
          iqamaTime,
          secondsUntilIqama: secondsUntilIqama > 0 ? secondsUntilIqama : 0,
          secondsSinceIqama: secondsSinceIqama >= 0 ? secondsSinceIqama : 0
        }
      }
    }
    
    return null
  }

  const iqamaPrayerInfo = getIqamaPrayerInfo()
  let iqamaCountdown = null
  let iqamaPrayer = null
  if (iqamaPrayerInfo) {
    // Calculate countdown (can be negative if past Iqama time, but we handle that)
    iqamaCountdown = {
      hours: 0,
      minutes: 0,
      seconds: Math.max(0, Math.floor(iqamaPrayerInfo.secondsUntilIqama)),
      totalMinutes: 0
    }
    iqamaPrayer = iqamaPrayerInfo.prayer
  }

  // Check if we should show Athan countdown (30 seconds before)
  useEffect(() => {
    if (athanCountdown && athanCountdown.totalMinutes === 0 && athanCountdown.seconds <= 30 && athanCountdown.seconds > 0 && !showAthanCountdown && !showAthanMessage) {
      setAthanCountdownPrayer(nextPrayer || athanCountdownPrayer)
      setShowAthanCountdown(true)
    }
    // Hide countdown when it reaches 0
    if (athanCountdown && athanCountdown.totalMinutes === 0 && athanCountdown.seconds === 0 && showAthanCountdown) {
      setShowAthanCountdown(false)
      // Lock the prayer for the message screen to avoid jumping to following prayer
      setAthanMessagePrayer(athanCountdownPrayer || nextPrayer)
      setShowAthanMessage(true)
      setAthanMessageStartTime(new Date())
    }
  }, [athanCountdown, showAthanCountdown, showAthanMessage, nextPrayer, athanCountdownPrayer])

  // Show "It's time for X prayer" message for 1 minute
  useEffect(() => {
    if (showAthanMessage && athanMessageStartTime) {
      const elapsed = (new Date() - athanMessageStartTime) / 1000 // seconds
      if (elapsed >= 60) {
        setShowAthanMessage(false)
        setAthanMessageStartTime(null)
        setAthanMessagePrayer(null)
      }
    }
  }, [currentTime, showAthanMessage, athanMessageStartTime])

  // Allow dismissing the Athan message via ESC
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && showAthanMessage) {
        setShowAthanMessage(false)
        setAthanMessageStartTime(null)
        setAthanMessagePrayer(null)
      }
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [showAthanMessage])

  const handleDismissAthanMessage = (e) => {
    e?.preventDefault?.()
    e?.stopPropagation?.()
    setShowAthanMessage(false)
    setAthanMessageStartTime(null)
    setAthanMessagePrayer(null)
  }

  // Helper function to find which prayer's Iqama just occurred (within last 10 minutes)
  const findIqamaPrayer = () => {
    const prayersForToday = getPrayersForToday()
    if (!prayersForToday.length) return null
    
    const now = currentTime
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentSecond = now.getSeconds()
    const currentTotalMinutes = currentHour * 60 + currentMinute
    const currentTotalSeconds = currentTotalMinutes * 60 + currentSecond
    
    // Check each prayer to see if its Iqama just occurred
    for (let i = 0; i < prayersForToday.length; i++) {
      const prayer = prayersForToday[i]
      if (!prayer || !prayer.athanTime) continue
      
      const [prayerHours, prayerMinutes] = prayer.athanTime.split(':').map(Number)
      const prayerTotalMinutes = prayerHours * 60 + prayerMinutes
      const iqamaTime = calculateIqamaTime(prayer.athanTime, prayer.offsetMinutes || 10)
      const [iqamaHours, iqamaMinutes] = iqamaTime.split(':').map(Number)
      const iqamaTotalMinutes = iqamaHours * 60 + iqamaMinutes
      const iqamaTotalSeconds = iqamaTotalMinutes * 60
      const secondsSinceIqama = currentTotalSeconds - iqamaTotalSeconds
      
      // If we're past Athan and within 10 minutes after Iqama, this is the active prayer
      if (currentTotalMinutes >= prayerTotalMinutes && secondsSinceIqama >= 0 && secondsSinceIqama <= 600) {
        return prayer
      }
    }
    
    return null
  }

  // Check if we should show Iqama countdown (30 seconds before) or silence screen
  useEffect(() => {
    if (!iqamaPrayerInfo || !iqamaPrayer) {
      // If we no longer have Iqama info, hide countdown (but not silence if it's already showing)
      if (showIqamaCountdown && !showIqamaSilence) {
        setShowIqamaCountdown(false)
      }
      // Clear dismissed flag if we're outside any Iqama window
      if (dismissedIqamaPrayerId) {
        setDismissedIqamaPrayerId(null)
      }
      return
    }
    
    const secondsUntilIqama = iqamaPrayerInfo.secondsUntilIqama
    const secondsSinceIqama = iqamaPrayerInfo.secondsSinceIqama
    const currentPrayerId = `${iqamaPrayer.name}-${iqamaPrayerInfo.iqamaTime}` // Unique ID for this prayer's Iqama
    
    // Show countdown 30 seconds before Iqama
    if (secondsUntilIqama > 0 && secondsUntilIqama <= 30 && !showIqamaCountdown && !showIqamaSilence) {
      setShowIqamaCountdown(true)
      // Clear dismissed flag when countdown starts (new Iqama coming)
      if (dismissedIqamaPrayerId === currentPrayerId) {
        setDismissedIqamaPrayerId(null)
      }
    }
    
    // Hide countdown if we're past the 30 second window (unless we're already showing silence or manually dismissed)
    if (secondsUntilIqama <= 0 && showIqamaCountdown && !showIqamaSilence && dismissedIqamaPrayerId !== currentPrayerId) {
      const correctPrayer = findIqamaPrayer() || iqamaPrayer
      setShowIqamaCountdown(false)
      setShowIqamaSilence(true)
      setIqamaSilenceStartTime(new Date())
      setIqamaSilencePrayer(correctPrayer)
    }
    
    // If Iqama time just passed (within first 30 seconds) and we haven't shown countdown or silence yet, and not dismissed
    if (secondsSinceIqama > 0 && secondsSinceIqama <= 30 && !showIqamaSilence && !showIqamaCountdown && dismissedIqamaPrayerId !== currentPrayerId) {
      const correctPrayer = findIqamaPrayer() || iqamaPrayer
      setShowIqamaSilence(true)
      setIqamaSilenceStartTime(new Date())
      setIqamaSilencePrayer(correctPrayer)
    }
  }, [iqamaPrayerInfo, iqamaPrayer, showIqamaCountdown, showIqamaSilence, currentTime, currentPrayerTimes, dismissedIqamaPrayerId])

  // Show "Silence - X prayer is in session" for 10 minutes after Iqama starts (or until manually dismissed)
  useEffect(() => {
    if (showIqamaSilence && iqamaSilenceStartTime && iqamaSilencePrayer) {
      const elapsed = (new Date() - iqamaSilenceStartTime) / 1000 / 60 // minutes
      // Auto-dismiss after 10 minutes
      if (elapsed >= 10) {
        setShowIqamaSilence(false)
        setIqamaSilenceStartTime(null)
        setIqamaSilencePrayer(null)
      }
    }
  }, [currentTime, showIqamaSilence, iqamaSilenceStartTime, iqamaSilencePrayer])

  // Handle manual dismissal of silence screen - always works, prevents event bubbling
  const handleDismissSilence = (e) => {
    e.preventDefault()
    e.stopPropagation()
    // Mark this prayer's Iqama as dismissed so it won't come back
    if (iqamaSilencePrayer) {
      const iqamaTime = calculateIqamaTime(iqamaSilencePrayer.athanTime, iqamaSilencePrayer.offsetMinutes || 10)
      const dismissedId = `${iqamaSilencePrayer.name}-${iqamaTime}`
      setDismissedIqamaPrayerId(dismissedId)
    }
    setShowIqamaSilence(false)
    setIqamaSilenceStartTime(null)
    setIqamaSilencePrayer(null)
  }
  
  // Also handle ESC key to dismiss
  useEffect(() => {
    const handleEscKey = (e) => {
      if (e.key === 'Escape' && showIqamaSilence && iqamaSilencePrayer) {
        // Mark this prayer's Iqama as dismissed
        const iqamaTime = calculateIqamaTime(iqamaSilencePrayer.athanTime, iqamaSilencePrayer.offsetMinutes || 10)
        const dismissedId = `${iqamaSilencePrayer.name}-${iqamaTime}`
        setDismissedIqamaPrayerId(dismissedId)
        setShowIqamaSilence(false)
        setIqamaSilenceStartTime(null)
        setIqamaSilencePrayer(null)
      }
    }
    window.addEventListener('keydown', handleEscKey)
    return () => window.removeEventListener('keydown', handleEscKey)
  }, [showIqamaSilence, iqamaSilencePrayer])
  
  // Also verify the prayer is correct while silence screen is showing (updates if needed)
  useEffect(() => {
    if (showIqamaSilence && iqamaSilencePrayer) {
      const correctPrayer = findIqamaPrayer()
      // If we found a different prayer, update it
      if (correctPrayer && correctPrayer.name !== iqamaSilencePrayer.name) {
        setIqamaSilencePrayer(correctPrayer)
      }
    }
  }, [showIqamaSilence, currentTime, currentPrayerTimes])

  // Don't reset silence screen when currentPrayer becomes null - it should stay for 10 minutes

  // Calculate next Friday and show Jumuah times on non-Friday days
  const getNextFriday = () => {
    const today = currentTime
    const dayOfWeek = today.getDay() // 0 = Sunday, 5 = Friday
    const daysUntilFriday = dayOfWeek === 5 ? 0 : (5 - dayOfWeek + 7) % 7 || 7
    const nextFriday = new Date(today)
    nextFriday.setDate(today.getDate() + daysUntilFriday)
    nextFriday.setHours(12, 0, 0, 0) // Set to noon for countdown
    return { date: nextFriday, daysUntil: daysUntilFriday }
  }

  const nextFridayInfo = getNextFriday()
  const isFriday = currentTime.getDay() === 5

  // Full-screen countdown and message displays take priority
  return (
    <div className={`h-screen overflow-hidden bg-gradient-to-br from-[#0B1220] via-[#0E1D34] to-[#0F2A47] text-white grid grid-rows-[auto,1fr,auto] relative ${showConfigButton ? '' : 'cursor-none'}`}>
      {/* Athan Countdown Screen - 30 seconds before */}
      {showAthanCountdown && athanCountdown && athanCountdownPrayer && (
        <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#0B1220] via-[#0E1D34] to-[#0F2A47] flex items-center justify-center">
          <div className="text-center">
            <div className="mb-8">
              <PrayerIcon prayerName={athanCountdownPrayer.name} className="w-32 h-32 mx-auto mb-6 opacity-80" />
              <h2 className="text-6xl lg:text-8xl font-bold mb-4">{athanCountdownPrayer.name}</h2>
              <h3 className="text-4xl lg:text-6xl font-semibold text-white/80 mb-12">Athan</h3>
            </div>
            <div className="font-mono text-9xl lg:text-[12rem] font-bold tracking-wider">
              {String(athanCountdown.seconds).padStart(2, '0')}
            </div>
          </div>
        </div>
      )}

      {/* Athan Message Screen - "It's time for X prayer" for 1 minute */}
      {showAthanMessage && athanMessagePrayer && (
        <div 
          className="fixed inset-0 z-50 bg-gradient-to-br from-[#0B1220] via-[#0E1D34] to-[#0F2A47] flex items-center justify-center cursor-pointer"
          onClick={handleDismissAthanMessage}
          onMouseDown={handleDismissAthanMessage}
        >
          <div className="text-center px-8" onClick={(e)=>e.stopPropagation()} onMouseDown={(e)=>e.stopPropagation()}>
            <PrayerIcon prayerName={athanMessagePrayer.name} className="w-40 h-40 mx-auto mb-8 opacity-90" />
            <h2 className="text-7xl lg:text-9xl font-bold mb-6">It's time for</h2>
            <h3 className="text-8xl lg:text-[10rem] font-bold">{athanMessagePrayer.name}</h3>
            <p className="mt-8 text-white/50 text-sm">Click anywhere or press ESC to return</p>
          </div>
        </div>
      )}

      {/* Iqama Countdown Screen - 30 seconds before */}
      {showIqamaCountdown && iqamaPrayerInfo && iqamaPrayer && (() => {
        // Recalculate seconds in real-time for accurate countdown
        const now = currentTime
        const currentHour = now.getHours()
        const currentMinute = now.getMinutes()
        const currentSecond = now.getSeconds()
        const currentTotalMinutes = currentHour * 60 + currentMinute
        const currentTotalSeconds = currentTotalMinutes * 60 + currentSecond
        
        const iqamaTime = calculateIqamaTime(iqamaPrayer.athanTime, iqamaPrayer.offsetMinutes || 10)
        const [iqamaHours, iqamaMinutes] = iqamaTime.split(':').map(Number)
        const iqamaTotalMinutes = iqamaHours * 60 + iqamaMinutes
        const iqamaTotalSeconds = iqamaTotalMinutes * 60
        const secondsUntilIqama = iqamaTotalSeconds - currentTotalSeconds
        
        return (
          <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#0B1220] via-[#0E1D34] to-[#0F2A47] flex items-center justify-center">
            <div className="text-center">
              <div className="mb-8">
                <PrayerIcon prayerName={iqamaPrayer.name} className="w-32 h-32 mx-auto mb-6 opacity-80" />
                <h2 className="text-6xl lg:text-8xl font-bold mb-4">{iqamaPrayer.name}</h2>
                <h3 className="text-4xl lg:text-6xl font-semibold text-white/80 mb-12">Iqama</h3>
              </div>
              <div className="font-mono text-9xl lg:text-[12rem] font-bold tracking-wider">
                {String(Math.max(0, Math.floor(secondsUntilIqama))).padStart(2, '0')}
              </div>
            </div>
          </div>
        )
      })()}

      {/* Iqama Silence Screen - "Silence - X prayer is in session" for 10 minutes */}
      {showIqamaSilence && iqamaSilencePrayer && (
        <div 
          className="fixed inset-0 z-50 bg-gradient-to-br from-[#0B1220] via-[#0E1D34] to-[#0F2A47] flex items-center justify-center cursor-pointer"
          onClick={handleDismissSilence}
          onMouseDown={handleDismissSilence}
          style={{ touchAction: 'manipulation' }}
        >
          <div 
            className="text-center px-8"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <PrayerIcon prayerName={iqamaSilencePrayer.name} className="w-40 h-40 mx-auto mb-8 opacity-60" />
            <h2 className="text-6xl lg:text-8xl font-bold mb-6">Silence</h2>
            <h3 className="text-7xl lg:text-9xl font-bold mb-4">{iqamaSilencePrayer.name}</h3>
            <p className="text-4xl lg:text-6xl text-white/70 mb-8">is in session</p>
            <p className="text-lg text-white/40">Click anywhere or press ESC to return to main display</p>
          </div>
        </div>
      )}

      {/* Regular Display - Only show when no special screens are active */}
      {!showAthanCountdown && !showAthanMessage && !showIqamaCountdown && !showIqamaSilence && (
        <>
      {/* Floating Config Button - Appears on mouse movement, disappears after 3 seconds */}
      <button
        onClick={() => navigate('/admin')}
        className={`fixed top-4 right-4 z-50 bg-white/10 backdrop-blur-md border border-white/20 text-white p-3 rounded-full shadow-xl hover:bg-white/20 hover:border-white/30 transition-opacity duration-300 ${
          showConfigButton ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-label="Admin Configuration"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>

      {/* Header Section */}
      <header className="py-6 px-6">
        <div className="max-w-[1920px] mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-bold leading-tight drop-shadow-sm tracking-tight text-[clamp(2rem,5vw,4.2rem)] lg:text-[clamp(2.3rem,4vw,4.8rem)] [text-wrap:balance]">{masjidData.name}</h1>
            <p className="text-[clamp(1rem,2vw,1.25rem)] lg:text-[clamp(1rem,1.4vw,1.375rem)] text-white/70 mt-2">{masjidData.location}</p>
          </div>
          {/* Current Time Display */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl px-5 lg:px-6 py-3 border border-white/20 shadow-lg">
            <div className="text-[clamp(1.5rem,3.5vw,2.5rem)] lg:text-[clamp(1.75rem,2.4vw,3rem)] font-bold leading-tight mb-1 font-mono tabular-nums tracking-wide min-w-[180px] lg:min-w-[220px] text-center whitespace-nowrap">
              {formattedTime}
            </div>
            <div className="text-[clamp(0.9rem,1.6vw,1.125rem)] lg:text-[clamp(1rem,1.2vw,1.125rem)] text-white/70">
              {formattedDate}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1920px] mx-auto px-6 py-6 w-full overflow-hidden space-y-6">
        
        {/* Current Prayer Status or Next Prayer - Large Prominent Display */}
        {currentPrayer ? (
          <div className="bg-white/15 backdrop-blur-md rounded-2xl p-6 lg:p-8 shadow-2xl border-2 border-white/40 ring-2 ring-white/30">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="flex-1">
                <div className="text-white/90 text-[clamp(1rem,2.2vw,1.25rem)] lg:text-[clamp(1.1rem,1.6vw,1.4rem)] font-semibold mb-3 tracking-wide uppercase">Athan Called</div>
                <div className="text-[clamp(2.2rem,5vw,3.5rem)] lg:text-[clamp(2.6rem,3.6vw,4rem)] font-bold mb-5 lg:mb-4">{currentPrayer.prayer.name || 'Prayer'}</div>
                <div className="flex flex-col sm:flex-row gap-8 lg:gap-10 mt-6">
                  <div>
                    <div className="text-white/70 text-[clamp(1rem,2vw,1.25rem)] lg:text-[clamp(1rem,1.4vw,1.25rem)]">Iqama Time</div>
                    <div className="text-[clamp(1.6rem,3.2vw,2rem)] lg:text-[clamp(1.8rem,2.4vw,2.25rem)] font-bold">
                      {formatTimeByFormat(currentPrayer.iqamaTime, displaySettings.timeFormat)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-4 lg:gap-5 min-w-[240px]">
                <div className="w-24 h-24 lg:w-28 lg:h-28 opacity-60">
                  <PrayerIcon prayerName={currentPrayer.prayer.name} className="w-full h-full" />
                </div>
                {iqamaCountdownInProgress && (
                  <div className="text-right bg-white/10 backdrop-blur-sm rounded-xl px-3 py-2.5 border border-white/20">
                    <div className="text-white/70 text-[0.7rem] uppercase tracking-wider mb-1">Iqama in</div>
                    <div className="font-mono tracking-wider text-[clamp(1.4rem,3vw,1.9rem)] lg:text-[clamp(1.6rem,2.2vw,2.25rem)] font-bold text-white">
                      {iqamaCountdownInProgress.hours > 0 
                        ? `${String(iqamaCountdownInProgress.hours).padStart(2, '0')}:${String(iqamaCountdownInProgress.minutes).padStart(2, '0')}:${String(iqamaCountdownInProgress.seconds).padStart(2, '0')}`
                        : `${String(iqamaCountdownInProgress.minutes).padStart(2, '0')}:${String(iqamaCountdownInProgress.seconds).padStart(2, '0')}`
                      }
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : nextPrayer && nextPrayer.athanTime ? (
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 lg:p-8 shadow-2xl border border-white/20 ring-1 ring-white/10">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="flex-1">
                <div className="text-white/80 text-[clamp(1rem,2.2vw,1.25rem)] lg:text-[clamp(1.1rem,1.6vw,1.4rem)] font-semibold mb-3 tracking-wide uppercase">Next Prayer</div>
                <div className="text-[clamp(2.2rem,5vw,3.5rem)] lg:text-[clamp(2.6rem,3.6vw,4rem)] font-bold mb-5 lg:mb-4">{nextPrayer.name || 'Prayer'}</div>
                
                <div className="flex flex-col sm:flex-row gap-8 lg:gap-10 mt-6">
                  <div>
                    <div className="text-white/70 text-[clamp(1rem,2vw,1.25rem)] lg:text-[clamp(1rem,1.4vw,1.25rem)]">Athan</div>
                    <div className="text-[clamp(1.6rem,3.2vw,2rem)] lg:text-[clamp(1.8rem,2.4vw,2.25rem)] font-bold">
                      {formatTimeByFormat(nextPrayer.athanTime, displaySettings.timeFormat)}
                    </div>
                  </div>
                  <div>
                    <div className="text-white/70 text-[clamp(1rem,2vw,1.25rem)] lg:text-[clamp(1rem,1.4vw,1.25rem)]">Iqama</div>
                    <div className="text-[clamp(1.6rem,3.2vw,2rem)] lg:text-[clamp(1.8rem,2.4vw,2.25rem)] font-bold">
                      {formatTimeByFormat(
                        calculateIqamaTime(nextPrayer.athanTime || '12:00', nextPrayer.offsetMinutes || 10),
                        displaySettings.timeFormat
                      )}
                    </div>
                    {iqamaCountdown && (
                      <div className="text-white/50 text-[clamp(0.8rem,1.6vw,0.95rem)] mt-1">
                        ({iqamaCountdown.hours > 0 ? `${iqamaCountdown.hours}h ` : ''}{iqamaCountdown.minutes}m later)
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-4 lg:gap-5 min-w-[240px]">
                <div className="w-24 h-24 lg:w-28 lg:h-28 opacity-60">
                  <PrayerIcon prayerName={nextPrayer.name} className="w-full h-full" />
                </div>
                {athanCountdown && (
                  <div className="text-right bg-white/10 backdrop-blur-sm rounded-xl px-3 py-2.5 border border-white/20">
                    <div className="text-white/70 text-[0.7rem] uppercase tracking-wider mb-1">Athan in</div>
                    <div className="font-mono tracking-wider text-[clamp(1.4rem,3vw,1.9rem)] lg:text-[clamp(1.6rem,2.2vw,2.25rem)] font-bold text-white">
                      {athanCountdown.hours > 0 
                        ? `${String(athanCountdown.hours).padStart(2, '0')}:${String(athanCountdown.minutes).padStart(2, '0')}:${String(athanCountdown.seconds).padStart(2, '0')}`
                        : `${String(athanCountdown.minutes).padStart(2, '0')}:${String(athanCountdown.seconds).padStart(2, '0')}`
                      }
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* All Prayer Times - Horizontal Row (Exclude Jumuah on Friday) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
          {currentPrayerTimes.length > 0 
            ? currentPrayerTimes.filter(p => p && p.athanTime && !p.name.startsWith('Jumuah')).map((prayer) => {
                // Prioritize currentPrayer, otherwise highlight nextPrayer
                const isHighlighted = currentPrayer 
                  ? currentPrayer.prayer.name === prayer.name
                  : nextPrayer?.name === prayer.name
                return (
                  <PrayerCard
                    key={prayer.name}
                    prayer={prayer}
                    isNext={isHighlighted}
                    timeFormat={displaySettings.timeFormat}
                  />
                )
              })
            : prayerTimes.filter(p => p && (p.athanTime || p.schedules)).map((prayer) => {
                // Handle old format or new format
                const displayPrayer = prayer.schedules ? {
                  name: prayer.name,
                  icon: prayer.icon,
                  athanTime: prayer.schedules[0]?.athanTime || '12:00',
                  offsetMinutes: prayer.schedules[0]?.offsetMinutes || 10
                } : prayer
                // Prioritize currentPrayer, otherwise highlight nextPrayer
                const isHighlighted = currentPrayer 
                  ? currentPrayer.prayer.name === prayer.name
                  : nextPrayer?.name === prayer.name
                return (
                  <PrayerCard
                    key={prayer.name}
                    prayer={displayPrayer}
                    isNext={isHighlighted}
                    timeFormat={displaySettings.timeFormat}
                  />
                )
              })
          }
        </div>

        {/* Jumuah Prayers - Below Regular Prayers (Friday Only) */}
        {isFriday && jumuahTimes && jumuahTimes.length > 0 && (
          <div className="mt-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5 justify-items-center">
              {jumuahTimes.slice(0, 3).map((jumuah, index) => {
                const jumuahPrayer = {
                  name: getJumuahName(index, jumuahTimes.length),
                  icon: 'sun',
                  athanTime: jumuah.athanTime || '12:00',
                  offsetMinutes: jumuah.offsetMinutes || 10,
                }
                // Prioritize currentPrayer, otherwise highlight nextPrayer
                const isHighlighted = currentPrayer 
                  ? currentPrayer.prayer.name === jumuahPrayer.name
                  : nextPrayer?.name === jumuahPrayer.name
                return (
                  <PrayerCard
                    key={index}
                    prayer={jumuahPrayer}
                    isNext={isHighlighted}
                    timeFormat={displaySettings.timeFormat}
                  />
                )
              })}
            </div>
          </div>
        )}

        {/* Next Friday Jumuah Preview (Shown on non-Friday days) */}
        {!isFriday && jumuahTimes && jumuahTimes.length > 0 && (
          <div className="mt-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5 justify-items-center">
              {jumuahTimes.slice(0, 3).map((jumuah, index) => {
                const jumuahPrayer = {
                  name: getJumuahName(index, jumuahTimes.length),
                  icon: 'sun',
                  athanTime: jumuah.athanTime || '12:00',
                  offsetMinutes: jumuah.offsetMinutes || 10,
                }
                // Prioritize currentPrayer, otherwise highlight nextPrayer
                const isHighlighted = currentPrayer 
                  ? currentPrayer.prayer.name === jumuahPrayer.name
                  : nextPrayer?.name === jumuahPrayer.name
                return (
                  <PrayerCard
                    key={index}
                    prayer={jumuahPrayer}
                    isNext={isHighlighted}
                    timeFormat={displaySettings.timeFormat}
                  />
                )
              })}
            </div>
          </div>
        )}
      </main>

      {/* Footer Section - Always visible within grid */}
      <footer className="z-10">
        <AnnouncementsTicker announcements={announcements} />
        <DonationBanner donationInfo={donationInfo} />
      </footer>

          {/* Subtle Branding Watermark - Bottom Right */}
          <a
            href="https://masjidtools.com"
            target="_blank"
            rel="noopener noreferrer"
            className="fixed bottom-4 right-4 z-30 text-white/20 hover:text-white/40 text-xs font-light tracking-wide transition-all duration-300 group"
            aria-label="Made by MasjidTools.com"
          >
            <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">made by </span>
            <span className="font-medium">masjidtools.com</span>
          </a>
        </>
      )}
    </div>
  )
}