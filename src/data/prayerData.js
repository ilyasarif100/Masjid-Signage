/**
 * Example prayer times data for a masjid
 * 
 * TODO: Replace this with API calls to your backend
 * Example API endpoint: GET /api/masjid/{masjidId}/prayer-times
 * 
 * Structure:
 * - name: Prayer name
 * - athanTime: Athan time in HH:MM format (24-hour)
 * - offsetMinutes: Minutes to add to athan time for iqama (typical: 5-15 minutes)
 * - icon: Optional icon emoji or icon name for future icon component
 */

export const masjidData = {
  name: "Masjid Al-Noor",
  location: "Downtown District",
}

export const prayerTimes = [
  {
    name: "Fajr",
    icon: "sunrise",
    schedules: [
      {
        startDate: "01/01",
        endDate: "12/31",
        athanTime: "05:30",
        offsetMinutes: 10,
      },
    ],
  },
  {
    name: "Dhuhr",
    icon: "sun",
    schedules: [
      {
        startDate: "01/01",
        endDate: "12/31",
        athanTime: "12:15",
        offsetMinutes: 10,
      },
    ],
  },
  {
    name: "Asr",
    icon: "cloud",
    schedules: [
      {
        startDate: "01/01",
        endDate: "12/31",
        athanTime: "15:45",
        offsetMinutes: 10,
      },
    ],
  },
  {
    name: "Maghrib",
    icon: "sunset",
    schedules: [
      {
        startDate: "01/01",
        endDate: "12/31",
        athanTime: "18:20",
        offsetMinutes: 5,
      },
    ],
  },
  {
    name: "Isha",
    icon: "moon",
    schedules: [
      {
        startDate: "01/01",
        endDate: "12/31",
        athanTime: "19:45",
        offsetMinutes: 10,
      },
    ],
  },
]

// Jumuah prayer times (Friday only, can have up to 3 different times)
// Each entry represents one Jumuah prayer time
export const jumuahTimes = [
  {
    athanTime: "12:30",
    offsetMinutes: 10,
  },
  {
    athanTime: "13:30",
    offsetMinutes: 10,
  },
  // Can add up to 3 total
]

export const announcements = [
  "Garbage pickup is delayed this week",
  "Ramadan iftar program starts this Saturday at 6:30 PM",
  "Donations for the new prayer rug fund are welcome",
  "Weekly Quran study circle every Thursday after Asr",
  "Jummah prayer this week at 1:00 PM - please arrive early",
]

export const donationInfo = {
  enabled: true,
  message: "Support our community - Donate online at masjidalnoor.org/donate",
}

export const displaySettings = {
  timeFormat: '12', // '12' for 12-hour format, '24' for 24-hour format
}

/**
 * Carousel Images
 * Array of images to display in the carousel
 * 
 * TODO: Replace with API call to GET /api/masjid/{masjidId}/images
 * 
 * For now, add image URLs to the public/images folder or use external URLs
 * Example structure:
 * - url: Path to image (relative to public folder or full URL)
 * - alt: Alt text for accessibility
 * - title: Optional title to display on image
 */
export const carouselImages = [
  // Example images - replace with actual flyers/images
  // {
  //   url: '/images/flyer1.jpg',
  //   alt: 'Community event flyer',
  //   title: 'Upcoming Community Event'
  // },
  // {
  //   url: '/images/flyer2.jpg',
  //   alt: 'Ramadan announcement',
  //   title: 'Ramadan Programs'
  // },
  // Add more images as needed
]
