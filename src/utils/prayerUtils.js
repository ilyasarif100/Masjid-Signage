/**
 * Utility functions for prayer time calculations
 * 
 * TODO: Integrate with backend API for timezone-aware calculations
 * and dynamic prayer time calculations based on location and date
 */

/**
 * Calculate Iqama time by adding offset minutes to Athan time
 * @param {string} athanTime - Time in HH:MM format (24-hour)
 * @param {number} offsetMinutes - Minutes to add to athan time
 * @returns {string} Iqama time in HH:MM format
 */
export function calculateIqamaTime(athanTime, offsetMinutes) {
  // Defensive checks
  if (!athanTime || typeof athanTime !== 'string') {
    console.warn('Invalid athanTime provided to calculateIqamaTime:', athanTime)
    return '00:00'
  }
  
  const offset = offsetMinutes || 0
  const timeParts = athanTime.split(':')
  
  if (timeParts.length !== 2) {
    console.warn('Invalid time format:', athanTime)
    return '00:00'
  }
  
  const hours = parseInt(timeParts[0], 10)
  const minutes = parseInt(timeParts[1], 10)
  
  if (isNaN(hours) || isNaN(minutes)) {
    console.warn('Invalid time values:', athanTime)
    return '00:00'
  }
  
  const totalMinutes = hours * 60 + minutes + offset
  
  // Handle day overflow (if past midnight, wrap to next day)
  const finalMinutes = totalMinutes % (24 * 60)
  const finalHours = Math.floor(finalMinutes / 60)
  const finalMins = finalMinutes % 60
  
  return `${String(finalHours).padStart(2, '0')}:${String(finalMins).padStart(2, '0')}`
}

/**
 * Get the next upcoming prayer based on current time
 * @param {Array} prayers - Array of prayer objects with athanTime
 * @param {Date} currentTime - Current date/time object
 * @returns {Object|null} Next prayer object or null if none found
 */
export function getNextPrayer(prayers, currentTime) {
  if (!prayers || prayers.length === 0 || !currentTime) {
    return null
  }
  
  const currentHours = currentTime.getHours()
  const currentMinutes = currentTime.getMinutes()
  const currentTotalMinutes = currentHours * 60 + currentMinutes
  
  // Find the next prayer today
  for (const prayer of prayers) {
    if (!prayer || !prayer.athanTime) {
      continue // Skip invalid prayers
    }
    
    const timeParts = prayer.athanTime.split(':')
    if (timeParts.length !== 2) {
      continue // Skip invalid time format
    }
    
    const hours = parseInt(timeParts[0], 10)
    const minutes = parseInt(timeParts[1], 10)
    
    if (isNaN(hours) || isNaN(minutes)) {
      continue // Skip invalid time values
    }
    
    const prayerTotalMinutes = hours * 60 + minutes
    
    if (prayerTotalMinutes > currentTotalMinutes) {
      return prayer
    }
  }
  
  // If no prayer found today, return first valid prayer (tomorrow)
  return prayers.find(p => p && p.athanTime) || null
}

/**
 * Format time for display (converts 24-hour to 12-hour with AM/PM)
 * @param {string} time24 - Time in HH:MM format (24-hour)
 * @returns {string} Formatted time with AM/PM
 */
