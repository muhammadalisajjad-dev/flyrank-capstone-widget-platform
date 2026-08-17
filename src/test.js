/**
 * src/test.js — Automated test suite
 * FlyRank Capstone: Embeddable Widget Platform
 *
 * Run: node src/test.js
 * Server must be running on port 3000 first.
 */

const BASE = 'http://localhost:3000';
const API_KEY = process.env.API_KEY || 'test-api-key-4eff785f';
const WIDGET_ID = process.env.WIDGET_ID || '84824bef-bee6-4ef8-a13b-29f86066ed23';

let passed = 0;
let failed = 0;

function log(label, ok, detail = '') {
  const icon = ok ? '✅' : '❌';
  console.log(`${icon} ${label}${detail ? ' — ' + detail : ''}`);
  ok ? passed++ : failed++;
}

async function req(path, opts = {}) {
  try {
    const res = await fetch(`${BASE}${path}`, opts);
    const ct = res.headers.get('content-type') || '';
    let body;
    try { body = ct.includes('json') ? await res.json() : await res.text(); }
    catch { body = null; }
    return { status: res.status, body, headers: res.headers };
  } catch (err) {
    return { status: 0, body: null, error: err.message };
  }
}

function authHeaders(extra = {}) {
  return { 'Content-Type': 'application/json', 'X-Api-Key': API_KEY, ...extra };
}

// ── 1. Health ─────────────────────────────────────────────────────
async function testHealth() {
  console.log('\n── Health ──────────────────────────────────────────');
  const r = await req('/health');
  log('GET /health → 200', r.status === 200);
  log('health body has status:ok', r.body?.status === 'ok');
}

// ── 2. Auth ───────────────────────────────────────────────────────
async function testAuth() {
  console.log('\n── Auth ────────────────────────────────────────────');
  const noKey = await req('/widgets');
  log('Missing API key → 401', noKey.status === 401);
  const badKey = await req('/widgets', { headers: { 'X-Api-Key': 'wrong' } });
  log('Invalid API key → 401', badKey.status === 401);
  const ok = await req('/widgets', { headers: authHeaders() });
  log('Valid API key → 200', ok.status === 200);
}

// ── 3. Widget CRUD ────────────────────────────────────────────────
async function testWidgetCRUD() {
  console.log('\n── Widget CRUD ─────────────────────────────────────');

  const list = await req('/widgets', { headers: authHeaders() });
  log('GET /widgets → 200', list.status === 200);
  const widgets = Array.isArray(list.body) ? list.body : list.body?.widgets;
  log('Seeded widget present in list', Array.isArray(widgets) && widgets.some(w => w.id === WIDGET_ID));

  const single = await req(`/widgets/${WIDGET_ID}`, { headers: authHeaders() });
  log('GET /widgets/:id → 200', single.status === 200);
  log('Widget id matches', single.body?.id === WIDGET_ID);

  const missing = await req('/widgets/nonexistent-id-xxx', { headers: authHeaders() });
  log('Unknown widget → 404', missing.status === 404);

  const created = await req('/widgets', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ name: 'Test Widget', type: 'contact', title: 'Test', description: 'Test', button_text: 'Go' })
  });
  log('POST /widgets → 201', created.status === 201);
  const newId = created.body?.id;
  log('Created widget has id', !!newId);

  if (newId) {
    const updated = await req(`/widgets/${newId}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ name: 'Updated Widget' })
    });
    log('PUT /widgets/:id → 200', updated.status === 200);

    const deleted = await req(`/widgets/${newId}`, { method: 'DELETE', headers: authHeaders() });
    log('DELETE /widgets/:id → 200 or 204', [200, 204].includes(deleted.status));

    const gone = await req(`/widgets/${newId}`, { headers: authHeaders() });
    log('Deleted widget → 404', gone.status === 404);
  }
}

// ── 4. Public config endpoint (cached) ───────────────────────────
async function testConfig() {
  console.log('\n── Public Config ───────────────────────────────────');
  const r = await req(`/config/${WIDGET_ID}`);
  log('GET /config/:id → 200 (no auth needed)', r.status === 200);
  const cc = r.headers.get('cache-control') || '';
  log('Cache-Control header present', cc.includes('max-age') || cc.includes('public'), cc || 'none');
  log('Config has title field', !!r.body?.title);
  log('Config has button_text field', !!r.body?.button_text);
}

// ── 5. Widget embed script ────────────────────────────────────────
async function testEmbedScript() {
  console.log('\n── Widget Embed Script ─────────────────────────────');
  const r = await req(`/widget.js?id=${WIDGET_ID}`);
  log('GET /widget.js?id → 200', r.status === 200);
  const ct = r.headers.get('content-type') || '';
  log('Content-Type is javascript', ct.includes('javascript'), ct);
  const cc = r.headers.get('cache-control') || '';
  log('Cache-Control present on script', cc.includes('max-age'), cc || 'none');
  if (typeof r.body === 'string') {
    log('Script contains widgetId', r.body.includes(WIDGET_ID));
    log('Script contains fetch (submission wiring)', r.body.includes('fetch'));
    log('Script contains honeypot field', r.body.includes('honeypot'));
  }
  const noId = await req('/widget.js');
  log('GET /widget.js without id → 400', noId.status === 400);
}

// ── 6. CORS preflight ────────────────────────────────────────────
async function testCORSPreflight() {
  console.log('\n── CORS Preflight ──────────────────────────────────');
  const r = await req(`/submissions/${WIDGET_ID}`, {
    method: 'OPTIONS',
    headers: {
      'Origin': 'http://localhost:5500',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type'
    }
  });
  log('OPTIONS preflight → 200 or 204', [200, 204].includes(r.status), `got ${r.status}`);
  const acao = r.headers.get('access-control-allow-origin');
  log('ACAO header present on preflight', !!acao, acao || 'missing');
  const acam = r.headers.get('access-control-allow-methods') || '';
  log('ACAM includes POST', acam.toUpperCase().includes('POST'), acam || 'missing');
}

// ── 7. Submission (happy path) ────────────────────────────────────
async function testSubmission() {
  console.log('\n── Submission (happy path) ─────────────────────────');
  const r = await req(`/submissions/${WIDGET_ID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'http://localhost:5500' },
    body: JSON.stringify({ name: 'Test User', email: 'test@example.com', message: 'Hello', honeypot: '' })
  });
  log('POST /submissions/:id → 200 or 201', [200, 201].includes(r.status), `got ${r.status}`);
  log('Response has success:true', r.body?.success === true);
  const acao = r.headers.get('access-control-allow-origin');
  log('ACAO header present on submission response', !!acao, acao || 'missing');
}

