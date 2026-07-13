# Dinar Course Manager

A course and grading manager for Dr. Shlomi Dinar (Dean of International
Relations), built as an installable Progressive Web App. It runs entirely
on-device — no server, no account, no network required. Every course,
student, material, assignment, grade, and reading list entry is stored
locally in the browser's IndexedDB (files as Blobs), so it works fully
offline and the data never leaves the device it's installed on.

## Installing on a phone

1. Open the app's URL in Safari (iOS) or Chrome (Android).
2. iOS: Share → "Add to Home Screen". Android: browser menu → "Install app"
   (or "Add to Home screen").
3. It launches full-screen from the home screen icon, works offline after
   the first load, and stores all data on that device.

## Development

```
npm install
npm run dev       # http://localhost:5173
```

## Production build

```
npm run build      # outputs to dist/
npm run preview    # serve the build locally to test
```

`dist/` is a static site — deploy it to any static host (or open
`dist/index.html` behind any local web server) for it to be installable.

## Deploying to Netlify

A `netlify.toml` is already set up (build command, publish directory, and
the redirect rule client-side routing needs). Two ways to deploy:

- **Drag and drop**: run `npm run build` locally, then drag the resulting
  `dist/` folder onto [app.netlify.com/drop](https://app.netlify.com/drop).
- **Connect the repo**: in Netlify, "Add a new site" → "Import an existing
  project", pick this repo. It reads `netlify.toml` automatically — no
  manual build settings needed.

Once deployed, open the Netlify URL and "Add to Home Screen" on a phone
just like installing from anywhere else — the app still runs entirely
in the browser with no backend, so Netlify is only serving static files.

## Structure

- `src/api.js` — the data-access layer (courses, students, materials,
  assignments, grades, readings, dashboard), backed entirely by IndexedDB.
- `src/lib/db.js` — IndexedDB schema/connection (via `idb`).
- `src/lib/files.js` — file attachments stored as Blobs in IndexedDB, with
  on-demand object URLs for viewing/downloading.
- `src/lib/csv.js` / `src/lib/exports.js` — in-browser CSV import/export
  and PDF generation (via `papaparse` and `jsPDF`).
- `src/components/Layout.jsx` — responsive shell: a sidebar on desktop, a
  bottom tab bar (Dashboard / Courses / Events / Profile) on phones.
- `vite.config.js` — PWA manifest, icons, and offline service worker via
  `vite-plugin-pwa`.

## Features

- Courses: create/edit/archive, duplicate a course's structure (materials,
  assignments, readings) into a new term
- Students: per-course roster, CSV import, search
- Materials: syllabi/readings/notes/slides organized by week and module,
  link or file upload, PDF export of the materials list
- Assignments: due dates, max points, weight toward the final grade
- Grading: per-assignment grade entry, optional rubric breakdown with
  comments, auto-computed weighted final grades, full grade sheet with CSV
  export
- Readings & Case Studies: a dedicated per-course reading list (source
  type, region/topic tags, week, required vs. supplementary), filterable,
  exportable as a formatted PDF handout with citations
- Events & Travel: a top-level log for everything that isn't a course
  deadline — guest lectures, office hours, and field trips tied to a
  course, plus conferences and travel that aren't
- Dashboard: upcoming deadlines, upcoming events/travel, ungraded
  submissions, and grading progress across all active courses
- A "Dr. Dinar" profile screen personalizes the app and includes sign out
  and a replayable first-run walkthrough (no external auth — this is a
  single-user, on-device tool)
- Installable, touch-first, and fully functional offline after first load
