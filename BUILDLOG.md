# BUILDLOG.md — AI Usage Log

## Where AI helped
- Generated boilerplate for Express route structure
- Wrote the geo enrichment fallback chain logic
- Wrote the embeddable widget JavaScript (the client-side script served by /widget.js)
- Generated the SQLite schema with proper indexes
- Wrote the rate limiter configuration

## Where AI was wrong / what I changed
- Initial widget JS had a bug with template literal escaping inside a JS string — fixed by switching to string concatenation for the inner HTML
- Geo provider URLs needed adjustment — ip-api.com uses HTTP not HTTPS
- Rate limiter needed to be scoped to submissions only, not all routes

## What I own and understand
- The multi-tenant architecture and why every query filters by tenant_id
- Why honeypot silently returns 200 instead of 400 (never tell a bot it was blocked)
- Why geo enrichment failure must never block submission storage
- Why side effects (email/webhook) are wrapped in try/catch separately from the main flow
- The CORS configuration and why the public submission endpoint accepts any origin
- The difference between the authenticated admin API (X-Api-Key) and the public submission endpoint

## Tools used
- Claude (Anthropic) — primary code generation and architecture
- OpenRouter — available but not used in this capstone (no LLM calls needed)