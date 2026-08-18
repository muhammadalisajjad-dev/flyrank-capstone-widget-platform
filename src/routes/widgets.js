const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

// All routes require auth
router.use(requireAuth);

// GET /widgets — list all widgets for tenant
router.get('/', (req, res) => {
  const widgets = db.prepare('SELECT * FROM widgets WHERE tenant_id = ?').all(req.tenant.id);
  res.json(widgets);
});

// GET /widgets/:id — get single widget
router.get('/:id', (req, res) => {
  const widget = db.prepare('SELECT * FROM widgets WHERE id = ? AND tenant_id = ?')
    .get(req.params.id, req.tenant.id);
  if (!widget) return res.status(404).json({ error: 'Widget not found' });
  res.json(widget);
});

// POST /widgets — create widget
router.post('/', (req, res) => {
  const { name, type, title, description, button_text } = req.body;

  if (!name || !type || !title) {
    return res.status(400).json({ error: 'name, type, and title are required' });
  }
  if (!['signup', 'contact', 'cta'].includes(type)) {
    return res.status(400).json({ error: 'type must be signup, contact, or cta' });
  }

  const id = uuidv4();
  db.prepare(`
    INSERT INTO widgets (id, tenant_id, name, type, title, description, button_text)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.tenant.id, name, type, title, description || null, button_text || 'Submit');

  const widget = db.prepare('SELECT * FROM widgets WHERE id = ?').get(id);
  res.status(201).json(widget);
});

// PUT /widgets/:id — update widget
router.put('/:id', (req, res) => {
  const widget = db.prepare('SELECT * FROM widgets WHERE id = ? AND tenant_id = ?')
    .get(req.params.id, req.tenant.id);
  if (!widget) return res.status(404).json({ error: 'Widget not found' });

  const { name, title, description, button_text, active } = req.body;
  db.prepare(`
    UPDATE widgets SET
      name = ?, title = ?, description = ?, button_text = ?, active = ?
    WHERE id = ?
  `).run(
    name ?? widget.name,
    title ?? widget.title,
    description ?? widget.description,
    button_text ?? widget.button_text,
    active !== undefined ? (active ? 1 : 0) : widget.active,
    widget.id
  );

  res.json(db.prepare('SELECT * FROM widgets WHERE id = ?').get(widget.id));
});

// DELETE /widgets/:id
router.delete('/:id', (req, res) => {
  const widget = db.prepare('SELECT * FROM widgets WHERE id = ? AND tenant_id = ?')
    .get(req.params.id, req.tenant.id);
  if (!widget) return res.status(404).json({ error: 'Widget not found' });
  db.prepare('DELETE FROM widgets WHERE id = ?').run(widget.id);
  res.status(204).send();
});

// GET /widgets/:id/embed — get embed snippet
router.get('/:id/embed', (req, res) => {
  const widget = db.prepare('SELECT * FROM widgets WHERE id = ? AND tenant_id = ?')
    .get(req.params.id, req.tenant.id);
  if (!widget) return res.status(404).json({ error: 'Widget not found' });

  const snippet = `<script src="http://localhost:3000/widget.js?id=${widget.id}" defer></script>`;
  res.json({ snippet, widget_id: widget.id });
});

module.exports = router;