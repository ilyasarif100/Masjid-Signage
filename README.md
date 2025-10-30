# Masjid Signage

Modern, responsive masjid signage built with Vite + React + Tailwind. Offline-first with Admin UI; supports full validation, leap-day handling, Jumuah logic, and full-screen Athan/Iqama overlays.

## Features
- Dynamic date-range schedules (MM/DD, year-agnostic) with required full-year coverage (including 02/29)
- Friday handling: Dhuhr replaced by up to 3 Jumuah times (strictly ordered, unique)
- Time formats: 12-hour or 24-hour (no leading zero in 24h)
- Next Prayer with live countdown
- Full-screen overlays
  - Athan: 30s countdown, then "It’s time for X" (click/ESC to dismiss)
  - Iqama: 30s countdown, then 10-minute "Silence … is in session" (click/ESC to dismiss)
- Jumuah cards on Friday and preview on non-Friday
- Admin UI with dark glass theme and validation (no overlaps, no gaps, leap-day checks)
- Runtime leap-day safeguard (02/29 inherits 02/28 if missing)

## Getting Started

1) Install dependencies
```bash
npm install
```

2) Run dev server
```bash
npm run dev
```

3) Build
```bash
npm run build
```

## Configuration & Storage
- Configuration is stored in `localStorage` (no backend required)
- Edit schedules, Jumuah, announcements, and donation settings via Admin

## Validation & Leap Day
- Save requires full coverage for 01/01–12/31 (366 days in leap years)
- Leap years: Admin shows a banner to auto-fix 02/29 if uncovered
- Runtime: 02/29 inherits 02/28’s schedule if missing (safety net)

## Repo Hygiene
See `.gitignore` for excluded items (node_modules, build outputs, logs, env files, editor data).

## License
Proprietary - All rights reserved.
