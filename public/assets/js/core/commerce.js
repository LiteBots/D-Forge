/* D-Forge · logika sklepu: logowanie, ceny (detal / B2B), koszyk, zamówienia, routing. */

/* ---------------- logowanie (sesja w ciasteczku HttpOnly ustawianym przez serwer) ---------------- */
DF.auth = (function () {
  async function call(url, body) {
    try {
      const j = await DF.db.http('POST', url, body || {});
      if (j.state) DF.db.setState(j.state);
      window.dispatchEvent(new Event('df:auth'));
      return j;
    } catch (e) { return { error: e.message }; }
  }
  const api = {
    user() {
      const s = DF.db.state;
      if (!s || !s.me) return null;
      return DF.db.find('users', s.me.id) || s.me;
    },
    async login(email, password) { const j = await call('/api/auth/login', { email, password }); return j.error ? j : { user: api.user() }; },
    async adminLogin(code) { const j = await call('/api/admin/login', { code }); return j.error ? j : { user: api.user() }; },
    async logout() { await call('/api/auth/logout', {}); },
    async register(d) { const j = await call('/api/auth/register', d); return j.error ? j : { user: api.user() }; },
    company() {
      const u = api.user();
      if (!u || u.role !== 'b2b') return null;
      const c = DF.db.find('companies', u.company);
      return c && c.status === 'active' ? c : null;
    },
    isStaff() { const u = api.user(); return !!u && u.role === 'admin'; }
  };
  return api;
})();

/* ---------------- ceny ---------------- */
DF.price = (function () {
  const api = {
    tierDisc(qty) { return DF.db.settings.tiers.reduce((d, t) => qty >= t.min ? t.d : d, 0); },
    /** Cena jednostkowa wariantu dla danej ilości i klienta. Zwraca netto, brutto i informację o rabacie. */
    unit(v, qty, company) {
      const vat = DF.db.settings.vat;
      const list = v.price;
      let net, src = 'list';
      if (company && company.special && company.special[v.sku]) { net = company.special[v.sku]; src = 'contract'; }
      else {
        const g = company ? DF.db.settings.groups[company.group].disc : 0;
        net = list * (1 - g) * (1 - api.tierDisc(qty || 1));
        if (g) src = 'group';
      }
      net = Math.round(net * 10000) / 10000;
      return { net, gross: net * (1 + vat), list, listGross: list * (1 + vat), disc: 1 - net / list, src };
    },
    /** Kwota do pokazania klientowi: firmy widzą netto, klienci detaliczni brutto. */
    show(p, company) { return company ? DF.u.money(p.net) + ' <small>netto</small>' : DF.u.money(p.gross) + ' <small>brutto</small>'; },
    creditUsed(companyId) {
      return DF.db.list('orders').filter(o => o.companyId === companyId && o.payment === 'termin' && !o.paid && o.status !== 'anulowane')
        .reduce((a, o) => a + o.totals.gross, 0);
    }
  };
  return api;
})();

