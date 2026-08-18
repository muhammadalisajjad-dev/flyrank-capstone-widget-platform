# FlyRank Capstone — Embeddable Widget Platform

A multi-tenant embeddable form/widget platform with a REST API, SQLite persistence, rate limiting, honeypot spam detection, and geo-enrichment. Built as the FlyRank Backend AI Engineering capstone.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT ORIGINS                           │
│                                                                 │
│   ┌──────────────────┐          ┌──────────────────────────┐    │
│   │  Widget Consumer │          │   Dashboard / Admin UI   │    │
│   │  (any origin)    │          │   (localhost:5500)        │    │
│   │  <script embed>  │          │   fetch() with API key   │    │
│   └────────┬─────────┘          └────────────┬─────────────┘    │
└────────────│────────────────────────────────│──────────────────┘
             │  POST /w/:id/submit            │  /api/*  (x-api-key)
             │  GET  /w/:id                   │
             ▼                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Express Server  :3000                         │
│                                                                 │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────────┐  │
│  │  src/auth.js│  │Rate Limiter  │  │  CORS middleware       │  │
│  │  API key    │  │(express-rate │  │  (all origins on /w/*) │  │
│  │  validation │  │  -limit)     │  │                        │  │
│  └──────┬──────┘  └──────┬───────┘  └───────────────────────┘  │
│         │                │                                       │
│         ▼                ▼                                       │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                     Routes                                │   │
│  │                                                           │   │
│  │  routes/widgets.js    →  CRUD for widgets (authed)        │   │
│  │  routes/submissions.js→  List/export submissions (authed) │   │
│  │  routes/dashboard.js  →  Stats per widget (authed)        │   │
│  │  routes/public.js     →  /w/:id embed + submit (open)     │   │
│  └──────────────────────┬───────────────────────────────────┘   │
│                         │                                        │
│         ┌───────────────┼───────────────┐                        │
│         ▼               ▼               ▼                        │
│  ┌────────────┐  ┌─────────────┐  ┌──────────┐                  │
│  │ src/geo.js │  │ src/db.js   │  │Honeypot  │                  │
│  │ IP → geo   │  │ SQLite via  │  │detection │                  │
│  │ fallback   │  │better-sqlite│  │(_hp field│                  │
│  │ chain      │  │     3       │  │ check)   │                  │
│  └────────────┘  └──────┬──────┘  └──────────┘                  │
└─────────────────────────│───────────────────────────────────────┘
                          │
                          ▼
              ┌───────────────────────┐
              │    SQLite Database    │
              │    (data/app.db)      │
              │                       │
              │  tenants              │
              │  widgets              │
              │  submissions          │
              └───────────────────────┘
```

---

## Features

| Feature | Detail |
|---|---|
| Multi-tenant | Each API key maps to a tenant; widgets and submissions are scoped |
| Rate limiting | Per-IP, sliding window on public submit endpoint |
| Honeypot spam | `_hp` field presence silently rejects bot submissions |
| Geo-enrichment | IP → country/city via fallback chain (ip-api → ipinfo → fallback) |
| CORS | Public `/w/*` routes open to any origin; API routes locked |
| SQLite | Zero-dependency persistence via `better-sqlite3` |
| Embeddable | `<script>` tag embed, renders form from widget config |

---

## Quick Start

```bash
npm install
node src/seed.js        # seed tenant + demo widget
node src/server.js      # start API on :3000
```

Open `public/demo.html` in Live Server (port 5500) to see the embedded widget.

---

## API Reference

All `/api/*` routes require `x-api-key` header.

### Widgets

| Method | Path | Description |
|---|---|---|
| GET | `/api/widgets` | List all widgets for tenant |
| POST | `/api/widgets` | Create widget |
| GET | `/api/widgets/:id` | Get widget by id |
| PUT | `/api/widgets/:id` | Update widget |
| DELETE | `/api/widgets/:id` | Delete widget |

### Submissions

| Method | Path | Description |
|---|---|---|
| GET | `/api/widgets/:id/submissions` | List submissions |
| GET | `/api/widgets/:id/dashboard` | Stats (count, geo breakdown) |

### Public (no auth)

| Method | Path | Description |
|---|---|---|
| GET | `/w/:id` | Embed HTML/JS for widget |
| POST | `/w/:id/submit` | Submit form data |

---

## Testing

```bash
# Terminal 1
node src/server.js

# Terminal 2
node src/test.js
```

---

## Credentials (dev/seed)

| Key | Value |
|---|---|
| API Key | `test-api-key-4eff785f` |
| Widget ID | `84824bef-bee6-4ef8-a13b-29f86066ed23` |

---

## Tech Stack

- **Runtime**: Node.js + Express
- **Database**: SQLite (`better-sqlite3`)
- **Rate limiting**: `express-rate-limit`
- **Geo**: `ip-api.com` → `ipinfo.io` → hardcoded fallback
- **Auth**: API key via `x-api-key` header

---

## File Structure

```
flyrank-capstone-widget-platform/
├── src/
│   ├── server.js          # Express app entry point
│   ├── db.js              # SQLite setup + schema
│   ├── auth.js            # API key middleware
│   ├── geo.js             # IP geolocation fallback chain
│   ├── seed.js            # Dev seed data
│   ├── test.js            # Automated test suite
│   └── routes/
│       ├── widgets.js     # Widget CRUD
│       ├── submissions.js # Submission listing
│       ├── dashboard.js   # Stats endpoint
│       └── public.js      # Embeddable widget + submit
├── public/
│   └── demo.html          # Widget embed demo page
├── EVIDENCE.md            # Build evidence log
├── BUILDLOG.md            # Chronological build log
├── capstone.yaml          # FlyRank submission manifest
└── README.md
```