export function formatTime(time24) {
  const [hours, minutes] = time24.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const hours12 = hours % 12 || 12
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`
}

/**
 * Format time based on format preference (12hr or 24hr)
 * @param {string} time24 - Time in HH:MM format (24-hour)
 * @param {string} format - '12' or '24'
 * @returns {string} Formatted time
 */
export function formatTimeByFormat(time24, format = '24') {
  if (!time24) return '00:00'
  if (format === '12') {
    return formatTime(time24)
  }
  // 24-hour display without leading zero on hours (e.g., 1:05 instead of 01:05)
  const parts = time24.split(':')
  if (parts.length !== 2) return time24
  const hours = String(parseInt(parts[0], 10))
  const minutes = String(parseInt(parts[1], 10)).padStart(2, '0')
  return `${hours}:${minutes}`
}

/**
 * Parse 12-hour time string (e.g., "3:45 PM") to 24-hour format (e.g., "15:45")
 * @param {string} time12 - Time in 12-hour format with AM/PM
 * @returns {string} Time in HH:MM format (24-hour)
 */
export function parse12HourTo24Hour(time12) {
  if (!time12) return '12:00'
  
  // Handle formats like "3:45 PM", "03:45 PM", "3:45PM", etc.
  const trimmed = time12.trim().toUpperCase()
  const ampmMatch = trimmed.match(/(AM|PM)/)
  if (!ampmMatch) return time12 // If no AM/PM, assume it's already 24-hour
  
  const isPM = ampmMatch[0] === 'PM'
  const timePart = trimmed.replace(/\s*(AM|PM)/, '')
  const [hoursStr, minutesStr] = timePart.split(':')
  
  let hours = parseInt(hoursStr) || 0
  const minutes = parseInt(minutesStr) || 0
  
  if (isPM && hours !== 12) {
    hours += 12
  } else if (!isPM && hours === 12) {
    hours = 0
  }
  
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/**
 * Parse 24-hour time to 12-hour components
 * @param {string} time24 - Time in HH:MM format (24-hour)
 * @returns {Object} { hours: 1-12, minutes: 0-59, period: 'AM'|'PM' }
 */
export function parse24HourTo12Hour(time24) {
  if (!time24) return { hours: 12, minutes: 0, period: 'PM' }
  
  const [hours, minutes] = time24.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const hours12 = hours % 12 || 12
  
  return {
    hours: hours12,
    minutes: minutes || 0,
    period
  }
}

/**
 * Convert MM/DD format to HTML5 month-day input format (YYYY-MM-DD, but we use current year)
 * @param {string} mmdd - Date in MM/DD format
 * @returns {string} Date in YYYY-MM-DD format for input type="month"
 */
export function mmddToMonthInput(mmdd) {
  if (!mmdd || !mmdd.includes('/')) return ''
  const [month, day] = mmdd.split('/')
  const year = new Date().getFullYear()
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

/**
 * Convert HTML5 date input (YYYY-MM-DD) to MM/DD format
 * @param {string} dateInput - Date in YYYY-MM-DD format
 * @returns {string} Date in MM/DD format
 */
export function dateInputToMmdd(dateInput) {
  if (!dateInput || !dateInput.includes('-')) return ''
  const parts = dateInput.split('-')
  if (parts.length >= 2) {
    const month = parts[1]
    const day = parts[2] || '01'
    return `${month}/${day}`
  }
  return ''
}

/**
 * Validate and format MM/DD input from user
 * @param {string} input - User input
 * @returns {string} Formatted MM/DD or empty string if invalid
 */
export function formatMmddInput(input) {
  // Remove non-numeric and slash characters
  const cleaned = input.replace(/[^\d/]/g, '')
  
  // Allow empty input
  if (cleaned === '') return ''
  
  // Split by slash
  const parts = cleaned.split('/')
  
  if (parts.length === 1) {
    // Just numbers, format as MM/DD
    const num = parts[0].slice(0, 4)
    if (num.length <= 2) {
      return num.padStart(2, '0')
    } else if (num.length === 3) {
      return `${num.slice(0, 2)}/${num.slice(2, 3)}`
    } else {
      return `${num.slice(0, 2)}/${num.slice(2, 4)}`
    }
  } else if (parts.length === 2) {
    let month = parts[0].slice(0, 2).padStart(2, '0')
    let day = parts[1].slice(0, 2).padStart(2, '0')
    
    // Validate month (01-12)
    const monthNum = parseInt(month, 10)
    if (monthNum < 1 || monthNum > 12) {
      month = '01'
    }
    
    // Validate day (01-31)
    const dayNum = parseInt(day, 10)
    if (dayNum < 1 || dayNum > 31) {
      day = '01'
    }
    
    return `${month}/${day}`
  }
  
  return cleaned.slice(0, 5)
}

/**
 * Get day of year for a given date (1-365/366)
 * @param {Date} date - Date object
 * @param {number} month - Month (1-12)
 * @param {number} day - Day of month
 * @returns {number} Day of year (1-365/366)
 */
function getDayOfYear(date, month, day) {
  const targetDate = new Date(date.getFullYear(), month - 1, day)
  const startOfYear = new Date(date.getFullYear(), 0, 1)
  return Math.floor((targetDate - startOfYear) / (1000 * 60 * 60 * 24)) + 1
}

/**
 * Check if a date falls within a date range (handles year wrapping)
 * @param {Date} currentDate - Current date
 * @param {string} startDate - Start date in MM/DD format
 * @param {string} endDate - End date in MM/DD format
 * @returns {boolean}
 */
function isDateInRange(currentDate, startDate, endDate) {
  try {
    // Validate inputs
    if (!startDate || !endDate || !currentDate) {
      return false
    }
    
    const dateParts = startDate.split('/')
    if (dateParts.length !== 2) return false
    const [startMonth, startDay] = dateParts.map(Number)
    
    const endParts = endDate.split('/')
    if (endParts.length !== 2) return false
    const [endMonth, endDay] = endParts.map(Number)
    
    // Validate month and day ranges
    if (isNaN(startMonth) || isNaN(startDay) || isNaN(endMonth) || isNaN(endDay)) {
      return false
    }
    
    const currentMonth = currentDate.getMonth() + 1 // JS months are 0-indexed
    const currentDay = currentDate.getDate()
    
    const currentDayOfYear = getDayOfYear(currentDate, currentMonth, currentDay)
    const startDayOfYear = getDayOfYear(currentDate, startMonth, startDay)
    const endDayOfYear = getDayOfYear(currentDate, endMonth, endDay)
    
    if (startDayOfYear <= endDayOfYear) {
      // Normal range (doesn't wrap year)
      return currentDayOfYear >= startDayOfYear && currentDayOfYear <= endDayOfYear
    } else {
      // Range wraps around year (e.g., Dec 1 - Feb 28)
      return currentDayOfYear >= startDayOfYear || currentDayOfYear <= endDayOfYear
    }
  } catch (e) {
    console.error('Error in isDateInRange:', e, { startDate, endDate, currentDate })
    return false
  }
}

/**
 * Get current prayer times based on today's date
 * @param {Array} prayers - Array of prayer objects with schedules
 * @param {Date} currentDate - Current date
 * @param {Array} jumuahTimes - Array of Jumuah prayer times (Friday only)
 * @returns {Array} Array of prayer objects with current athanTime and offsetMinutes
 */
export function getCurrentPrayerTimes(prayers, currentDate, jumuahTimes = []) {
  const isFriday = currentDate.getDay() === 5 // 0 = Sunday, 5 = Friday
  const isFeb29 = currentDate.getMonth() === 1 && currentDate.getDate() === 29
  const prevDay = new Date(currentDate)
  prevDay.setDate(currentDate.getDate() - 1)
  const result = []
  
  prayers.forEach(prayer => {
    // On Friday, skip Dhuhr (will be replaced by Jumuah)
    if (isFriday && prayer.name === "Dhuhr") {
      return
    }
    
    // If prayer has old format (no schedules), use it directly (backward compatibility)
    if (!prayer.schedules || prayer.schedules.length === 0) {
      result.push({
        name: prayer.name,
        icon: prayer.icon || "default",
        athanTime: prayer.athanTime || "12:00",
        offsetMinutes: prayer.offsetMinutes || 10,
      })
      return
    }
    
    // Find the schedule that applies today
    let activeSchedule = prayer.schedules.find(schedule => 
      isDateInRange(currentDate, schedule.startDate, schedule.endDate)
    )

    // Runtime safeguard for leap day: if 02/29 has no matching schedule,
    // inherit 02/28's schedule (common behavior in athan apps)
    if (!activeSchedule && isFeb29) {
      activeSchedule = prayer.schedules.find(schedule => 
        isDateInRange(prevDay, schedule.startDate, schedule.endDate)
      )
    }
    
    if (!activeSchedule) {
      // Fallback to first schedule if none found (shouldn't happen in practice)
      const fallback = prayer.schedules[0] || {}
      result.push({
        name: prayer.name,
        icon: prayer.icon || "default",
        athanTime: fallback.athanTime || "12:00",
        offsetMinutes: fallback.offsetMinutes || 10,
      })
      return
    }
    
    result.push({
      name: prayer.name,
      icon: prayer.icon || "default",
      athanTime: activeSchedule.athanTime,
      offsetMinutes: activeSchedule.offsetMinutes,
    })
  })
  
  // Note: Jumuah prayers are handled separately in the Display component
  // They are NOT included in the main prayer list - displayed separately below
  
  return result
}
