/* D-Forge · serwer HTTP (Express): API, sklep i panel administracyjny pod /admin. */
'use strict';
process.env.TZ = process.env.TZ || 'Europe/Warsaw';

const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const express = require('express');
const { createStore } = require('./store');
const { createPricing } = require('./pricing');
const { createCore } = require('./core');
const seed = require('./seed');

const PUB = path.join(__dirname, '..', 'public');
const PORT = +process.env.PORT || 3000;
const COOKIE = 'df_sid';
const scrypt = promisify(crypto.scrypt);
const sha = s => crypto.createHash('sha256').update(String(s)).digest();

const cryptoHelpers = {
  async hashPassword(pw) {
    const salt = crypto.randomBytes(16);
    const key = await scrypt(String(pw), salt, 64);
    return 'scrypt$' + salt.toString('base64') + '$' + key.toString('base64');
  },
  async verifyPassword(pw, stored) {
    const [alg, salt, key] = String(stored || '').split('$');
    if (alg !== 'scrypt' || !salt || !key) return false;
    const k = await scrypt(String(pw), Buffer.from(salt, 'base64'), 64);
    const ref = Buffer.from(key, 'base64');
    return ref.length === k.length && crypto.timingSafeEqual(k, ref);
  },
  token: () => crypto.randomBytes(32).toString('base64url'),
  hashToken: t => crypto.createHash('sha256').update(String(t)).digest('hex'),
  safeEqual: (a, b) => crypto.timingSafeEqual(sha(a), sha(b))
};

function readCookie(req) {
  const h = req.headers.cookie || '';
  const m = h.split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='));
  return m ? decodeURIComponent(m.slice(COOKIE.length + 1)) : '';
}
function setCookie(req, res, value, maxAgeMs) {
  const parts = [COOKIE + '=' + (value ? encodeURIComponent(value) : ''), 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (req.secure) parts.push('Secure');
  parts.push(value ? 'Max-Age=' + Math.floor((maxAgeMs || 0) / 1000) : 'Max-Age=0');
  res.setHeader('Set-Cookie', parts.join('; '));
}

const CSP = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:", "img-src 'self' data: blob:", "connect-src 'self'",
  "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"
].join('; ');

(async () => {
  const mongoUrl = process.env.MONGO_URL || process.env.MONGODB_URI || process.env.DATABASE_URL || '';
  if (!mongoUrl && process.env.NODE_ENV === 'production') console.warn('[uwaga] Brak MONGO_URL – dane zapisują się do pliku i znikną przy ponownym wdrożeniu!');
  const store = await createStore({ mongoUrl, dbName: process.env.MONGO_DB || 'dforge', file: path.join(__dirname, '..', 'data', 'dev-db.json') });
  const pricing = createPricing(store);
  seed.ensure(store, pricing);
  if (!process.env.ADMIN_CODE) console.warn('[uwaga] Brak zmiennej ADMIN_CODE – logowanie do panelu /admin jest wyłączone.');
  else if (process.env.ADMIN_CODE.length < 12) console.warn('[uwaga] ADMIN_CODE jest krótki – użyj min. 12 losowych znaków.');
  const core = createCore({
    store, pricing, crypto: cryptoHelpers,
    env: { ADMIN_CODE: process.env.ADMIN_CODE || '', PAYMENTS_DEMO: process.env.PAYMENTS_DEMO !== 'false' }
  });

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', CSP);
    if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
    next();
  });

  app.get('/healthz', (req, res) => res.json({ ok: true }));

  // API
  const reviver = (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype' ? undefined : v);
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET' && !String(req.headers['content-type'] || '').includes('application/json')) return res.status(415).json({ error: 'Wymagany JSON.' });
    next();
  });
  app.use('/api', express.json({ limit: '10mb', reviver }));
  app.all('/api/*', async (req, res) => {
    try {
      const r = await core.handle({ method: req.method, path: req.path.replace(/\/+$/, ''), token: readCookie(req), body: req.body, query: req.query, ip: req.ip });
      if (r.cookie !== undefined) setCookie(req, res, r.cookie, r.maxAge);
      if (r.file) {
        const safe = r.file.name.replace(/[^\w.\-]+/g, '_');
        res.setHeader('Content-Type', /^[\w.+-]+\/[\w.+-]+$/.test(r.file.type) ? r.file.type : 'application/octet-stream');
        res.setHeader('Content-Disposition', 'attachment; filename="' + safe + '"; filename*=UTF-8\'\'' + encodeURIComponent(r.file.name));
        return res.status(200).send(Buffer.from(r.file.data, 'base64'));
      }
      res.status(r.status || 200).json(r.json);
    } catch (e) {
      console.error('[api]', req.method, req.path, e);
      res.status(500).json({ error: 'Błąd serwera. Spróbuj ponownie za chwilę.' });
    }
  });
  app.use('/api', (err, req, res, next) => { // np. zbyt duże lub niepoprawne body
    res.status(err.status || 400).json({ error: err.type === 'entity.too.large' ? 'Zbyt duże żądanie.' : 'Nieprawidłowe żądanie.' });
  });

  // panel administracyjny – tylko pod /admin
  const noStore = res => res.setHeader('Cache-Control', 'no-store');
  app.get('/admin', (req, res) => { noStore(res); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); res.sendFile(path.join(PUB, 'admin.html')); });
  app.get('/admin/', (req, res) => res.redirect(301, '/admin'));
  app.get('/admin.html', (req, res) => res.status(404).sendFile(path.join(PUB, 'index.html')));
  app.get('/robots.txt', (req, res) => res.type('text/plain').send('User-agent: *\nDisallow: /admin\nDisallow: /api/\n'));

  // sklep (pliki statyczne)
  app.use(express.static(PUB, {
    index: 'index.html',
    setHeaders(res, file) {
      if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
      else res.setHeader('Cache-Control', 'public, max-age=604800');
    }
  }));
  app.use((req, res) => res.status(404).sendFile(path.join(PUB, 'index.html')));

  const server = app.listen(PORT, '0.0.0.0', () => console.log('[http] D-Forge działa na porcie ' + PORT));
  const stop = async sig => {
    console.log('[http] ' + sig + ' – zamykanie…');
    server.close();
    try { await store.close(); } catch (e) { console.error(e); }
    process.exit(0);
  };
  process.on('SIGTERM', () => stop('SIGTERM'));
  process.on('SIGINT', () => stop('SIGINT'));
})().catch(e => {
  console.error('[start] Nie udało się uruchomić serwera:', e);
  process.exit(1);
});
