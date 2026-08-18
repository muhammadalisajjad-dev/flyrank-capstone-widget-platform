const express = require('express');
const db = require('../db');

const router = express.Router();

// GET /widget.js?id=xxx — serve embeddable widget script
router.get('/widget.js', (req, res) => {
  const { id } = req.query;
  if (!id) return res.status(400).send('// Widget ID required');

  const widget = db.prepare('SELECT * FROM widgets WHERE id = ? AND active = 1').get(id);
  if (!widget) return res.status(404).send('// Widget not found');

  // Cache: versioned by widget id, short-lived config
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'public, max-age=300'); // 5 min cache

  res.send(`
(function() {
  var widgetId = '${widget.id}';
  var apiBase = 'http://localhost:3000';

  // Fetch config and render widget
  fetch(apiBase + '/config/' + widgetId)
    .then(function(r) { return r.json(); })
    .then(function(config) {
      var container = document.createElement('div');
      container.id = 'fw-widget-' + widgetId;
      container.style.cssText = 'font-family:sans-serif;max-width:400px;margin:20px auto;padding:24px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,0.08);';

      container.innerHTML = \`
        <h3 style="margin:0 0 8px;color:#1e293b;">\${config.title}</h3>
        <p style="margin:0 0 16px;color:#64748b;font-size:14px;">\${config.description || ''}</p>
        <form id="fw-form-\${widgetId}">
          <input type="text" name="name" placeholder="Your name" style="width:100%;padding:8px;margin-bottom:8px;border:1px solid #cbd5e1;border-radius:4px;box-sizing:border-box;">
          <input type="email" name="email" placeholder="Your email *" required style="width:100%;padding:8px;margin-bottom:8px;border:1px solid #cbd5e1;border-radius:4px;box-sizing:border-box;">
          <textarea name="message" placeholder="Message" rows="3" style="width:100%;padding:8px;margin-bottom:8px;border:1px solid #cbd5e1;border-radius:4px;box-sizing:border-box;resize:vertical;"></textarea>
          <input type="text" name="honeypot" style="display:none;" tabindex="-1" autocomplete="off">
          <button type="submit" style="width:100%;padding:10px;background:#3b82f6;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:15px;">\${config.button_text}</button>
          <p id="fw-msg-\${widgetId}" style="margin:8px 0 0;font-size:13px;text-align:center;"></p>
        </form>
      \`;

      document.body.appendChild(container);

      document.getElementById('fw-form-' + widgetId).addEventListener('submit', function(e) {
        e.preventDefault();
        var form = e.target;
        var msgEl = document.getElementById('fw-msg-' + widgetId);
        var btn = form.querySelector('button');
        btn.disabled = true;
        btn.textContent = 'Sending...';

        fetch(apiBase + '/submissions/' + widgetId, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name.value,
            email: form.email.value,
            message: form.message.value,
            honeypot: form.honeypot.value
          })
        })
        .then(function(r) { return r.json(); })
        .then(function(data) {
          if (data.success) {
            msgEl.style.color = '#16a34a';
            msgEl.textContent = 'Thank you! Your submission was received.';
            form.reset();
          } else {
            msgEl.style.color = '#dc2626';
            msgEl.textContent = data.error || 'Something went wrong.';
          }
          btn.disabled = false;
          btn.textContent = config.button_text;
        })
        .catch(function() {
          msgEl.style.color = '#dc2626';
          msgEl.textContent = 'Network error. Please try again.';
          btn.disabled = false;
          btn.textContent = config.button_text;
        });
      });
    });
})();
`);
});

// GET /config/:widgetId — public config endpoint (cached)
router.get('/config/:widgetId', (req, res) => {
  const widget = db.prepare('SELECT * FROM widgets WHERE id = ? AND active = 1').get(req.params.widgetId);
  if (!widget) return res.status(404).json({ error: 'Widget not found' });

  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json({
    id: widget.id,
    title: widget.title,
    description: widget.description,
    button_text: widget.button_text,
    type: widget.type
  });
});

module.exports = router;