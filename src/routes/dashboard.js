const express = require('express');
const db = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

router.use(requireAuth);

// GET /dashboard/submissions — all submissions for tenant
router.get('/submissions', (req, res) => {
  const { widget_id, limit = 50, offset = 0 } = req.query;

  let query = 'SELECT * FROM submissions WHERE tenant_id = ?';
  const params = [req.tenant.id];

  if (widget_id) {
    query += ' AND widget_id = ?';
    params.push(widget_id);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  const submissions = db.prepare(query).all(...params);
  res.json(submissions);
});

// GET /dashboard/stats — analytics
router.get('/stats', (req, res) => {
  const tenantId = req.tenant.id;

  const totalSubmissions = db.prepare(
    'SELECT COUNT(*) as count FROM submissions WHERE tenant_id = ?'
  ).get(tenantId);

  const perWidget = db.prepare(`
    SELECT w.name, w.type, COUNT(s.id) as submissions
    FROM widgets w
    LEFT JOIN submissions s ON s.widget_id = w.id
    WHERE w.tenant_id = ?
    GROUP BY w.id
  `).all(tenantId);

  const geoBreakdown = db.prepare(`
    SELECT country, COUNT(*) as count
    FROM submissions
    WHERE tenant_id = ? AND country IS NOT NULL
    GROUP BY country
    ORDER BY count DESC
    LIMIT 10
  `).all(tenantId);

  const recentActivity = db.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count
    FROM submissions
    WHERE tenant_id = ?
    GROUP BY DATE(created_at)
    ORDER BY date DESC
    LIMIT 7
  `).all(tenantId);

  res.json({
    total_submissions: totalSubmissions.count,
    per_widget: perWidget,
    geo_breakdown: geoBreakdown,
    recent_activity: recentActivity
  });
});

module.exports = router;