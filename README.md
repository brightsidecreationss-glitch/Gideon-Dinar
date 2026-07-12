# Dinar Course Manager

A local, offline course and grading manager for Prof. Shlomi Dinar (Dean of
International Relations). React + Vite frontend, Express + SQLite
(`better-sqlite3`) backend. All data — courses, students, materials,
assignments, grades, and the readings/case-studies library — is stored in a
single local SQLite file; nothing leaves the machine.

## Structure

- `server/` — Express API + SQLite database (`server/data/dinar.sqlite`,
  created automatically). Uploaded files live in `server/uploads/`.
- `client/` — React (Vite) frontend.

## Setup

```
npm run install:all
```

## Development

Run the API and the Vite dev server in two terminals:

```
npm run dev:server   # http://localhost:4000
npm run dev:client   # http://localhost:5173 (proxies /api and /uploads to :4000)
```

Open http://localhost:5173.

## Production

```
npm run build         # builds client into client/dist
npm start             # serves the API and the built client from :4000
```

Open http://localhost:4000.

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
- Dashboard: upcoming deadlines, ungraded submissions, and grading progress
  across all active courses
- A simple "Prof. Dinar" profile screen personalizes the app (no external
  auth — this is a single-user, offline tool)
