# Embeddable Widget & Lead-Capture Platform

## Problem this solves
Businesses need a way to embed lead-capture forms (contact forms, signup forms, CTAs)
on any website with a single script tag, without building backend infrastructure themselves.
This platform provides that: create a widget via API, get one <script> line, embed anywhere.

## What it does
- Widget Management API: authenticated CRUD for widgets, multi-tenant isolated
- Embed snippet: GET /widget.js?id=xxx serves a self-contained JS form from any origin
- Public submission endpoint: CORS-enabled, validated, rate-limited, spam-filtered
- Geo-enrichment: IP → country/city via ip-api.com → ipapi.co fallback chain
- Safe side effects: confirmation email (console-logged) never blocks submission success
- Dashboard API: submission counts and stats per widget

## How to run
node src/server.js       # start API on :3000
node src/seed.js         # seed demo tenant + widgets
node src/test.js         # run automated tests (45/45 passing)

## Key concepts demonstrated
CORS + preflight handling, rate limiting (429 on burst), honeypot spam detection,
geo provider fallback chain, graceful degradation, multi-tenant auth via API key,
HTTP cache headers on public assets, payload size limits (413)