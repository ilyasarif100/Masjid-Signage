# Images Folder

Place your carousel images (flyers, announcements, etc.) in this folder.

## How to use:

1. Add your image files (`.jpg`, `.png`, etc.) to this folder
2. Update `src/data/prayerData.js` to reference your images:

```javascript
export const carouselImages = [
  {
    url: '/images/your-flyer1.jpg',
    alt: 'Description of image',
    title: 'Optional Title' // Optional - displays at bottom of image
  },
  {
    url: '/images/your-flyer2.jpg',
    alt: 'Description of second image',
    title: 'Another Event'
  },
  // Add more images as needed
]
