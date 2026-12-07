/* D-Forge · logika sklepu: logowanie, ceny (detal / B2B), koszyk, zamówienia, routing. */

/* ---------------- logowanie ---------------- */
DF.auth = (function () {
  const KEY = 'dforge_session';
  const api = {
    user() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); return s ? DF.db.find('users', s.uid) || null : null; }
      catch (e) { return null; }
    },
    login(email, password) {
      const u = DF.db.list('users').find(x => x.email.toLowerCase() === String(email).trim().toLowerCase());
      if (!u || u.password !== password) return { error: 'Nieprawidłowy e-mail lub hasło.' };
      if (u.role === 'b2b') {
        const c = DF.db.find('companies', u.company);
        if (!c || c.status !== 'active') return { error: 'Konto firmowe czeka na weryfikację. Odezwiemy się w ciągu 1 dnia roboczego.' };
      }
      if (u.blocked) return { error: 'Konto jest zablokowane. Skontaktuj się z nami.' };
      localStorage.setItem(KEY, JSON.stringify({ uid: u.id, at: Date.now() }));
      DF.db.update('users', u.id, { lastLogin: Date.now() });
      window.dispatchEvent(new Event('df:auth'));
      return { user: u };
    },
    logout() { localStorage.removeItem(KEY); window.dispatchEvent(new Event('df:auth')); },
    register(d) {
      if (DF.db.list('users').some(x => x.email.toLowerCase() === d.email.toLowerCase())) return { error: 'Konto z tym adresem e-mail już istnieje.' };
      const u = { id: DF.u.uid('u'), role: 'customer', name: d.name, email: d.email, phone: d.phone || '', password: d.password, createdAt: Date.now(), newsletter: !!d.newsletter, region: '', city: '' };
      DF.db.insert('users', u);
      DF.db.log('Nowe konto klienta: ' + u.email);
      return api.login(d.email, d.password);
    },
    company() {
      const u = api.user();
      if (!u || u.role !== 'b2b') return null;
      const c = DF.db.find('companies', u.company);
      return c && c.status === 'active' ? c : null;
    },
    isStaff() { const u = api.user(); return !!u && ['admin', 'sales', 'warehouse'].includes(u.role); }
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
  place(form) {
    const user = DF.auth.user();
    const company = DF.auth.company();
    const sum = DF.cart.summary(company, { shipping: form.shipping, payment: form.payment });
    if (!sum.lines.length) return { error: 'Koszyk jest pusty.' };
    if (form.payment === 'termin') {
      if (!company) return { error: 'Płatność z odroczonym terminem jest dostępna tylko dla firm B2B.' };
      const free = company.limit - DF.price.creditUsed(company.id);
      if (sum.total > free) return { error: 'Zamówienie przekracza dostępny limit kupiecki (' + DF.u.money(free) + '). Wybierz inną płatność lub skontaktuj się z opiekunem.' };
    }
    const { id, no } = DF.db.nextOrderNo();
    const now = Date.now();
    const o = {
      id, no, createdAt: now, channel: company ? 'b2b' : 'b2c', status: form.payment === 'p24' ? 'oplacone' : 'nowe',
      userId: user ? user.id : null, companyId: company ? company.id : null,
      customer: {
        name: form.company || form.name, person: form.name, email: form.email, phone: form.phone, nip: form.nip || '',
        street: form.street, zip: form.zip, city: form.city, region: form.region || ''
      },
      items: sum.lines.map(l => ({ sku: l.sku, pid: l.p.id, name: l.p.name + ' ' + l.v.label, norm: l.p.norm, mat: l.p.matShort, qty: l.qty, unitNet: l.pr.net, cat: l.p.cat })),
      shipping: { id: sum.ship.id, name: sum.ship.name, cost: sum.ship.cost, point: form.point || '' },
      payment: form.payment, coupon: sum.coupon ? sum.coupon.code : '', discount: sum.disc,
      totals: { net: sum.netAfter, vat: sum.vat, gross: sum.total },
      invoice: !!form.invoice || !!company, notes: form.notes || '', source: 'direct', poNumber: form.po || '',
      history: [{ at: now, status: 'nowe', by: 'klient' }], paid: form.payment === 'p24'
    };
    if (o.status === 'oplacone') o.history.push({ at: now + 1000, status: 'oplacone', by: 'Przelewy24' });
    if (form.payment === 'termin') o.due = now + company.terms * 864e5;
    // stany magazynowe
    sum.lines.forEach(l => { l.v.stock = Math.max(0, l.v.stock - l.qty); });
    if (sum.coupon) sum.coupon.uses++;
    DF.db.insert('orders', o);
    DF.db.log('Nowe zamówienie ' + no + ' (' + DF.u.money(o.totals.gross) + ')', o.customer.email);
    DF.cart.clear(); DF.cart.setCoupon('');
    return { order: o };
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
    start() { window.addEventListener('hashchange', api.resolve); api.resolve(); }
  };
  return api;
})();
