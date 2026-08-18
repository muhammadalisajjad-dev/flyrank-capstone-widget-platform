const db = require('./db');

function requireAuth(req, res, next) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey) {
    return res.status(401).json({ error: 'API key required. Pass X-Api-Key header.' });
  }

  const tenant = db.prepare('SELECT * FROM tenants WHERE api_key = ?').get(apiKey);
  if (!tenant) {
    return res.status(401).json({ error: 'Invalid API key.' });
  }

  req.tenant = tenant;
  next();
}

module.exports = { requireAuth };