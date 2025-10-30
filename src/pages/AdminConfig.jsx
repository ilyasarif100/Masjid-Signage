import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { masjidData as defaultMasjidData, prayerTimes as defaultPrayerTimes, jumuahTimes as defaultJumuahTimes, announcements as defaultAnnouncements, donationInfo as defaultDonationInfo, carouselImages as defaultCarouselImages, displaySettings as defaultDisplaySettings } from '../data/prayerData'
import { mmddToMonthInput, dateInputToMmdd, formatMmddInput, formatTimeByFormat, calculateIqamaTime, parse24HourTo12Hour, parse12HourTo24Hour } from '../utils/prayerUtils'
import PrayerIcon from '../components/PrayerIcon'

export default function AdminConfig() {
  const navigate = useNavigate()
  const [masjidData, setMasjidData] = useState(defaultMasjidData)
  const [prayerTimes, setPrayerTimes] = useState(defaultPrayerTimes)
  const [jumuahTimes, setJumuahTimes] = useState(defaultJumuahTimes)
  const [announcements, setAnnouncements] = useState(defaultAnnouncements)
  const [donationInfo, setDonationInfo] = useState(defaultDonationInfo)
  const [carouselImages, setCarouselImages] = useState(defaultCarouselImages)
  const [displaySettings, setDisplaySettings] = useState(defaultDisplaySettings)
  const [saved, setSaved] = useState(false)
  const [validationErrors, setValidationErrors] = useState({})
  const [modal, setModal] = useState({ open: false, title: '', message: '' })
  const [leapBanner, setLeapBanner] = useState(false)

  const openModal = (message, title = 'Validation Error') => setModal({ open: true, title, message })
  const closeModal = () => setModal({ open: false, title: '', message: '' })

  // Lock page scroll when modal is open
  useEffect(() => {
    if (modal.open) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => { document.body.style.overflow = prev }
    }
  }, [modal.open])

  // --- Validation Helpers ---
  // Leap-aware mapping: treat Feb 29 as day 60; total days = 366
  const mmddToDayOfYear = (mmdd) => {
    if (!mmdd) return null
    const [m, d] = mmdd.split('/').map(Number)
    const monthDays = [0,31,29,31,30,31,30,31,31,30,31,30,31] // Feb=29
    if (m < 1 || m > 12) return null
    if (d < 1 || d > monthDays[m]) return null
    let day = d
    for (let i = 1; i < m; i++) day += monthDays[i]
    return day // 1..366
  }

  const rangesOverlap = (aStart, aEnd, bStart, bEnd) => {
    const as = mmddToDayOfYear(aStart)
    const ae = mmddToDayOfYear(aEnd)
    const bs = mmddToDayOfYear(bStart)
    const be = mmddToDayOfYear(bEnd)
    if (as == null || ae == null || bs == null || be == null) return false
    // Normalize wrap-around by expanding into at most two linear segments each
    const expand = (s, e) => (s <= e ? [[s, e]] : [[s, 365], [1, e]])
    const A = expand(as, ae)
    const B = expand(bs, be)
    for (const [x1, y1] of A) {
      for (const [x2, y2] of B) {
        if (Math.max(x1, x2) <= Math.min(y1, y2)) return true
      }
    }
    return false
  }

  // Ensure a set of ranges covers the full year (1..366) with no gaps
  const getCoverageGaps = (ranges) => {
    // Normalize into non-wrapping ranges in [1,366]
    const expand = (s, e) => (s <= e ? [[s, e]] : [[s, 366], [1, e]])
    const segments = []
    for (const r of ranges) {
      const s = mmddToDayOfYear(r.startDate)
      const e = mmddToDayOfYear(r.endDate)
      if (s == null || e == null) continue
      segments.push(...expand(s, e))
    }
    if (segments.length === 0) return [[1,366]]
    // Merge
    segments.sort((a,b)=> a[0]-b[0] || a[1]-b[1])
    const merged = []
    for (const seg of segments) {
      if (merged.length === 0 || seg[0] > merged[merged.length-1][1] + 1) {
        merged.push([...seg])
      } else {
        merged[merged.length-1][1] = Math.max(merged[merged.length-1][1], seg[1])
      }
    }
    // Identify gaps between merged coverage across 1..366
    const gaps = []
    // Gap before first
    if (merged[0][0] > 1) gaps.push([1, merged[0][0]-1])
    for (let i=0;i<merged.length-1;i++) {
      const end = merged[i][1]
      const nextStart = merged[i+1][0]
      if (nextStart > end + 1) gaps.push([end+1, nextStart-1])
    }
    // Gap after last
    if (merged[merged.length-1][1] < 366) gaps.push([merged[merged.length-1][1]+1, 366])
    return gaps
  }

  const dayOfYearToMMDD = (day) => {
    const monthDays = [0,31,29,31,30,31,30,31,31,30,31,30,31]
    let m = 1
    while (m <= 12 && day > monthDays[m]) { day -= monthDays[m]; m++ }
    const mm = String(m).padStart(2,'0')
    const dd = String(day).padStart(2,'0')
    return `${mm}/${dd}`
  }

  const setFieldError = (key, msg) => setValidationErrors(prev => ({ ...prev, [key]: msg }))
  const clearFieldError = (key) => setValidationErrors(prev => { const c = { ...prev }; delete c[key]; return c })

  useEffect(() => {
    const savedConfig = localStorage.getItem('masjidConfig')
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig)
        if (config.masjidData) setMasjidData(config.masjidData)
        if (config.prayerTimes) {
          // Convert old format (no schedules) to new format
          const convertedPrayers = config.prayerTimes.map(prayer => {
            if (!prayer.schedules || prayer.schedules.length === 0) {
              // Old format - convert to new format with full year schedule
              return {
                name: prayer.name,
                icon: prayer.icon || "default",
                schedules: [{
                  startDate: "01/01",
                  endDate: "12/31",
                  athanTime: prayer.athanTime || "12:00",
                  offsetMinutes: prayer.offsetMinutes || 10,
                }]
              }
            }
            return prayer
          })
          setPrayerTimes(convertedPrayers)
        }
        if (config.jumuahTimes) {
          setJumuahTimes(config.jumuahTimes)
        }
        if (config.announcements) setAnnouncements(config.announcements)
        if (config.donationInfo) setDonationInfo(config.donationInfo)
        if (config.carouselImages) setCarouselImages(config.carouselImages)
        if (config.displaySettings) setDisplaySettings(config.displaySettings)
      } catch (e) {
        console.error('Error loading config:', e)
      }
    } else {
      // Convert default data to new format if needed
      const convertedPrayers = defaultPrayerTimes.map(prayer => {
        if (!prayer.schedules || prayer.schedules.length === 0) {
          return {
            name: prayer.name,
            icon: prayer.icon || "🕌",
            schedules: [{
              startDate: "01/01",
              endDate: "12/31",
              athanTime: prayer.athanTime || "12:00",
              offsetMinutes: prayer.offsetMinutes || 10,
            }]
          }
        }
        return prayer
      })
      setPrayerTimes(convertedPrayers)
    }
  }, [])

  // Detect uncovered Feb 29 in leap years and show non-blocking banner
  useEffect(() => {
    const y = new Date().getFullYear()
    const isLeap = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0)
    if (!isLeap) { setLeapBanner(false); return }
    // If any prayer lacks 02/29 coverage, show banner
    const day60 = 60
    const hasDayInRange = (ranges, day) => {
      const toDOY = mmddToDayOfYear
      const wrap = (s,e) => (s<=e ? [[s,e]] : [[s,366],[1,e]])
      for (const r of (ranges||[])) {
        const s = toDOY(r.startDate); const e = toDOY(r.endDate)
        if (s == null || e == null) continue
        for (const [a,b] of wrap(s,e)) {
          if (day >= a && day <= b) return true
        }
      }
      return false
    }
    const anyMissing = prayerTimes.some(p => !hasDayInRange(p.schedules, day60))
    setLeapBanner(anyMissing)
  }, [prayerTimes])

  const fixFeb29Coverage = () => {
    const day60 = 60
    const toDOY = mmddToDayOfYear
    const doyToMMDD = dayOfYearToMMDD
    const updated = prayerTimes.map(prayer => {
      const schedules = [...(prayer.schedules || [])]
      const coversFeb29 = schedules.some(r => {
        const s = toDOY(r.startDate); const e = toDOY(r.endDate)
        if (s == null || e == null) return false
        if (s <= e) return day60 >= s && day60 <= e
        return (day60 >= s && day60 <= 366) || (day60 >= 1 && day60 <= e)
      })
      if (coversFeb29) return { ...prayer, schedules }
      // Find schedule covering Feb 28 (day 59)
      const day59 = 59
      const idx = schedules.findIndex(r => {
        const s = toDOY(r.startDate); const e = toDOY(r.endDate)
        if (s == null || e == null) return false
        if (s <= e) return day59 >= s && day59 <= e
        return (day59 >= s && day59 <= 366) || (day59 >= 1 && day59 <= e)
      })
      if (idx >= 0) {
        const r = { ...schedules[idx] }
        // If range ends before 02/29 in non-wrapping space, extend end to 02/29
        const e = toDOY(r.endDate)
        if (e != null) {
          // Simple: set endDate to 02/29
          r.endDate = '02/29'
          schedules[idx] = r
          return { ...prayer, schedules }
        }
      }
      // Otherwise, create a micro-range for 02/29 by cloning nearest prior
      const cloneSrc = idx >= 0 ? schedules[idx] : schedules[0]
      schedules.push({
        startDate: '02/29',
        endDate: '02/29',
        athanTime: cloneSrc?.athanTime || '12:00',
        offsetMinutes: cloneSrc?.offsetMinutes || 10,
      })
      return { ...prayer, schedules }
    })
    setPrayerTimes(updated)
    setLeapBanner(false)
    openModal('02/29 coverage added based on 02/28. Please review and save.', 'Leap Day Fixed')
  }

  const handleSave = () => {
    // Final validation before save
    // 1) Per-prayer schedule overlaps
    for (let p = 0; p < prayerTimes.length; p++) {
      const schedules = prayerTimes[p].schedules || []
      for (let i = 0; i < schedules.length; i++) {
        for (let j = i + 1; j < schedules.length; j++) {
          if (rangesOverlap(schedules[i].startDate, schedules[i].endDate, schedules[j].startDate, schedules[j].endDate)) {
            openModal(`Overlapping schedules detected for ${prayerTimes[p].name}. Please fix before saving.`)
            return
          }
        }
      }
    }
    // 1b) Per-prayer full-year coverage (1..366)
    for (let p = 0; p < prayerTimes.length; p++) {
      const schedules = prayerTimes[p].schedules || []
      const gaps = getCoverageGaps(schedules)
      if (gaps.length > 0) {
        const gapList = gaps.map(([s,e])=> `${dayOfYearToMMDD(s)} – ${dayOfYearToMMDD(e)}`).join('\n')
        openModal(`"${prayerTimes[p].name}" has uncovered dates:\n${gapList}`)
        return
      }
    }
    // 2) Jumuah ordering/uniqueness (strictly increasing times)
    const toMinutes = (t) => { const [h,m] = (t||'').split(':').map(Number); return (h||0)*60 + (m||0) }
    const jtimes = jumuahTimes.map(j => toMinutes(j.athanTime || ''))
    for (let i = 1; i < jtimes.length; i++) {
      if (!(jtimes[i] > jtimes[i-1])) {
        openModal('Jumuah Athan times must be strictly increasing and not duplicate.')
        return
      }
    }
    // 3) Iqama-after-Athan is implied by non-negative offset
    // Prevent saving if any field-level errors remain
    if (Object.keys(validationErrors).length > 0) {
      openModal('Please resolve highlighted errors before saving.')
      return
    }
    const config = {
      masjidData,
      prayerTimes,
      jumuahTimes,
      announcements,
      donationInfo,
      carouselImages,
      displaySettings
    }
    localStorage.setItem('masjidConfig', JSON.stringify(config))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    setTimeout(() => window.location.reload(), 2000)
  }

  const handleReset = () => {
    if (confirm('Reset to default values? This will clear all saved configuration.')) {
      localStorage.removeItem('masjidConfig')
      setMasjidData(defaultMasjidData)
      setPrayerTimes(defaultPrayerTimes)
      setAnnouncements(defaultAnnouncements)
      setDonationInfo(defaultDonationInfo)
      setCarouselImages(defaultCarouselImages)
    }
  }

  const updatePrayerTime = (index, field, value) => {
    const updated = [...prayerTimes]
    updated[index] = { ...updated[index], [field]: value }
    setPrayerTimes(updated)
  }

  const addScheduleToPrayer = (prayerIndex) => {
    const updated = [...prayerTimes]
    if (!updated[prayerIndex].schedules) {
      updated[prayerIndex].schedules = []
    }
    updated[prayerIndex].schedules.push({
      startDate: "01/01",
      endDate: "12/31",
      athanTime: "12:00",
      offsetMinutes: 10
    })
    setPrayerTimes(updated)
  }

  const removeScheduleFromPrayer = (prayerIndex, scheduleIndex) => {
    const updated = [...prayerTimes]
    updated[prayerIndex].schedules = updated[prayerIndex].schedules.filter((_, i) => i !== scheduleIndex)
    setPrayerTimes(updated)
  }

  const updatePrayerSchedule = (prayerIndex, scheduleIndex, field, value) => {
    const updated = [...prayerTimes]
    const current = { ...updated[prayerIndex].schedules[scheduleIndex], [field]: value }
    // Live overlap prevention for date fields
    if (field === 'startDate' || field === 'endDate') {
      const { startDate, endDate } = { ...updated[prayerIndex].schedules[scheduleIndex], [field]: value }
      const schedules = updated[prayerIndex].schedules
      // Check against others
      for (let i = 0; i < schedules.length; i++) {
        if (i === scheduleIndex) continue
        const other = schedules[i]
        if (rangesOverlap(startDate, endDate, other.startDate, other.endDate)) {
          setFieldError(`prayer-${prayerIndex}-schedule-${scheduleIndex}-dates`, 'This range overlaps another schedule')
          return // do not apply overlapping change
        }
      }
      clearFieldError(`prayer-${prayerIndex}-schedule-${scheduleIndex}-dates`)
    }
    updated[prayerIndex].schedules[scheduleIndex] = current
    setPrayerTimes(updated)
  }

  const applyAllYearSchedule = (prayerIndex) => {
    if (!confirm(`Apply same schedule all year (01/01 - 12/31) for ${prayerTimes[prayerIndex].name}? This will clear all existing schedules.`)) {
      return
    }
    const updated = [...prayerTimes]
    const firstSchedule = updated[prayerIndex].schedules?.[0] || {
      athanTime: "12:00",
      offsetMinutes: 10
    }
    updated[prayerIndex].schedules = [{
      startDate: "01/01",
      endDate: "12/31",
      athanTime: firstSchedule.athanTime,
      offsetMinutes: firstSchedule.offsetMinutes,
    }]
    setPrayerTimes(updated)
  }

  const validateDateRange = (startDate, endDate) => {
    const dateRegex = /^\d{2}\/\d{2}$/
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      return { valid: false, message: "Date must be in MM/DD format" }
    }
    
    const [startMonth, startDay] = startDate.split('/').map(Number)
    const [endMonth, endDay] = endDate.split('/').map(Number)
    
    if (startMonth < 1 || startMonth > 12 || endMonth < 1 || endMonth > 12) {
      return { valid: false, message: "Month must be 01-12" }
    }
    
    const mdays = [0,31,29,31,30,31,30,31,31,30,31,30,31]
    if (startDay < 1 || startDay > mdays[startMonth] || endDay < 1 || endDay > mdays[endMonth]) {
      return { valid: false, message: "Invalid day for month (Feb allows 29)" }
    }
    
    return { valid: true }
  }

  const addAnnouncement = () => {
    setAnnouncements([...announcements, ''])
  }

  const removeAnnouncement = (index) => {
    setAnnouncements(announcements.filter((_, i) => i !== index))
  }

  const updateAnnouncement = (index, value) => {
    const updated = [...announcements]
    updated[index] = value
    setAnnouncements(updated)
  }

  const addCarouselImage = () => {
    setCarouselImages([...carouselImages, { url: '', alt: '', title: '' }])
  }

  const removeCarouselImage = (index) => {
    setCarouselImages(carouselImages.filter((_, i) => i !== index))
  }

  const updateCarouselImage = (index, field, value) => {
    const updated = [...carouselImages]
    updated[index] = { ...updated[index], [field]: value }
    setCarouselImages(updated)
  }

  const addJumuahTime = () => {
    if (jumuahTimes.length >= 3) {
      openModal('Maximum 3 Jumuah prayer times allowed', 'Limit Reached')
      return
    }
    setJumuahTimes([...jumuahTimes, { athanTime: '12:30', offsetMinutes: 10 }])
  }

  const removeJumuahTime = (index) => {
    if (jumuahTimes.length <= 1) {
      openModal('At least one Jumuah time is required', 'Action Blocked')
      return
    }
    setJumuahTimes(jumuahTimes.filter((_, i) => i !== index))
  }

  const updateJumuahTime = (index, field, value) => {
    const updated = [...jumuahTimes]
    updated[index] = { ...updated[index], [field]: value }
    // Validate strictly increasing and unique times
    const toMinutes = (t) => { const [h,m] = (t||'').split(':').map(Number); return (h||0)*60 + (m||0) }
    const minutesList = updated.map(j => toMinutes(j.athanTime || ''))
    let ok = true
    for (let i = 1; i < minutesList.length; i++) {
      if (!(minutesList[i] > minutesList[i-1])) { ok = false; break }
    }
    if (!ok) {
      setFieldError(`jumuah-order`, 'Jumuah times must be strictly increasing and not duplicate')
    } else {
      clearFieldError(`jumuah-order`)
    }
    setJumuahTimes(updated)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B1220] via-[#0E1D34] to-[#0F2A47] text-white py-8 px-4">
      <div className="max-w-6xl mx-auto bg-white/10 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 p-8">
        {modal.open && createPortal(
          (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center">
              <div className="absolute inset-0 bg-black/60" onClick={closeModal} />
              <div className="relative z-10 w-full max-w-md bg-white/10 border border-white/20 rounded-2xl backdrop-blur-xl shadow-2xl p-6 mx-4">
                <h3 className="text-2xl font-bold mb-3">{modal.title}</h3>
                <p className="text-white/90 mb-6">{modal.message}</p>
                <div className="flex justify-end gap-2">
                  <button onClick={closeModal} className="px-4 py-2 bg-primary text-white rounded-lg border border-white/20 hover:bg-primary/90">OK</button>
                </div>
              </div>
            </div>
          ),
          document.body
        )}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
          <h1 className="text-4xl lg:text-5xl font-bold text-white tracking-tight">Admin Configuration</h1>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate('/display')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg border border-white/20 backdrop-blur-sm transition-all"
            >
              Back to Display
            </button>
            <button
              onClick={handleReset}
              className="px-4 py-2 bg-red-500/80 hover:bg-red-500 text-white rounded-lg border border-red-400/50 backdrop-blur-sm transition-all"
            >
              Reset to Defaults
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg font-semibold shadow-lg transition-all"
            >
              {saved ? '✓ Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>

        <section className="mb-8">
          {leapBanner && (
            <div className="mb-4 p-4 bg-yellow-500/20 border border-yellow-400/50 rounded-xl backdrop-blur-sm flex items-center justify-between">
              <div className="text-sm text-yellow-100">
                Leap year detected: 02/29 is not fully covered. Click Fix to auto-cover 02/29 based on 02/28.
              </div>
              <button onClick={fixFeb29Coverage} className="px-4 py-2 bg-primary text-white rounded-lg border border-white/20 hover:bg-primary/90">Fix 02/29 Coverage</button>
            </div>
          )}
          <h2 className="text-3xl font-bold mb-6 text-white">Display Settings</h2>
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-6 mb-4">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-white/90">Time Format</label>
                <p className="text-xs text-white/60">Choose how times are displayed on the signage</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setDisplaySettings({ ...displaySettings, timeFormat: '12' })}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    displaySettings.timeFormat === '12'
                      ? 'bg-primary text-white shadow-lg'
                      : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/20'
                  }`}
                >
                  12 Hour (AM/PM)
                </button>
                <button
                  onClick={() => setDisplaySettings({ ...displaySettings, timeFormat: '24' })}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    displaySettings.timeFormat === '24'
                      ? 'bg-primary text-white shadow-lg'
                      : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/20'
                  }`}
                >
                  24 Hour
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-3xl font-bold mb-6 text-white">Masjid Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-white/90">Masjid Name</label>
              <input
                type="text"
                value={masjidData.name}
                onChange={(e) => setMasjidData({ ...masjidData, name: e.target.value })}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-white/90">Location</label>
              <input
                type="text"
                value={masjidData.location}
                onChange={(e) => setMasjidData({ ...masjidData, location: e.target.value })}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm"
              />
            </div>
          </div>
        </section>

        <section className="mb-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
            <h2 className="text-3xl font-bold text-white">Prayer Times (Date-Range Scheduling)</h2>
            <div className="text-sm text-white/60">
              Set different prayer times for different date ranges throughout the year
            </div>
          </div>
          <div className="space-y-6">
            {prayerTimes.map((prayer, prayerIndex) => (
              <div key={prayerIndex} className="border-2 border-white/20 rounded-xl p-6 bg-white/10 backdrop-blur-md">
                {/* Prayer Header */}
                <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/20">
                  <div className="flex items-center gap-3">
                    <PrayerIcon prayerName={prayer.name} className="w-8 h-8 text-white" />
                    <div>
                      <input
                        type="text"
                        value={prayer.name}
                        onChange={(e) => updatePrayerTime(prayerIndex, 'name', e.target.value)}
                        className="text-xl font-bold bg-white/10 border-b-2 border-white/30 focus:border-primary px-2 py-1 text-white placeholder-white/40 backdrop-blur-sm"
                        placeholder="Prayer Name"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => applyAllYearSchedule(prayerIndex)}
                    className="px-3 py-1 bg-blue-500/80 hover:bg-blue-500 text-white text-sm rounded border border-blue-400/50 backdrop-blur-sm transition-all"
                    title="Set same schedule for entire year"
                  >
                    Same All Year
                  </button>
                </div>

                {/* Schedules */}
                {prayer.schedules && prayer.schedules.length > 0 ? (
                  <div className="space-y-3">
                    {prayer.schedules.map((schedule, scheduleIndex) => {
                      const dateValidation = validateDateRange(schedule.startDate, schedule.endDate)
                      return (
                        <div
                          key={scheduleIndex}
                          className={`border rounded-xl p-4 backdrop-blur-sm ${
                            !dateValidation.valid ? 'bg-red-500/20 border-red-400/50' : 'bg-white/5 border-white/20'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <h4 className="font-semibold text-white">Schedule {scheduleIndex + 1}</h4>
                            <button
                              onClick={() => {
                                if (prayer.schedules.length > 1) {
                                  removeScheduleFromPrayer(prayerIndex, scheduleIndex)
                                } else {
                                  openModal('Each prayer must have at least one schedule. Add a new schedule before removing this one.', 'Action Blocked')
                                }
                              }}
                              className="px-2 py-1 bg-red-500/80 hover:bg-red-500 text-white text-xs rounded border border-red-400/50 backdrop-blur-sm transition-all"
                            >
                              Remove
                            </button>
                          </div>
                          
                          {!dateValidation.valid && (
                            <div className="mb-2 text-sm text-red-200 bg-red-500/30 border border-red-400/50 p-2 rounded">
                              <span className="font-semibold">Warning:</span> {dateValidation.message}
                            </div>
                          )}
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-xs font-medium mb-1 text-white/80">
                                Start Date
                              </label>
                              <input
                                type="date"
                                value={mmddToMonthInput(schedule.startDate)}
                                onChange={(e) => {
                                  const mmdd = dateInputToMmdd(e.target.value)
                                  if (mmdd) {
                                    updatePrayerSchedule(prayerIndex, scheduleIndex, 'startDate', mmdd)
                                  }
                                }}
                                className={`w-full px-3 py-2 bg-white/10 border rounded text-sm text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm ${
                                  !dateValidation.valid ? 'border-red-400' : 'border-white/20'
                                }`}
                              />
                              <div className="text-xs text-white/50 mt-1">Select month and day</div>
                            </div>
                            <div>
                              <label className="block text-xs font-medium mb-1 text-white/80">
                                End Date
                              </label>
                              <input
                                type="date"
                                value={mmddToMonthInput(schedule.endDate)}
                                onChange={(e) => {
                                  const mmdd = dateInputToMmdd(e.target.value)
                                  if (mmdd) {
                                    updatePrayerSchedule(prayerIndex, scheduleIndex, 'endDate', mmdd)
                                  }
                                }}
                                className={`w-full px-3 py-2 bg-white/10 border rounded text-sm text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm ${
                                  !dateValidation.valid ? 'border-red-400' : 'border-white/20'
                                }`}
                              />
                              <div className="text-xs text-white/50 mt-1">Can wrap year</div>
                            </div>
                            <div key={`time-container-${displaySettings.timeFormat}-${prayerIndex}-${scheduleIndex}`}>
                              <label className="block text-xs font-medium mb-1 text-white/80">
                                Athan Time
                              </label>
                              {displaySettings.timeFormat === '24' ? (
                                (() => {
                                  const [hStr, mStr] = (schedule.athanTime || '12:00').split(':')
                                  const hours24 = Math.max(0, Math.min(23, parseInt(hStr) || 0))
                                  const minutes24 = Math.max(0, Math.min(59, parseInt(mStr) || 0))
                                  return (
                                    <div className="flex gap-2 items-center">
                                      <select
                                        value={hours24}
                                        onChange={(e) => {
                                          const newHours = Math.max(0, Math.min(23, parseInt(e.target.value) || 0))
                                          const newTime = `${String(newHours).padStart(2, '0')}:${String(minutes24).padStart(2, '0')}`
                                          updatePrayerSchedule(prayerIndex, scheduleIndex, 'athanTime', newTime)
                                        }}
                                        className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                                      >
                                        {Array.from({ length: 24 }, (_, i) => i).map(hour => (
                                          <option key={hour} value={hour} className="bg-[#0B1220]">{String(hour).padStart(2, '0')}</option>
                                        ))}
                                      </select>
                                      <span className="text-white/60">:</span>
                                      <input
                                        type="number"
                                        value={minutes24}
                                        onChange={(e) => {
                                          const newMinutes = parseInt(e.target.value) || 0
                                          const clampedMinutes = Math.max(0, Math.min(59, newMinutes))
                                          const newTime = `${String(hours24).padStart(2, '0')}:${String(clampedMinutes).padStart(2, '0')}`
                                          updatePrayerSchedule(prayerIndex, scheduleIndex, 'athanTime', newTime)
                                        }}
                                        className="w-20 px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                                        min="0"
                                        max="59"
                                        step="1"
                                      />
                                    </div>
                                  )
                                })()
                              ) : (
                                (() => {
                                  const time12 = parse24HourTo12Hour(schedule.athanTime || '12:00')
                                  return (
                                    <div className="flex gap-2 items-center">
                                      <select
                                        value={time12.hours}
                                        onChange={(e) => {
                                          const newHours = parseInt(e.target.value)
                                          const timeStr = `${newHours}:${String(time12.minutes).padStart(2, '0')} ${time12.period}`
                                          const newTime24 = parse12HourTo24Hour(timeStr)
                                          updatePrayerSchedule(prayerIndex, scheduleIndex, 'athanTime', newTime24)
                                        }}
                                        className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                                      >
                                        {Array.from({ length: 12 }, (_, i) => i + 1).map(hour => (
                                          <option key={hour} value={hour} className="bg-[#0B1220]">{hour}</option>
                                        ))}
                                      </select>
                                      <span className="text-white/60">:</span>
                              <input
                                        type="number"
                                        value={time12.minutes}
                                        onChange={(e) => {
                                          const newMinutes = parseInt(e.target.value) || 0
                                          const clampedMinutes = Math.max(0, Math.min(59, newMinutes))
                                          const timeStr = `${time12.hours}:${String(clampedMinutes).padStart(2, '0')} ${time12.period}`
                                          const newTime24 = parse12HourTo24Hour(timeStr)
                                          updatePrayerSchedule(prayerIndex, scheduleIndex, 'athanTime', newTime24)
                                        }}
                                        className="w-20 px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                                        min="0"
                                        max="59"
                                        step="1"
                                      />
                                      <select
                                        value={time12.period}
                                        onChange={(e) => {
                                          const newPeriod = e.target.value
                                          const timeStr = `${time12.hours}:${String(time12.minutes).padStart(2, '0')} ${newPeriod}`
                                          const newTime24 = parse12HourTo24Hour(timeStr)
                                          updatePrayerSchedule(prayerIndex, scheduleIndex, 'athanTime', newTime24)
                                        }}
                                        className="px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                                      >
                                        <option value="AM" className="bg-[#0B1220]">AM</option>
                                        <option value="PM" className="bg-[#0B1220]">PM</option>
                                      </select>
                                    </div>
                                  )
                                })()
                              )}
                              <div className="text-xs text-white/50 mt-1">
                                {displaySettings.timeFormat === '24' ? '24-hour format' : '12-hour format'} • Display: <span className="font-semibold text-primary">{formatTimeByFormat(schedule.athanTime || '12:00', displaySettings.timeFormat)}</span>
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-medium mb-1 text-white/80">
                                Iqama Offset (min)
                              </label>
                              <input
                                type="number"
                                value={schedule.offsetMinutes}
                                onChange={(e) => updatePrayerSchedule(prayerIndex, scheduleIndex, 'offsetMinutes', parseInt(e.target.value) || 0)}
                                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                                min="0"
                                max="60"
                              />
                              <div className="text-xs text-white/50 mt-1">
                                Iqama: <span className="font-semibold text-primary">{formatTimeByFormat(calculateIqamaTime(schedule.athanTime || '12:00', schedule.offsetMinutes || 10), displaySettings.timeFormat)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-4 text-white/50">
                    No schedules. Add one below.
                  </div>
                )}
                
                <button
                  onClick={() => addScheduleToPrayer(prayerIndex)}
                  className="mt-3 px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-primary/90 flex items-center gap-2 shadow-lg transition-all"
                >
                  <span>+</span>
                  <span>Add Date Range</span>
                </button>
              </div>
            ))}
          </div>
          
          <div className="mt-4 p-4 bg-blue-500/20 border border-blue-400/50 rounded-xl backdrop-blur-sm">
            <p className="text-sm text-blue-100">
              <strong>💡 Tip:</strong> Date ranges can wrap around the year (e.g., "12/01" to "02/28" for winter season).
              On Fridays, Dhuhr will be automatically replaced with Jumuah prayers.
            </p>
          </div>
        </section>

        <section className="mb-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
            <div>
              <h2 className="text-3xl font-bold text-white">Jumuah Prayer Times (Friday Only)</h2>
              <p className="text-sm text-white/60 mt-1">Configure up to 3 Jumuah prayer times. These will replace Dhuhr on Fridays.</p>
            </div>
            {jumuahTimes.length < 3 && (
              <button
                onClick={addJumuahTime}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center gap-2 shadow-lg transition-all"
              >
                <span>+</span>
                <span>Add Jumuah Time</span>
              </button>
            )}
          </div>
          <div className="space-y-4">
            {jumuahTimes.map((jumuah, index) => (
              <div key={index} className="border-2 border-white/20 rounded-xl p-6 bg-white/10 backdrop-blur-md">
          <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-3">
                    <PrayerIcon prayerName="Jumuah" className="w-8 h-8 text-white" />
                    <h3 className="text-lg font-bold text-white">
                      {jumuahTimes.length > 1 ? `Jumuah ${index + 1}` : 'Jumuah'}
                    </h3>
                  </div>
                  {jumuahTimes.length > 1 && (
                    <button
                      onClick={() => removeJumuahTime(index)}
                      className="px-3 py-1 bg-red-500/80 hover:bg-red-500 text-white text-sm rounded border border-red-400/50 backdrop-blur-sm transition-all"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">Athan Time</label>
                    {displaySettings.timeFormat === '24' ? (
                      <input
                        key={`jumuah-time-${displaySettings.timeFormat}-${index}`}
                        type="time"
                        value={jumuah.athanTime || '12:00'}
                        onChange={(e) => updateJumuahTime(index, 'athanTime', e.target.value)}
                        className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                        step="60"
                      />
                    ) : (
                      (() => {
                        const time12 = parse24HourTo12Hour(jumuah.athanTime || '12:00')
                        return (
                          <div key={`jumuah-time-${displaySettings.timeFormat}-${index}`} className="flex gap-2 items-center">
                            <select
                              value={time12.hours}
                              onChange={(e) => {
                                const newHours = parseInt(e.target.value)
                                const timeStr = `${newHours}:${String(time12.minutes).padStart(2, '0')} ${time12.period}`
                                const newTime24 = parse12HourTo24Hour(timeStr)
                                updateJumuahTime(index, 'athanTime', newTime24)
                              }}
                              className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                            >
                              {Array.from({ length: 12 }, (_, i) => i + 1).map(hour => (
                                <option key={hour} value={hour} className="bg-[#0B1220]">{hour}</option>
                              ))}
                            </select>
                            <span className="text-white/60">:</span>
                            <input
                              type="number"
                              value={time12.minutes}
                              onChange={(e) => {
                                const newMinutes = parseInt(e.target.value) || 0
                                const clampedMinutes = Math.max(0, Math.min(59, newMinutes))
                                const timeStr = `${time12.hours}:${String(clampedMinutes).padStart(2, '0')} ${time12.period}`
                                const newTime24 = parse12HourTo24Hour(timeStr)
                                updateJumuahTime(index, 'athanTime', newTime24)
                              }}
                              className="w-20 px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                              min="0"
                              max="59"
                              step="1"
                            />
                            <select
                              value={time12.period}
                              onChange={(e) => {
                                const newPeriod = e.target.value
                                const timeStr = `${time12.hours}:${String(time12.minutes).padStart(2, '0')} ${newPeriod}`
                                const newTime24 = parse12HourTo24Hour(timeStr)
                                updateJumuahTime(index, 'athanTime', newTime24)
                              }}
                              className="px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                            >
                              <option value="AM" className="bg-[#0B1220]">AM</option>
                              <option value="PM" className="bg-[#0B1220]">PM</option>
                            </select>
                          </div>
                        )
                      })()
                    )}
                    <div className="text-xs text-white/50 mt-1">
                      {displaySettings.timeFormat === '24' ? '24-hour format' : '12-hour format'} • Display: <span className="font-semibold text-primary">{formatTimeByFormat(jumuah.athanTime || '12:00', displaySettings.timeFormat)}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">Iqama Offset (min)</label>
                    <input
                      type="number"
                      value={jumuah.offsetMinutes}
                      onChange={(e) => updateJumuahTime(index, 'offsetMinutes', parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-sm text-white backdrop-blur-sm focus:border-white/40 focus:ring-2 focus:ring-white/20"
                      min="0"
                      max="60"
                    />
                    <div className="text-xs text-white/50 mt-1">
                      Iqama: <span className="font-semibold text-primary">{formatTimeByFormat(calculateIqamaTime(jumuah.athanTime || '12:00', jumuah.offsetMinutes || 10), displaySettings.timeFormat)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-4 bg-yellow-500/20 border border-yellow-400/50 rounded-xl backdrop-blur-sm">
            <p className="text-sm text-yellow-100">
              <strong>📅 Note:</strong> Jumuah prayers only appear on Fridays and will automatically replace Dhuhr on that day.
              You can configure up to 3 different Jumuah times for larger masjids that have multiple Jumuah sessions.
            </p>
          </div>
        </section>

        <section className="mb-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
            <h2 className="text-3xl font-bold text-white">Announcements</h2>
            <button
              onClick={addAnnouncement}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 shadow-lg transition-all"
            >
              + Add Announcement
            </button>
          </div>
          <div className="space-y-3">
            {announcements.map((announcement, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={announcement}
                  onChange={(e) => updateAnnouncement(index, e.target.value)}
                  className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm"
                  placeholder="Enter announcement text"
                />
                <button
                  onClick={() => removeAnnouncement(index)}
                  className="px-4 py-2 bg-red-500/80 hover:bg-red-500 text-white rounded-lg border border-red-400/50 backdrop-blur-sm transition-all"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-3xl font-bold mb-6 text-white">Donation Banner</h2>
          <div className="space-y-4">
            <label className="flex items-center gap-3 text-white/90">
              <input
                type="checkbox"
                checked={donationInfo.enabled}
                onChange={(e) => setDonationInfo({ ...donationInfo, enabled: e.target.checked })}
                className="w-5 h-5 accent-primary"
              />
              <span className="font-medium">Enable Donation Banner</span>
            </label>
            {donationInfo.enabled && (
              <div>
                <label className="block text-sm font-medium mb-2 text-white/90">Donation Message</label>
                <input
                  type="text"
                  value={donationInfo.message}
                  onChange={(e) => setDonationInfo({ ...donationInfo, message: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm"
                  placeholder="Support our community - Donate at..."
                />
              </div>
            )}
          </div>
        </section>

        <section className="mb-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
            <h2 className="text-3xl font-bold text-white">Carousel Images</h2>
            <button
              onClick={addCarouselImage}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 shadow-lg transition-all"
            >
              + Add Image
            </button>
          </div>
          <div className="space-y-4">
            {carouselImages.map((image, index) => (
              <div key={index} className="border border-white/20 rounded-xl p-4 bg-white/10 backdrop-blur-sm">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-3">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2 text-white/90">Image URL</label>
                    <input
                      type="text"
                      value={image.url}
                      onChange={(e) => updateCarouselImage(index, 'url', e.target.value)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm"
                      placeholder="/images/flyer.jpg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">Alt Text</label>
                    <input
                      type="text"
                      value={image.alt}
                      onChange={(e) => updateCarouselImage(index, 'alt', e.target.value)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm"
                      placeholder="Description"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">Title (optional)</label>
                    <input
                      type="text"
                      value={image.title || ''}
                      onChange={(e) => updateCarouselImage(index, 'title', e.target.value)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-white placeholder-white/40 focus:border-white/40 focus:ring-2 focus:ring-white/20 backdrop-blur-sm"
                      placeholder="Title"
                    />
                  </div>
                </div>
                <button
                  onClick={() => removeCarouselImage(index)}
                  className="px-4 py-2 bg-red-500/80 hover:bg-red-500 text-white rounded-lg border border-red-400/50 backdrop-blur-sm transition-all"
                >
                  Remove Image
                </button>
              </div>
            ))}
            {carouselImages.length === 0 && (
              <p className="text-white/50 text-center py-4">No carousel images. Add images to display them.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}