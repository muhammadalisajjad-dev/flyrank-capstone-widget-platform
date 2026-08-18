const express = require('express');
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { getGeoData } = require('../geo');

const router = express.Router();

// Rate limiter: 10 submissions per IP per 15 minutes
const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many submissions from this IP, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false
});

// POST /submissions/:widgetId
router.post('/:widgetId', submitLimiter, async (req, res) => {
  const { widgetId } = req.params;
  const { name, email, message, honeypot } = req.body;

  // Spam check: honeypot field should be empty
  if (honeypot && honeypot.trim() !== '') {
    console.log(`[SPAM] Honeypot triggered for widget ${widgetId}`);
    // Silently reject — don't tell the bot why
    return res.status(200).json({ success: true });
  }

  // Validate widget exists and is active
  const widget = db.prepare('SELECT * FROM widgets WHERE id = ? AND active = 1').get(widgetId);
  if (!widget) return res.status(404).json({ error: 'Widget not found or inactive' });

  // Validate payload
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email is required' });
  }
  if (message && message.length > 2000) {
    return res.status(400).json({ error: 'Message too long (max 2000 characters)' });
  }

  // Get IP
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;

  // Geo enrichment — never blocks submission
  let geoData = { country: null, city: null, provider: 'none' };
  try {
    geoData = await getGeoData(ip);
  } catch (err) {
    console.warn(`[GEO] Enrichment failed: ${err.message}`);
  }

  // Store submission
  const id = uuidv4();
  db.prepare(`
    INSERT INTO submissions (id, widget_id, tenant_id, name, email, message, ip_address, country, city, geo_provider)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, widgetId, widget.tenant_id, name || null, email, message || null, ip, geoData.country, geoData.city, geoData.provider);

  // Safe side effect: log confirmation (in production this would be email/webhook)
  try {
    console.log(`[EMAIL] Confirmation would be sent to ${email} for widget "${widget.name}"`);
    // Simulate occasional failure without breaking submission
  } catch (sideEffectErr) {
    console.warn(`[EMAIL] Side effect failed: ${sideEffectErr.message} — submission still saved`);
  }

  res.status(201).json({
    success: true,
    submission_id: id,
    message: 'Your submission has been received.'
  });
});

// GET /submissions — dashboard (authenticated)
module.exports = router;