const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'platform.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS tenants (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    api_key TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS widgets (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('signup', 'contact', 'cta')),
    title TEXT NOT NULL,
    description TEXT,
    button_text TEXT NOT NULL DEFAULT 'Submit',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    widget_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    name TEXT,
    email TEXT,
    message TEXT,
    ip_address TEXT,
    country TEXT,
    city TEXT,
    geo_provider TEXT,
    spam_blocked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (widget_id) REFERENCES widgets(id)
  );

  CREATE INDEX IF NOT EXISTS idx_widgets_tenant ON widgets(tenant_id);
  CREATE INDEX IF NOT EXISTS idx_submissions_widget ON submissions(widget_id);
  CREATE INDEX IF NOT EXISTS idx_submissions_tenant ON submissions(tenant_id);
`);

module.exports = db;