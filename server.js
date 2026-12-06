const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3000);
const DATA = path.join(__dirname, 'service-usage.json');
const PUBLIC = path.join(__dirname, 'public');
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function readRows() {
  const rows = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  const seen = new Set();
  return rows.map(row => ({ ...row, service: String(row.service || '').trim().toLowerCase() }))
    .filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.service && Number.isFinite(row.requests) && Number.isFinite(row.errors) && Number.isFinite(row.cost_usd))
    .filter(row => { const key = JSON.stringify(row); if (seen.has(key)) return false; seen.add(key); return true; });
}

function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/usage') {
    const rows = readRows();
    const service = (url.searchParams.get('service') || 'all').toLowerCase();
    const from = url.searchParams.get('from') || '';
    const to = url.searchParams.get('to') || '';
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const filtered = rows.filter(row => (service === 'all' || row.service === service) && (!from || row.date >= from) && (!to || row.date <= to) && (!q || row.service.includes(q) || row.region.toLowerCase().includes(q)));
    const services = [...new Set(rows.map(r => r.service))].sort();
    const dates = rows.map(r => r.date).sort();
    res.writeHead(200, { 'content-type': mime['.json'], 'cache-control': 'no-store' });
    res.end(JSON.stringify({ rows: filtered, services, minDate: dates[0], maxDate: dates.at(-1), totalRows: rows.length }));
    return;
  }
  const requested = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const file = path.resolve(PUBLIC, requested);
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
}

if (require.main === module) http.createServer(handler).listen(PORT, () => console.log(`Service briefing running at http://localhost:${PORT}`));

module.exports = { readRows, handler };