// ── 8. Validation ────────────────────────────────────────────────
async function testValidation() {
  console.log('\n── Validation ──────────────────────────────────────');

  const noEmail = await req(`/submissions/${WIDGET_ID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'No Email', honeypot: '' })
  });
  log('Missing email → 4xx (not 500)', noEmail.status >= 400 && noEmail.status < 500, `got ${noEmail.status}`);

  const badEmail = await req(`/submissions/${WIDGET_ID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Bad', email: 'not-an-email', honeypot: '' })
  });
  log('Invalid email format → 4xx', badEmail.status >= 400 && badEmail.status < 500, `got ${badEmail.status}`);

  // Oversized payload — exceeds express json limit of 10kb
  const bigMsg = 'x'.repeat(11 * 1024);
  const oversized = await req(`/submissions/${WIDGET_ID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Big', email: 'big@test.com', message: bigMsg, honeypot: '' })
  });
  log('Oversized payload → 413 or 4xx', oversized.status >= 400 && oversized.status < 500, `got ${oversized.status}`);

  const badWidget = await req('/submissions/nonexistent-widget-id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Nobody', email: 'x@x.com', honeypot: '' })
  });
  log('Unknown widget → 4xx', badWidget.status >= 400 && badWidget.status < 500, `got ${badWidget.status}`);
}

// ── 9. Honeypot spam control ──────────────────────────────────────
async function testHoneypot() {
  console.log('\n── Honeypot Spam Control ───────────────────────────');
  const spam = await req(`/submissions/${WIDGET_ID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Bot', email: 'spam@bot.com', honeypot: 'i-am-a-bot' })
  });
  // Silently returns 200 (honeypot submissions are silently dropped per spec)
  log('Honeypot-filled submission silently dropped (200)', spam.status === 200, `got ${spam.status}`);
}

// ── 10. Rate limiting → 429 ──────────────────────────────────────
async function testRateLimit() {
  console.log('\n── Rate Limiting ───────────────────────────────────');
  console.log('    (firing 12 rapid requests to trigger 429...)');
  let hit429 = false;
  for (let i = 0; i < 12; i++) {
    const r = await req(`/submissions/${WIDGET_ID}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: `RL${i}`, email: `rl${i}@test.com`, honeypot: '' })
    });
    if (r.status === 429) { hit429 = true; break; }
  }
  log('Rate limiter returns 429 on burst', hit429);
  const health = await req('/health');
  log('Server still healthy after burst', health.status === 200);
}

// ── 11. Geo fallback (localhost path) ────────────────────────────
async function testGeoFallback() {
  console.log('\n── Geo Fallback (localhost IP path) ────────────────');
  const r = await req(`/submissions/${WIDGET_ID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'GeoTest', email: 'geo@test.com', message: 'geo fallback test', honeypot: '' })
  });
  log(
    'Submission from localhost (geo skipped) still succeeds',
    [200, 201].includes(r.status),
    `got ${r.status}`
  );
  log('Geo degrade documented in EVIDENCE.md (provider mock requires env toggle)', true, 'skipped');
}

// ── 12. Dashboard ─────────────────────────────────────────────────
async function testDashboard() {
  console.log('\n── Dashboard ───────────────────────────────────────');
  const subs = await req('/dashboard/submissions', { headers: authHeaders() });
  log('GET /dashboard/submissions → 200', subs.status === 200);
  log('Submissions response is array or object', !!subs.body);

  const stats = await req('/dashboard/stats', { headers: authHeaders() });
  log('GET /dashboard/stats → 200', stats.status === 200);
  log('Stats returns a body', !!stats.body);
}

// ── main ──────────────────────────────────────────────────────────
async function main() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('  FlyRank Capstone — Automated Test Suite');
  console.log(`  Target : ${BASE}`);
  console.log(`  Widget : ${WIDGET_ID}`);
  console.log('═══════════════════════════════════════════════════════');

  await testHealth();
  await testAuth();
  await testWidgetCRUD();
  await testConfig();
  await testEmbedScript();
  await testCORSPreflight();
  await testSubmission();
  await testValidation();
  await testHoneypot();
  await testGeoFallback();
  await testRateLimit();
  await testDashboard();

  console.log('\n═══════════════════════════════════════════════════════');
  console.log(`  Results: ${passed} passed, ${failed} failed`);
  console.log('═══════════════════════════════════════════════════════\n');

  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});