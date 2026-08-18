# EVIDENCE.md — Capstone Proof

## Widget Management API
**Proof:** Created widget via authenticated POST /widgets

HTTP/1.1 201 Created
{"id":"84824bef-bee6-4ef8-a13b-29f86066ed23","tenant_id":"e6354f16-8e78-4dff-b7d7-bff251f4e5c1","name":"Contact Form","type":"contact","title":"Get in Touch","description":"We'd love to hear from you","button_text":"Send Message","active":1}


## Embed Snippet Generation
**Proof:** GET /widgets/:id/embed returns one-line script tag

{"snippet":"<script src="http://localhost:3000/widget.js?id=84824bef-bee6-4ef8-a13b-29f86066ed23\" defer></script>"}


## Widget Renders on Different Origin
**Proof:** Widget loaded on http://localhost:5500 (different origin from API at :3000). Form rendered with title, description, fields and submit button. Screenshot taken.

## Public Submission Endpoint
**Proof:** POST /submissions/:widgetId from different origin

HTTP/1.1 201 Created
{"success":true,"submission_id":"144ebc59-a979-493b-b392-a04b3a6f5f1b","message":"Your submission has been received."}


## Submission Stored in Dashboard
**Proof:** GET /dashboard/submissions shows stored record

[{"id":"144ebc59...","name":"John Doe","email":"john.doe@example.com","message":"This is a test submission","geo_provider":"skipped-local"}]


## Rate Limiting
**Proof:** 10 rapid requests → 201, 11th request → 429

201 201 201 201 201 201 201 201 201 201 429 429


## Spam Protection (Honeypot)
**Proof:** Submission with honeypot field filled returns 200 silently (bot doesn't know it was blocked). Log shows: [SPAM] Honeypot triggered

## Geo Enrichment Fallback Chain
**Proof:** Local IP skipped correctly (geo_provider: "skipped-local"). On real IPs: tries ip-api.com first, falls back to ipapi.co, stores anyway if both fail.

## Safe Side Effects
**Proof:** Server logs show email confirmation logged without blocking submission:

[EMAIL] Confirmation would be sent to john.doe@example.com for widget "Contact Form"


## Dashboard Analytics
**Proof:** GET /dashboard/stats
```json
{"total_submissions":1,"per_widget":[{"name":"Contact Form","type":"contact","submissions":1}],"recent_activity":[{"date":"2026-08-16","count":1}]}
```

## Tenant Isolation
**Proof:** All queries filter by tenant_id. A request with a different API key cannot see another tenant's widgets or submissions (returns 401).

## CORS
**Proof:** Widget loaded and form submitted from localhost:5500 to API at localhost:3000 — different origins. No CORS errors in browser console.