/* ---------------- koszyk ---------------- */
DF.cart = (function () {
  const KEY = 'dforge_cart';
  const raw = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const put = a => { localStorage.setItem(KEY, JSON.stringify(a)); window.dispatchEvent(new Event('df:cart')); };

  const api = {
    raw,
    count() { return raw().length; },
    add(sku, qty) {
      const a = raw(); const x = a.find(i => i.sku === sku);
      if (x) x.qty += qty; else a.push({ sku, qty });
      put(a);
      // analityka: pierwszy produkt w koszyku w tej wizycie
      try { if (typeof sessionStorage !== 'undefined' && !sessionStorage.getItem('df_cart_t')) { sessionStorage.setItem('df_cart_t', '1'); DF.db.track({ t: 'cart' }); } } catch (e) { /* bez znaczenia */ }
    },
    /** Sprawdza kod na serwerze i zapamiętuje go w koszyku. */
    async applyCoupon(code) {
      code = String(code || '').trim().toUpperCase();
      if (code && DF.db.role !== 'admin') {
        try {
          const j = await DF.db.http('POST', '/api/coupon', { code });
          const list = DF.db.list('coupons');
          const i = list.findIndex(c => c.code === code);
          if (i >= 0) list.splice(i, 1);
          if (j.coupon) list.push(j.coupon);
        } catch (e) { DF.u.toast(e.message, 'err'); }
      }
      api.setCoupon(code);
    },
    set(sku, qty) { const a = raw(); const x = a.find(i => i.sku === sku); if (x) { x.qty = Math.max(1, qty | 0); put(a); } },
    remove(sku) { put(raw().filter(i => i.sku !== sku)); },
    clear() { put([]); },
    setCoupon(code) { localStorage.setItem(KEY + '_coupon', code || ''); window.dispatchEvent(new Event('df:cart')); },
    coupon() { return localStorage.getItem(KEY + '_coupon') || ''; },
    lines(company) {
      return raw().map(i => {
        const f = DF.db.variant(i.sku);
        if (!f) return null;
        const pr = DF.price.unit(f.v, i.qty, company);
        return { sku: i.sku, qty: i.qty, p: f.p, v: f.v, pr, lineNet: pr.net * i.qty, lineGross: pr.gross * i.qty, short: f.v.stock < i.qty };
      }).filter(Boolean);
    },
    /** Pełne podsumowanie koszyka: wartości, rabat z kodu, dostępne metody dostawy i koszt. */
    summary(company, opts) {
      opts = opts || {};
      const s = DF.db.settings, vat = s.vat, r2 = DF.db.round2;
      const lines = api.lines(company);
      const net = lines.reduce((a, l) => a + l.lineNet, 0);
      const weight = lines.reduce((a, l) => a + l.v.weight * l.qty, 0);
      let disc = 0, coupon = null, couponErr = '';
      const code = (opts.coupon != null ? opts.coupon : api.coupon()).trim().toUpperCase();
      if (code) {
        coupon = DF.db.list('coupons').find(c => c.code === code);
        if (!coupon || !coupon.active || (coupon.expires && coupon.expires < Date.now()) || (coupon.limit && coupon.uses >= coupon.limit)) { couponErr = 'Kod jest nieważny lub wygasł.'; coupon = null; }
        else if (company) { couponErr = 'Kody rabatowe nie łączą się z cenami B2B.'; coupon = null; }
        else if (net * (1 + vat) < coupon.min) { couponErr = 'Kod działa od ' + DF.u.money(coupon.min) + ' brutto.'; coupon = null; }
        else if (coupon.type === 'pct') {
          const base = lines.filter(l => !coupon.cat || l.p.cat === coupon.cat).reduce((a, l) => a + l.lineNet, 0);
          disc = base * coupon.value / 100;
        }
      }
      const netAfter = net - disc;
      const goodsGross = netAfter * (1 + vat);
      const freeShip = coupon && coupon.type === 'ship' || (company ? netAfter >= s.freeShippingB2B : goodsGross >= s.freeShipping);
      const methods = s.shipping.filter(m => m.active && weight <= m.maxKg).map(m => Object.assign({}, m, { cost: m.price === 0 || (freeShip && m.id !== 'paleta') ? 0 : m.price }));
      const ship = methods.find(m => m.id === opts.shipping) || methods[0];
      const pay = s.payments.find(p => p.id === opts.payment);
      const fee = pay ? pay.fee : 0;
      return {
        lines, net: r2(net), disc: r2(disc), netAfter: r2(netAfter), vat: r2(netAfter * vat), goodsGross: r2(goodsGross),
        weight, methods, ship, fee, coupon, couponErr, code,
        freeLeft: company ? Math.max(0, s.freeShippingB2B - netAfter) : Math.max(0, s.freeShipping - goodsGross),
        total: r2(goodsGross + (ship ? ship.cost : 0) + fee)
      };
    }
  };
  return api;
})();

/* ---------------- składanie zamówienia ---------------- */
DF.orders = {
  /** Zamówienie liczy i zapisuje serwer (ceny, rabaty, limit kupiecki, stany) – przeglądarka wysyła tylko koszyk i dane. */
  async place(form) {
    try {
      let source = 'direct';
      try { source = sessionStorage.getItem('df_src') || 'direct'; } catch (e) { /* bez znaczenia */ }
      const j = await DF.db.http('POST', '/api/orders', { form, items: DF.cart.raw(), coupon: DF.auth.company() ? '' : DF.cart.coupon(), source });
      DF.cart.clear(); DF.cart.setCoupon('');
      await DF.db.boot();
      return { order: DF.db.find('orders', j.order.id) || j.order };
    } catch (e) { return { error: e.message }; }
  },
  /** Płatność w trybie demo (symulacja bramki Przelewy24). */
  async pay(id) {
    try { await DF.db.http('POST', '/api/orders/' + encodeURIComponent(id) + '/pay', {}); await DF.db.boot(); return {}; }
    catch (e) { return { error: e.message }; }
  },
  creditInfo(company) {
    const used = DF.price.creditUsed(company.id);
    return { used, free: Math.max(0, company.limit - used), pct: company.limit ? Math.min(1, used / company.limit) : 0 };
  }
};

/* ---------------- routing (adresy z #) ---------------- */
DF.router = (function () {
  const routes = [];
  let notFound = null, before = null;
  const api = {
    current: { path: '/', params: {}, query: {} },
    on(pattern, fn) {
      const keys = [];
      const re = new RegExp('^' + pattern.replace(/\/:(\w+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
      routes.push({ re, keys, fn });
      return api;
    },
    notFound(fn) { notFound = fn; return api; },
    before(fn) { before = fn; return api; },
    go(path) { location.hash = '#' + path; },
    href(path) { return '#' + path; },
    resolve() {
      const [rawPath, qs] = (location.hash.slice(1) || '/').split('?');
      const path = decodeURIComponent(rawPath) || '/';
      const query = {};
      new URLSearchParams(qs || '').forEach((v, k) => { query[k] = v; });
      for (const r of routes) {
        const m = path.match(r.re);
        if (m) {
          const params = {};
          r.keys.forEach((k, i) => { params[k] = m[i + 1]; });
          api.current = { path, params, query };
          if (before && before(api.current) === false) return;
          r.fn(params, query);
          return;
        }
      }
      api.current = { path, params: {}, query };
      if (before) before(api.current);
      if (notFound) notFound();
    },
    start() {
      // przy zmianie strony dociągamy świeże dane (np. odpowiedź opiekuna, nowy status zamówienia)
      window.addEventListener('hashchange', () => { (DF.db.fresh ? DF.db.fresh() : Promise.resolve()).then(api.resolve); });
      api.resolve();
    }
  };
  return api;
})();
