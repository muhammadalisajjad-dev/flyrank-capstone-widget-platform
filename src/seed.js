require('dotenv').config();
const db = require('./db');
const { v4: uuidv4 } = require('uuid');

console.log('Seeding demo data...');

// Check if already seeded
const existing = db.prepare('SELECT COUNT(*) as count FROM widgets').get();
if (existing.count > 0) {
  console.log('Already seeded. Delete platform.db to reseed.');
  process.exit(0);
}

const tenant = db.prepare('SELECT * FROM tenants LIMIT 1').get();
if (!tenant) {
  console.log('No tenant found. Run server.js first to create demo tenant.');
  process.exit(1);
}

// Create 3 widgets
const widgets = [
  { name: 'Contact Form', type: 'contact', title: 'Get in Touch', description: 'We love hearing from you', button_text: 'Send Message' },
  { name: 'Newsletter Signup', type: 'signup', title: 'Stay Updated', description: 'Get the latest news in your inbox', button_text: 'Subscribe' },
  { name: 'CTA Banner', type: 'cta', title: 'Get Started Today', description: 'Join thousands of happy customers', button_text: 'Get Started' }
];

const widgetIds = [];
for (const w of widgets) {
  const id = uuidv4();
  widgetIds.push(id);
  db.prepare(`
    INSERT INTO widgets (id, tenant_id, name, type, title, description, button_text)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenant.id, w.name, w.type, w.title, w.description, w.button_text);
  console.log(`Created widget: ${w.name} (${id})`);
}

// Create sample submissions
const sampleSubmissions = [
  { name: 'Alice Johnson', email: 'alice@example.com', message: 'Hello, I have a question about your service.', country: 'United States', city: 'New York' },
  { name: 'Bob Smith', email: 'bob@example.com', message: 'Please add me to your newsletter.', country: 'United Kingdom', city: 'London' },
  { name: 'Sara Ahmed', email: 'sara@example.com', message: 'Great product! How do I upgrade?', country: 'Pakistan', city: 'Islamabad' },
  { name: 'Carlos Rivera', email: 'carlos@example.com', message: null, country: 'Spain', city: 'Madrid' },
  { name: 'Yuki Tanaka', email: 'yuki@example.com', message: 'Interested in enterprise plan.', country: 'Japan', city: 'Tokyo' },
];

for (let i = 0; i < sampleSubmissions.length; i++) {
  const s = sampleSubmissions[i];
  const id = uuidv4();
  const widgetId = widgetIds[i % widgetIds.length];
  db.prepare(`
    INSERT INTO submissions (id, widget_id, tenant_id, name, email, message, ip_address, country, city, geo_provider)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, widgetId, tenant.id, s.name, s.email, s.message, '1.2.3.4', s.country, s.city, 'ip-api.com');
}

console.log(`Created ${sampleSubmissions.length} sample submissions`);
console.log('Seed complete.');
console.log(`\nYour API Key: ${tenant.api_key}`);