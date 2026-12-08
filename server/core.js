/* D-Forge · logika serwera (API).
   Moduł nie zależy od Express ani MongoDB: dostaje magazyn danych (store), wycenę (pricing)
   i funkcje kryptograficzne z zewnątrz. Dzięki temu te same reguły działają na produkcji
   i w testach. Wszystkie ceny, stany, limity kupieckie i uprawnienia są liczone TUTAJ,
   a nie w przeglądarce. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DFCore = factory();
})(this, function () {
  'use strict';
  const DAY = 864e5;
  const STAFF = ['admin', 'sales', 'warehouse'];
  const ADMIN_ME = { id: 'admin', role: 'admin', name: 'Administrator', email: '' };
  const SOURCES = ['google_ads', 'organic', 'direct', 'facebook', 'email', 'referral'];
  const ADMIN_COLS = ['products', 'users', 'companies', 'orders', 'threads', 'coupons', 'lists', 'subscribers'];
  const FILE_TYPES = /\.(pdf|xlsx?|csv|docx?|odt|ods|txt|jpe?g|png|webp|dwg|dxf|zip)$/i;
  const FILE_MAX = 5 * 1024 * 1024;
  const ADMIN_TTL = 12 * 3600e3;
  const USER_TTL = 30 * DAY;

  /* Tabela tras – ta sama dla Express i dla testów. */
  const ROUTES = [
    ['GET', '/api/state', 'state'],
    ['POST', '/api/auth/login', 'login'],
    ['POST', '/api/auth/logout', 'logout'],
    ['POST', '/api/auth/register', 'register'],
    ['POST', '/api/admin/login', 'adminLogin'],
    ['POST', '/api/account/password', 'password'],
    ['POST', '/api/b2b/apply', 'b2bApply'],
    ['POST', '/api/b2b/users', 'b2bAddUser'],
    ['POST', '/api/coupon', 'coupon'],
    ['POST', '/api/orders', 'placeOrder'],
    ['POST', '/api/orders/:id/pay', 'payDemo'],
    ['POST', '/api/sync', 'sync'],
    ['POST', '/api/log', 'log'],
    ['POST', '/api/track', 'track'],
    ['POST', '/api/newsletter', 'newsletter'],
    ['POST', '/api/files', 'upload'],
    ['GET', '/api/files/:id', 'download']
  ];

  const round2 = n => Math.round(n * 100) / 100;
  const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 200);
  const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim());
  const zipOk = z => /^\d{2}-\d{3}$/.test(String(z || '').trim());
  const idOk = id => typeof id === 'string' && /^[\w-]{1,64}$/.test(id);
  const clone = o => JSON.parse(JSON.stringify(o));
  const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function nipOk(nip) {
    const d = String(nip || '').replace(/\D/g, '');
    if (d.length !== 10) return false;
    const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
    return w.reduce((a, x, i) => a + x * +d[i], 0) % 11 === +d[9];
  }
  function fail(status, message) { const e = new Error(message); e.status = status; throw e; }

  function createCore(deps) {
    const store = deps.store, pricing = deps.pricing, cr = deps.crypto, env = deps.env || {};
    const S = store.data;
    const now = () => Date.now();

    /* ---------- prosty limiter prób (w pamięci) ---------- */
    const hits = new Map();
    function limit(key, max, windowMs) {
      const t = now();
      const a = (hits.get(key) || []).filter(x => x > t - windowMs);
      if (a.length >= max) { hits.set(key, a); return false; }
      a.push(t); hits.set(key, a);
      if (hits.size > 20000) hits.clear();
      return true;
    }

    const find = (col, id) => S[col].find(x => x.id === id);
    const userByEmail = e => { const m = String(e || '').trim().toLowerCase(); return S.users.find(u => u.email && u.email.toLowerCase() === m); };
    const uid = p => p + '_' + now().toString(36) + cr.token().replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
    function addLog(text, by) { store.addLog({ at: now(), by: by || 'system', text: str(text, 300) }); }

    /* ---------- sesje ---------- */
    function session(token) {
      if (!token) return null;
      const h = cr.hashToken(token);
      const s = store.sessions.get(h);
      if (!s) return null;
      if (s.exp < now()) { store.sessions.del(h); return null; }
      return { h, s };
    }
    function startSession(ctx, data, ttl) {
      const prev = ctx.sess;
      const guestOrders = ((prev && prev.guestOrders) || []).slice(-20);
      if (ctx.sid) store.sessions.del(ctx.sid);
      const token = cr.token();
      const sess = Object.assign({ createdAt: now(), exp: now() + ttl, guestOrders }, data);
      store.sessions.set(cr.hashToken(token), sess);
      return { token, sess, maxAge: ttl };
    }

    /* kto wysyła żądanie */
    function who(sess) {
      if (!sess) return { me: null };
      if (sess.admin && sess.uid === 'admin') return { me: ADMIN_ME, admin: true };
      const u = sess.uid ? find('users', sess.uid) : null;
      if (!u || u.blocked || STAFF.includes(u.role)) return { me: null };
      let company = null;
      if (u.role === 'b2b') {
        company = find('companies', u.company);
        if (!company || company.status !== 'active') return { me: null };
      }
      return { me: u, company };
    }

    /* ---------- co widzi klient ---------- */
    const pubUser = u => { const o = clone(u); delete o.passwordHash; delete o.password; delete o.newPassword; return o; };
    const staffCard = u => ({ id: u.id, role: u.role, name: u.name, email: u.email || '', phone: u.phone || '' });
    const colleague = u => ({ id: u.id, role: u.role, company: u.company, companyRole: u.companyRole, name: u.name, email: u.email, phone: u.phone || '', createdAt: u.createdAt, lastLogin: u.lastLogin });
    const custCompany = c => { const o = clone(c); delete o.notes; return o; };
    const custOrder = o => { const x = clone(o); delete x.internal; return x; };
    const custThread = t => { const x = clone(t); delete x.internal; return x; };
    const pubCoupon = k => ({ id: k.id, code: k.code, type: k.type, value: k.value, min: k.min, cat: k.cat, active: k.active, expires: k.expires, limit: k.limit, uses: k.uses });
    const trafficOut = () => {
      const o = {};
      Object.keys(S.traffic).forEach(k => { const d = S.traffic[k]; o[k] = Object.assign({}, d, { mobile: d.sessions ? (d.mobileN || 0) / d.sessions : 0 }); });
      return o;
    };

    function snapshot(sess, couponCode) {
      const w = who(sess);
      const base = {
        settings: S.settings, products: [], users: [], companies: [], orders: [], threads: [], coupons: [], lists: [],
        log: [], traffic: {}, views: {}, me: null, role: 'guest', paymentsDemo: env.PAYMENTS_DEMO !== false
      };
      if (w.admin) {
        return Object.assign(base, {
          me: ADMIN_ME, role: 'admin', products: S.products, users: S.users.map(pubUser), companies: S.companies,
          orders: S.orders, threads: S.threads, coupons: S.coupons, lists: S.lists, subscribers: S.subscribers, log: S.log.slice(0, 1000),
          traffic: trafficOut(), views: S.views
        });
      }
      base.products = S.products.filter(p => p.active !== false);
      const guestOrders = (sess && sess.guestOrders) || [];
      if (w.me) {
        const me = w.me, c = w.company;
        base.me = pubUser(me); base.role = me.role;
        base.users = [base.me];
        if (c) {
          S.users.filter(x => x.company === c.id && x.id !== me.id).forEach(x => base.users.push(colleague(x)));
          const m = c.manager ? find('users', c.manager) : null;
          if (m) base.users.push(staffCard(m));
          base.companies = [custCompany(c)];
          base.lists = S.lists.filter(l => l.companyId === c.id);
        }
        base.orders = S.orders.filter(o => o.userId === me.id || (c && o.companyId === c.id) || guestOrders.includes(o.id)).map(custOrder);
        base.threads = S.threads.filter(t => t.userId === me.id || (c && t.companyId === c.id)).map(custThread);
      } else {
        base.orders = S.orders.filter(o => guestOrders.includes(o.id)).map(custOrder);
      }
      if (couponCode) {
        const k = S.coupons.find(x => x.code === String(couponCode).trim().toUpperCase());
        if (k) base.coupons = [pubCoupon(k)];
      }
      return base;
    }
    const withState = (ctx, extra, sess) => Object.assign({ state: snapshot(sess === undefined ? ctx.sess : sess, ctx.query && ctx.query.coupon) }, extra || {});

    /* ---------- obsługa żądań ---------- */
    const H = {};

    H.state = ctx => ({ json: withState(ctx) });

    H.login = async ctx => {
      const b = ctx.body, email = str(b.email, 200).toLowerCase();
      if (!limit('login:' + ctx.ip, 30, 15 * 60e3) || !limit('login:' + email, 8, 15 * 60e3)) fail(429, 'Zbyt wiele prób logowania. Spróbuj ponownie za kilka minut.');
      const u = userByEmail(email);
      const ok = u && u.passwordHash && !STAFF.includes(u.role) && await cr.verifyPassword(String(b.password || ''), u.passwordHash);
      if (!ok) fail(401, 'Nieprawidłowy e-mail lub hasło.');
      if (u.blocked) fail(403, 'Konto jest zablokowane. Skontaktuj się z nami.');
      if (u.role === 'b2b') {
        const c = find('companies', u.company);
        if (!c || c.status === 'pending') fail(403, 'Konto firmowe czeka na weryfikację. Odezwiemy się w ciągu 1 dnia roboczego.');
        if (c.status !== 'active') fail(403, 'Konto firmowe jest nieaktywne. Skontaktuj się z nami.');
      }
      u.lastLogin = now(); store.put('users', u);
      const s = startSession(ctx, { uid: u.id }, USER_TTL);
      return { json: withState(ctx, null, s.sess), cookie: s.token, maxAge: s.maxAge };
    };

    H.logout = ctx => {
      if (ctx.sid) store.sessions.del(ctx.sid);
      return { json: withState(ctx, null, null), cookie: null };
    };

    H.register = async ctx => {
      const b = ctx.body;
      if (!limit('reg:' + ctx.ip, 10, 3600e3)) fail(429, 'Zbyt wiele prób. Spróbuj później.');
      const name = str(b.name, 120), email = str(b.email, 200).toLowerCase(), pw = String(b.password || '');
      if (!name) fail(400, 'Podaj imię i nazwisko.');
      if (!emailOk(email)) fail(400, 'Podaj poprawny adres e-mail.');
      if (pw.length < 8 || pw.length > 200) fail(400, 'Hasło musi mieć min. 8 znaków.');
      if (!b.terms) fail(400, 'Zaakceptuj regulamin.');
      if (userByEmail(email)) fail(409, 'Konto z tym adresem e-mail już istnieje.');
      const u = { id: uid('u'), role: 'customer', name, email, phone: str(b.phone, 40), passwordHash: await cr.hashPassword(pw), createdAt: now(), newsletter: !!b.newsletter, region: '', city: '' };
      store.put('users', u);
      addLog('Nowe konto klienta: ' + email);
      const s = startSession(ctx, { uid: u.id }, USER_TTL);
      return { json: withState(ctx, null, s.sess), cookie: s.token, maxAge: s.maxAge };
    };

    H.adminLogin = ctx => {
      if (!env.ADMIN_CODE) fail(503, 'Panel jest wyłączony: ustaw zmienną ADMIN_CODE na serwerze.');
      if (!limit('adm:' + ctx.ip, 8, 15 * 60e3)) fail(429, 'Zbyt wiele prób. Spróbuj ponownie za 15 minut.');
      if (!cr.safeEqual(String(ctx.body.code || ''), String(env.ADMIN_CODE))) {
        addLog('Nieudana próba logowania do panelu (IP ' + str(ctx.ip, 60) + ')');
        fail(401, 'Nieprawidłowy kod dostępu.');
      }
      addLog('Logowanie do panelu administracyjnego (IP ' + str(ctx.ip, 60) + ')', 'Administrator');
      const s = startSession(ctx, { uid: 'admin', admin: true }, ADMIN_TTL);
      return { json: withState(ctx, null, s.sess), cookie: s.token, maxAge: s.maxAge };
    };

    H.password = async ctx => {
      const w = who(ctx.sess);
      if (!w.me || w.admin) fail(401, 'Zaloguj się ponownie.');
      const b = ctx.body, pw = String(b.password || '');
      if (!limit('pw:' + w.me.id, 10, 3600e3)) fail(429, 'Zbyt wiele prób. Spróbuj później.');
      if (!await cr.verifyPassword(String(b.old || ''), w.me.passwordHash || '')) fail(400, 'Obecne hasło jest nieprawidłowe.');
      if (pw.length < 8 || pw.length > 200) fail(400, 'Nowe hasło musi mieć min. 8 znaków.');
      w.me.passwordHash = await cr.hashPassword(pw);
      store.put('users', w.me);
      return { json: { ok: true } };
    };

    H.b2bApply = async ctx => {
      const b = ctx.body;
      if (!limit('apply:' + ctx.ip, 5, 3600e3)) fail(429, 'Zbyt wiele wniosków. Spróbuj później.');
      const d = {
        name: str(b.name, 200), nip: String(b.nip || '').replace(/\D/g, ''), industry: str(b.industry, 80), street: str(b.street, 200), zip: str(b.zip, 10),
        city: str(b.city, 100), contact: str(b.contact, 120), phone: str(b.phone, 40), email: str(b.email, 200).toLowerCase(), volume: str(b.volume, 60), note: str(b.note, 2000)
      };
      if (!d.name || !d.street || !d.city || !d.contact || !d.phone) fail(400, 'Uzupełnij wymagane pola wniosku.');
      if (!nipOk(d.nip)) fail(400, 'Podaj poprawny NIP.');
      if (!zipOk(d.zip)) fail(400, 'Kod pocztowy w formacie 00-000.');
      if (!emailOk(d.email)) fail(400, 'Podaj poprawny adres e-mail.');
      const pw = String(b.password || '');
      if (pw.length < 8 || pw.length > 200) fail(400, 'Hasło musi mieć min. 8 znaków.');
      if (!b.rodo) fail(400, 'Zaakceptuj regulamin B2B i politykę prywatności.');
      if (userByEmail(d.email)) fail(409, 'Ten e-mail jest już zarejestrowany. Zaloguj się.');
      const id = uid('c');
      store.put('companies', Object.assign({}, d, {
        id, status: 'pending', createdAt: now(), note: d.note + (b.termin ? ' [wniosek o termin płatności]' : ''), group: 'A', limit: 0, terms: 14, manager: null,
        special: {}, notes: '', addresses: [{ id: 'a1', label: 'Siedziba', street: d.street, zip: d.zip, city: d.city }]
      }));
      store.put('users', { id: uid('u'), role: 'b2b', company: id, name: d.contact, email: d.email, phone: d.phone, passwordHash: await cr.hashPassword(pw), companyRole: 'owner', createdAt: now() });
      addLog('Nowy wniosek B2B: ' + d.name, d.email);
      return { json: { ok: true } };
    };

    H.b2bAddUser = async ctx => {
      const w = who(ctx.sess);
      if (!w.company) fail(401, 'Zaloguj się na konto firmowe.');
      if (w.me.companyRole !== 'owner') fail(403, 'Użytkowników dodaje administrator konta firmowego.');
      const b = ctx.body, name = str(b.name, 120), email = str(b.email, 200).toLowerCase(), pw = String(b.password || '');
      if (!name || !emailOk(email)) fail(400, 'Podaj imię i poprawny e-mail.');
      if (pw.length < 8 || pw.length > 200) fail(400, 'Hasło musi mieć min. 8 znaków.');
      if (userByEmail(email)) fail(409, 'Ten e-mail ma już konto.');
      if (S.users.filter(x => x.company === w.company.id).length >= 25) fail(400, 'Osiągnięto limit użytkowników konta.');
      store.put('users', { id: uid('u'), role: 'b2b', company: w.company.id, companyRole: 'buyer', name, email, phone: str(b.phone, 40), passwordHash: await cr.hashPassword(pw), createdAt: now() });
      addLog('Firma ' + w.company.name + ' dodała użytkownika ' + email, w.me.email);
      return { json: withState(ctx) };
    };

    H.coupon = ctx => {
      if (!limit('coupon:' + ctx.ip, 40, 10 * 60e3)) fail(429, 'Zbyt wiele prób. Spróbuj później.');
      const code = str(ctx.body.code, 40).toUpperCase();
      const k = code ? S.coupons.find(x => x.code === code) : null;
      return { json: { coupon: k ? pubCoupon(k) : null } };
    };

    function creditUsed(companyId) {
      return S.orders.filter(o => o.companyId === companyId && o.payment === 'termin' && !o.paid && o.status !== 'anulowane').reduce((a, o) => a + o.totals.gross, 0);
    }

    H.placeOrder = ctx => {
      const w = who(ctx.sess);
      const me = w.admin ? null : w.me, company = w.admin ? null : (w.company || null);
      if (!limit('order:' + ctx.ip, 30, 3600e3)) fail(429, 'Zbyt wiele zamówień z tego adresu. Skontaktuj się z nami.');
      const b = ctx.body, f = b.form || {};
      // pozycje koszyka
      const map = new Map();
      (Array.isArray(b.items) ? b.items : []).slice(0, 300).forEach(i => {
        const sku = str(i && i.sku, 80), qty = Math.floor(+(i && i.qty));
        if (sku && qty > 0 && qty <= 1e6) map.set(sku, (map.get(sku) || 0) + qty);
      });
      const items = Array.from(map, ([sku, qty]) => ({ sku, qty }));
      if (!items.length) fail(400, 'Koszyk jest pusty.');
      // dane klienta
      const form = {
        name: str(f.name, 120), company: str(f.company, 200), nip: String(f.nip || '').replace(/\D/g, ''), email: str(f.email, 200), phone: str(f.phone, 40),
        street: str(f.street, 200), zip: str(f.zip, 10), city: str(f.city, 100), region: str(f.region, 60), point: str(f.point, 40), notes: str(f.notes, 2000), po: str(f.po, 80)
      };
      if (!form.name || !form.phone || !form.street || !form.city) fail(400, 'Uzupełnij dane zamawiającego.');
      if (!emailOk(form.email)) fail(400, 'Podaj poprawny adres e-mail.');
      if (!zipOk(form.zip)) fail(400, 'Kod pocztowy w formacie 00-000.');
      const firm = !!company || f.kind === 'firm';
      if (firm && !company) { if (!form.company) fail(400, 'Podaj nazwę firmy.'); if (!nipOk(form.nip)) fail(400, 'Podaj poprawny NIP.'); }
      if (!firm) { form.company = ''; form.nip = ''; }
      if (!f.terms) fail(400, 'Zaakceptuj regulamin.');

      const sum = pricing.summary({ items, coupon: company ? '' : str(b.coupon, 40), company, shipping: str(f.shipping, 40), payment: str(f.payment, 40) });
      if (!sum.lines.length || sum.lines.length !== items.length) fail(409, 'Część produktów jest już niedostępna. Odśwież koszyk i spróbuj ponownie.');
      if (!sum.ship || sum.ship.id !== f.shipping) fail(400, 'Wybrana metoda dostawy jest niedostępna dla tego zamówienia.');
      const pay = S.settings.payments.find(p => p.id === f.payment && p.active && (!p.b2bOnly || company));
      if (!pay) fail(400, 'Wybierz dostępną metodę płatności.');
      if (sum.ship.id === 'inpost' && !form.point) fail(400, 'Wpisz kod paczkomatu.');
      if (pay.id === 'termin') {
        const free = company.limit - creditUsed(company.id);
        if (sum.total > free) fail(400, 'Zamówienie przekracza dostępny limit kupiecki (' + round2(Math.max(0, free)).toFixed(2).replace('.', ',') + ' zł). Wybierz inną płatność lub skontaktuj się z opiekunem.');
      }

      const n = store.bumpSeq(), t = now();
      const o = {
        id: 'o' + n, no: 'DF/' + new Date(t).getFullYear() + '/' + String(n).padStart(5, '0'), createdAt: t, channel: company ? 'b2b' : 'b2c', status: 'nowe',
        userId: me ? me.id : null, companyId: company ? company.id : null,
        customer: { name: company ? company.name : (form.company || form.name), person: form.name, email: form.email, phone: form.phone, nip: company ? company.nip : form.nip, street: form.street, zip: form.zip, city: form.city, region: form.region },
        items: sum.lines.map(l => ({ sku: l.sku, pid: l.p.id, name: l.p.name + ' ' + l.v.label, norm: l.p.norm, mat: l.p.matShort, qty: l.qty, unitNet: l.pr.net, cat: l.p.cat })),
        shipping: { id: sum.ship.id, name: sum.ship.name, cost: sum.ship.cost, point: form.point },
        payment: pay.id, coupon: sum.coupon ? sum.coupon.code : '', discount: sum.disc,
        totals: { net: sum.netAfter, vat: sum.vat, gross: sum.total },
        invoice: !!f.invoice || firm, notes: form.notes, source: SOURCES.includes(b.source) ? b.source : 'direct', poNumber: form.po,
        newsletter: !me && !!f.newsletter, history: [{ at: t, status: 'nowe', by: 'klient' }], paid: false
      };
      if (pay.id === 'termin') o.due = t + (company.terms || 14) * DAY;
      // stany magazynowe
      const touched = new Set();
      sum.lines.forEach(l => { l.v.stock = Math.max(0, (+l.v.stock || 0) - l.qty); touched.add(l.p); });
      touched.forEach(p => store.put('products', p));
      if (sum.coupon) { sum.coupon.uses = (sum.coupon.uses || 0) + 1; store.put('coupons', sum.coupon); }
      store.put('orders', o);
      addLog('Nowe zamówienie ' + o.no + ' (' + o.totals.gross.toFixed(2).replace('.', ',') + ' zł)', o.customer.email);

      const out = { json: { order: custOrder(o) } };
      // gość: zapamiętujemy numer zamówienia w sesji, żeby mógł zobaczyć potwierdzenie
      if (!me) {
        if (ctx.sess && !ctx.sess.admin) { ctx.sess.guestOrders = (ctx.sess.guestOrders || []).concat(o.id).slice(-20); store.sessions.set(ctx.sid, ctx.sess); }
        else if (!ctx.sess) { const s = startSession(ctx, { uid: null, guestOrders: [o.id] }, USER_TTL); s.sess.guestOrders = [o.id]; out.cookie = s.token; out.maxAge = s.maxAge; }
      }
      return out;
    };

    H.payDemo = ctx => {
      if (env.PAYMENTS_DEMO === false) fail(403, 'Płatności demo są wyłączone.');
      const w = who(ctx.sess);
      const o = find('orders', str(ctx.params.id, 64));
      const mine = o && ((w.me && !w.admin && (o.userId === w.me.id || (w.company && o.companyId === w.company.id))) || (ctx.sess && (ctx.sess.guestOrders || []).includes(o.id)));
      if (!mine) fail(404, 'Nie znaleziono zamówienia.');
      if (o.payment !== 'p24') fail(400, 'To zamówienie nie jest opłacane online.');
      if (!o.paid && o.status === 'nowe') {
        o.paid = true; o.status = 'oplacone';
        o.history.push({ at: now(), status: 'oplacone', by: 'Przelewy24 (tryb demo)' });
        store.put('orders', o);
        addLog('Opłacono zamówienie ' + o.no + ' (płatność demo)', o.customer.email);
      }
      return { json: { order: custOrder(o) } };
    };

    /* ---------- zapisy z panelu (synchronizacja zmian) ---------- */
    function checkSettings(s) {
      if (!s || typeof s !== 'object' || !s.shop || !Array.isArray(s.shipping) || !Array.isArray(s.payments) || !s.groups || !Array.isArray(s.tiers)) fail(400, 'Nieprawidłowe ustawienia.');
      s.vat = +s.vat || 0.23;
      return s;
    }

    async function adminChange(ch) {
      const col = ch.col, id = ch.id, doc = ch.doc;
      if (col === 'settings') { store.setSettings(checkSettings(doc)); addLog('Zmieniono ustawienia sklepu', 'Administrator'); return { col, id: 'settings', doc: S.settings }; }
      if (!ADMIN_COLS.includes(col) || !idOk(id)) fail(400, 'Nieprawidłowa zmiana.');
      if (doc === null) { store.del(col, id); return { col, id, doc: null }; }
      if (!doc || typeof doc !== 'object' || doc.id !== id) fail(400, 'Nieprawidłowy dokument.');
      if (col === 'users') {
        const prev = find('users', id);
        const x = clone(doc);
        delete x.password; delete x.passwordHash; delete x.newPassword;
        if (x.email) {
          x.email = str(x.email, 200).toLowerCase();
          if (S.users.some(o => o.id !== id && o.email && o.email.toLowerCase() === x.email)) fail(409, 'Ten adres e-mail ma już konto.');
        }
        if (prev && prev.passwordHash) x.passwordHash = prev.passwordHash;
        if (doc.newPassword) {
          const pw = String(doc.newPassword);
          if (pw.length < 8 || pw.length > 200) fail(400, 'Hasło musi mieć min. 8 znaków.');
          x.passwordHash = await cr.hashPassword(pw);
          addLog('Ustawiono nowe hasło dla ' + (x.email || x.id), 'Administrator');
        }
        store.put('users', x);
        return { col, id, doc: pubUser(x) };
      }
      if (col === 'products' && (!Array.isArray(doc.variants) || !doc.name)) fail(400, 'Produkt musi mieć nazwę i warianty.');
      store.put(col, doc);
      return { col, id, doc };
    }

    function sanitizeAddresses(list, prev) {
      const out = (Array.isArray(list) ? list : []).slice(0, 30).map(a => ({ id: idOk(a && a.id) ? a.id : uid('a'), label: str(a && a.label, 80) || 'Adres', street: str(a && a.street, 200), zip: str(a && a.zip, 10), city: str(a && a.city, 100) }))
        .filter(a => a.street && a.city && zipOk(a.zip));
      const main = (prev || []).find(a => a.id === 'a1');
      if (main && !out.some(a => a.id === 'a1')) out.unshift(main);
      return out;
    }

    function newThread(id, doc, w, ctx) {
      const types = w.company ? ['b2b', 'kontakt', 'wycena'] : ['kontakt', 'wycena'];
      const type = types.includes(doc.type) ? doc.type : 'kontakt';
      const m0 = (Array.isArray(doc.messages) && doc.messages[0]) || {};
      const text = str(m0.text, 5000);
      if (text.length < 2) fail(400, 'Wpisz treść wiadomości.');
      const from = doc.from || {};
      const name = w.me ? w.me.name : str(from.name, 120);
      const email = w.me ? w.me.email : str(from.email, 200);
      if (!name || !emailOk(email)) fail(400, 'Podaj imię i poprawny adres e-mail.');
      const t = now();
      const th = {
        id, type, companyId: w.company && type !== 'kontakt' ? w.company.id : null, userId: w.me ? w.me.id : null,
        subject: str(doc.subject, 200) || 'Wiadomość', topic: str(doc.topic, 100), order: str(doc.order, 60), urgent: !!doc.urgent,
        status: 'nowa', createdAt: t, readByClient: true,
        from: { name, email, phone: str(from.phone || (w.me && w.me.phone), 40), company: str(from.company || (w.company && w.company.name), 200) },
        messages: [{ by: 'client', name, at: t, text }]
      };
      if (doc.meta && typeof doc.meta === 'object') th.meta = { place: str(doc.meta.place, 200), when: str(doc.meta.when, 100) };
      const att = doc.attachment;
      if (att && typeof att === 'object' && idOk(att.id) && (w.me ? fileOwners.get(att.id) === w.me.id : fileOwners.get(att.id) === 'ip:' + ctx.ip)) {
        th.attachment = { id: att.id, name: str(att.name, 200), size: +att.size || 0 };
      }
      return th;
    }

    function userChange(ch, w, ctx) {
      const col = ch.col, id = ch.id, doc = ch.doc;
      if (!idOk(id)) fail(400, 'Nieprawidłowa zmiana.');
      const me = w.me, c = w.company;

      if (col === 'threads') {
        const ex = find('threads', id);
        if (!ex) {
          if (!doc) return null;
          if (!limit('thread:' + ctx.ip, 10, 3600e3)) fail(429, 'Wysłano zbyt wiele wiadomości. Spróbuj później lub zadzwoń do nas.');
          const th = newThread(id, doc, w, ctx);
          store.put('threads', th);
          addLog('Nowa wiadomość (' + th.type + '): ' + th.subject, th.from.email);
          return { col, id, doc: custThread(th) };
        }
        const owned = me && (ex.userId === me.id || (c && ex.companyId === c.id));
        if (!owned) fail(403, 'Brak dostępu do tej rozmowy.');
        if (!doc) fail(400, 'Rozmowy nie można usunąć.');
        let added = false;
        (Array.isArray(doc.messages) ? doc.messages.slice(ex.messages.length) : []).filter(m => m && m.by === 'client').slice(0, 5).forEach(m => {
          const text = str(m.text, 5000);
          if (text) { ex.messages.push({ by: 'client', name: me.name, at: now(), text }); added = true; }
        });
        if (added) ex.status = 'nowa';
        if (typeof doc.readByClient === 'boolean') ex.readByClient = doc.readByClient;
        store.put('threads', ex);
        return { col, id, doc: custThread(ex) };
      }

      if (!me) fail(401, 'Zaloguj się, aby zapisać zmiany.');

      if (col === 'users') {
        if (id !== me.id || !doc) fail(403, 'Brak uprawnień.');
        const email = str(doc.email || me.email, 200).toLowerCase();
        if (!emailOk(email)) fail(400, 'Podaj poprawny adres e-mail.');
        if (email !== String(me.email).toLowerCase() && userByEmail(email)) fail(409, 'Ten adres e-mail ma już konto.');
        me.email = email;
        if (doc.name !== undefined) me.name = str(doc.name, 120) || me.name;
        ['phone', 'city', 'region'].forEach(k => { if (doc[k] !== undefined) me[k] = str(doc[k], k === 'phone' ? 40 : 100); });
        if (doc.newsletter !== undefined) me.newsletter = !!doc.newsletter;
        store.put('users', me);
        return { col, id, doc: pubUser(me) };
      }

      if (col === 'companies') {
        if (!c || id !== c.id || !doc) fail(403, 'Brak uprawnień.');
        if (me.companyRole !== 'owner') fail(403, 'Adresy zmienia administrator konta firmowego.');
        c.addresses = sanitizeAddresses(doc.addresses, c.addresses);
        store.put('companies', c);
        return { col, id, doc: custCompany(c) };
      }

      if (col === 'lists') {
        if (!c) fail(403, 'Listy zakupowe są dostępne w panelu B2B.');
        const ex = find('lists', id);
        if (ex && ex.companyId !== c.id) fail(403, 'Brak uprawnień.');
        if (!doc) { if (ex) store.del('lists', id); return { col, id, doc: null }; }
        if (!ex && S.lists.filter(l => l.companyId === c.id).length >= 100) fail(400, 'Osiągnięto limit list zakupowych.');
        const l = {
          id, companyId: c.id, name: str(doc.name, 120) || 'Lista', createdAt: ex ? ex.createdAt : now(),
          items: (Array.isArray(doc.items) ? doc.items : []).slice(0, 500).map(i => ({ sku: str(i && i.sku, 80), qty: Math.max(1, Math.min(1e6, Math.floor(+(i && i.qty)) || 1)) })).filter(i => i.sku)
        };
        store.put('lists', l);
        return { col, id, doc: l };
      }
      fail(403, 'Brak uprawnień do zapisu.');
    }

    H.sync = async ctx => {
      const w = who(ctx.sess);
      const changes = Array.isArray(ctx.body.changes) ? ctx.body.changes : [];
      if (!w.admin) {
        if (changes.length > 50) fail(400, 'Zbyt wiele zmian naraz.');
        if (!limit('sync:' + ctx.ip, 120, 60e3)) fail(429, 'Zbyt wiele żądań. Spróbuj za chwilę.');
      }
      const docs = [], errors = [];
      for (const ch of changes.slice(0, 5000)) {
        try {
          const r = w.admin ? await adminChange(ch || {}) : userChange(ch || {}, w, ctx);
          if (r) docs.push(r);
        } catch (e) {
          if (!e.status) throw e;
          errors.push({ col: ch && ch.col, id: ch && ch.id, error: e.message });
        }
      }
      return { json: { docs, errors } };
    };

    H.log = ctx => {
      if (!who(ctx.sess).admin) fail(403, 'Brak uprawnień.');
      const text = str(ctx.body.text, 300);
      if (text) addLog(text, 'Administrator');
      return { json: { ok: true } };
    };

    H.track = ctx => {
      if (!limit('track:' + ctx.ip, 400, 10 * 60e3)) return { json: { ok: false } };
      const b = ctx.body, k = dayKey(now());
      if (b.t === 'session') {
        const src = SOURCES.includes(b.src) ? b.src : 'direct';
        store.trackDay(k, d => { d.sessions = (d.sessions || 0) + 1; d.src = d.src || {}; d.src[src] = (d.src[src] || 0) + 1; if (b.mobile) d.mobileN = (d.mobileN || 0) + 1; });
      } else if (b.t === 'pv') store.trackDay(k, d => { d.pv = (d.pv || 0) + 1; });
      else if (b.t === 'cart') store.trackDay(k, d => { d.carts = (d.carts || 0) + 1; });
      else if (b.t === 'view' && idOk(b.pid) && find('products', b.pid)) store.incView(b.pid);
      return { json: { ok: true } };
    };

    H.newsletter = ctx => {
      if (!limit('news:' + ctx.ip, 10, 3600e3)) fail(429, 'Zbyt wiele prób. Spróbuj później.');
      const email = str(ctx.body.email, 200).toLowerCase();
      if (!emailOk(email)) fail(400, 'Podaj poprawny adres e-mail.');
      if (!S.subscribers.some(x => x.email === email)) {
        store.put('subscribers', { id: uid('n'), email, createdAt: now(), source: 'stopka' });
        addLog('Zapis do newslettera: ' + email);
      }
      return { json: { ok: true } };
    };

    /* załączniki: zapisywane w bazie, pobrać może tylko administrator lub autor */
    const fileOwners = new Map(); // id pliku → właściciel (dla przypięcia do wiadomości w tej samej sesji)
    H.upload = async ctx => {
      const w = who(ctx.sess);
      if (!limit('upload:' + ctx.ip, 20, 3600e3)) fail(429, 'Zbyt wiele plików. Spróbuj później.');
      const b = ctx.body, name = str(b.name, 200), data = String(b.data || '');
      if (!name || !FILE_TYPES.test(name)) fail(400, 'Nieobsługiwany typ pliku. Dozwolone: PDF, Excel, CSV, Word, zdjęcia, DWG/DXF, ZIP.');
      if (!/^[A-Za-z0-9+/=]+$/.test(data)) fail(400, 'Nieprawidłowy plik.');
      const size = Math.floor(data.length * 3 / 4) - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
      if (size <= 0 || size > FILE_MAX) fail(400, 'Plik może mieć maksymalnie 5 MB.');
      const id = uid('f');
      const owner = w.me && !w.admin ? w.me.id : w.admin ? 'admin' : 'ip:' + ctx.ip;
      await store.saveFile({ id, name, type: str(b.type, 100) || 'application/octet-stream', size, data, owner, createdAt: now() });
      fileOwners.set(id, owner);
      if (fileOwners.size > 5000) fileOwners.clear();
      return { json: { file: { id, name, size } } };
    };
    H.download = async ctx => {
      const w = who(ctx.sess);
      const f = await store.getFile(str(ctx.params.id, 64));
      if (!f || !(w.admin || (w.me && f.owner === w.me.id))) fail(404, 'Nie znaleziono pliku.');
      return { file: { name: f.name, type: f.type, data: f.data } };
    };

    /* dopasowanie trasy */
    const compiled = ROUTES.map(([m, p, name]) => {
      const keys = [];
      const re = new RegExp('^' + p.replace(/\/:(\w+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '$');
      return { m, re, keys, name };
    });
    function match(method, path) {
      for (const r of compiled) {
        if (r.m !== method) continue;
        const mm = path.match(r.re);
        if (mm) { const params = {}; r.keys.forEach((k, i) => { params[k] = decodeURIComponent(mm[i + 1]); }); return { name: r.name, params }; }
      }
      return null;
    }

    /** Wywołanie API: ctx = { method, path, token, body, query, ip }. Zwraca { status, json, cookie?, maxAge? }. */
    async function handle(req) {
      const m = match(req.method, req.path);
      if (!m) return { status: 404, json: { error: 'Nie znaleziono.' } };
      const ses = session(req.token);
      const ctx = { sess: ses ? ses.s : null, sid: ses ? ses.h : null, body: req.body && typeof req.body === 'object' ? req.body : {}, query: req.query || {}, params: m.params, ip: req.ip || '0' };
      try {
        const r = await H[m.name](ctx);
        return Object.assign({ status: 200 }, r);
      } catch (e) {
        if (e.status) return { status: e.status, json: { error: e.message } };
        throw e;
      }
    }

    return { handle, snapshot, session, ROUTES };
  }

  return { createCore, ROUTES, dayKey, nipOk };
});
