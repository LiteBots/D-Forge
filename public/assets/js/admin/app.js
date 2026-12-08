/* D-Forge · panel administratora: układ, logowanie, uprawnienia, pulpit i analityka. */
DF.admin = (function () {
  const u = DF.u, esc = u.esc, I = u.icon;
  const DAY = 864e5;

  const NAV = [
    ['Sprzedaż', [['/', 'home', 'Pulpit'], ['/zamowienia', 'box', 'Zamówienia', 'orders'], ['/analityka', 'chart', 'Analityka'], ['/rabaty', 'percent', 'Kody rabatowe']]],
    ['Katalog', [['/produkty', 'grid', 'Produkty'], ['/magazyn', 'layers', 'Magazyn', 'stock']]],
    ['Klienci', [['/klienci', 'user', 'Klienci detaliczni'], ['/b2b', 'building', 'Firmy B2B', 'apps'], ['/wiadomosci', 'msg', 'Wiadomości', 'msgs']]],
    ['System', [['/uzytkownicy', 'users', 'Użytkownicy i role'], ['/ustawienia', 'settings', 'Ustawienia'], ['/dziennik', 'doc', 'Dziennik zdarzeń']]]
  ];
  // uprawnienia ról
  const ACCESS = {
    admin: () => true,
    sales: p => !['/uzytkownicy', '/ustawienia'].includes(p),
    warehouse: p => ['/', '/zamowienia', '/produkty', '/magazyn'].includes(p)
  };
  const ROLES = { admin: 'Administrator', sales: 'Handlowiec', warehouse: 'Magazyn', b2b: 'Klient B2B', customer: 'Klient' };
  const SOURCES = { google_ads: 'Google Ads', organic: 'Google (bezpłatne)', direct: 'Wejścia bezpośrednie', facebook: 'Facebook / Instagram', email: 'Newsletter', referral: 'Strony polecające' };

  const valid = o => o.status !== 'anulowane' && o.status !== 'zwrot';
  const inRange = (o, a, b) => o.createdAt >= a && o.createdAt < b;

  function counts() {
    const s = DF.db.state;
    return {
      orders: s.orders.filter(o => o.status === 'nowe' || o.status === 'oplacone').length,
      stock: s.products.reduce((a, p) => a + p.variants.filter(v => v.stock < 50).length, 0),
      apps: s.companies.filter(c => c.status === 'pending').length,
      msgs: s.threads.filter(t => t.status === 'nowa').length
    };
  }

  function shell(path, title, sub, actions, body) {
    const user = DF.auth.user();
    const can = ACCESS[user.role] || (() => false);
    const n = counts();
    const base = '/' + (path.split('/')[1] || '');
    document.getElementById('app').innerHTML = `<div class="adm">
      <aside class="adm-side" data-side>
        <a href="/admin#/" class="logo"><svg><use href="#i-logo"/></svg><span>D-Forge<small>panel administracyjny</small></span></a>
        ${NAV.map(([g, items]) => {
          const vis = items.filter(([p]) => can(p));
          return vis.length ? `<div class="grp">${g}</div>` + vis.map(([p, ic, t, k]) => `<a href="#${p}" class="${base === p ? 'on' : ''}">${I(ic)}${t}${k && n[k] ? `<span class="n">${n[k]}</span>` : ''}</a>`).join('') : '';
        }).join('')}
        <div class="foot"><a href="/" target="_blank">${I('globe')}Zobacz sklep</a><a href="#/" data-logout>${I('logout')}Wyloguj</a></div>
      </aside>
      <div class="adm-main">
        ${DF.db.state.paymentsDemo ? '<div class="demo-ribbon">Płatności online działają w trybie testowym (symulacja Przelewy24) – zamówienia i dane są prawdziwe.</div>' : ''}
        <div class="adm-top">
          <button class="icon-btn burger" data-burger aria-label="Menu">${I('menu')}</button>
          <div class="search grow"><form data-gs><input placeholder="Szukaj zamówienia, klienta, produktu, SKU…" name="q" aria-label="Szukaj w panelu"><button class="btn sm dark">${I('search')}</button></form></div>
          <div class="who"><span class="avatar sm">${esc(user.name.split(' ').map(x => x[0]).join('').slice(0, 2))}</span><span><b>${esc(user.name)}</b><span class="muted">${ROLES[user.role]}</span></span></div>
        </div>
        <div class="adm-body">
          <div class="adm-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="row wrap">${actions || ''}</div></div>
          <div data-view>${body}</div>
        </div>
      </div></div>`;
    document.title = title.replace(/<[^>]+>/g, '') + ' · Panel D-Forge';
    const app = document.getElementById('app');
    app.querySelector('[data-logout]').onclick = async e => { e.preventDefault(); await DF.auth.logout(); location.hash = '#/'; render(); };
    // menu boczne na telefonie: wysuwane z przyciemnionym tłem, zamykane po wyborze pozycji lub klawiszem Esc
    const side = app.querySelector('[data-side]');
    let scrim = document.querySelector('.scrim');
    if (!scrim) { scrim = document.createElement('div'); scrim.className = 'scrim'; document.body.appendChild(scrim); }
    const setSide = on => { side.classList.toggle('open', on); document.body.classList.toggle('side-open', on); };
    document.body.classList.remove('side-open');
    app.querySelector('[data-burger]').onclick = () => setSide(!side.classList.contains('open'));
    scrim.onclick = () => setSide(false);
    side.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setSide(false)));
    document.onkeydown = e => { if (e.key === 'Escape') setSide(false); };
    app.querySelector('[data-gs]').onsubmit = e => { e.preventDefault(); location.hash = '#/szukaj?q=' + encodeURIComponent(e.target.q.value.trim()); };
    app.querySelectorAll('tr[data-href]').forEach(tr => tr.addEventListener('click', e => { if (!e.target.closest('button,a,input,select,label')) location.hash = tr.dataset.href; }));
    window.scrollTo(0, 0);
    return app.querySelector('[data-view]');
  }

  function loginScreen(msg) {
    document.title = 'Panel D-Forge';
    document.getElementById('app').innerHTML = `<div class="login-adm"><form class="card pad-lg" data-l novalidate>
      <a class="logo" style="margin-bottom:18px"><svg style="width:36px;height:36px"><use href="#i-logo"/></svg>D-Forge · panel</a>
      <h1 class="h3">Panel administracyjny</h1>
      ${msg ? `<div class="notice err mb small">${I('alert')}<div>${esc(msg)}</div></div>` : ''}
      <div class="stack"><label class="field">Kod dostępu<input type="password" name="code" required autocomplete="current-password" autofocus></label>
      <button class="btn lg block">Wejdź</button></div>
      <p class="small center mt"><a class="link" href="/">← Wróć do sklepu</a></p></form></div>`;
    const f = document.querySelector('[data-l]');
    f.onsubmit = async e => {
      e.preventDefault();
      const code = f.code.value;
      if (!code) return;
      f.querySelector('button').disabled = true;
      const r = await DF.auth.adminLogin(code);
      if (r.error) return loginScreen(r.error);
      render();
    };
  }

  /* ---------------- routing ---------------- */
  const routes = [];
  function on(pattern, fn) { const keys = []; routes.push({ re: new RegExp('^' + pattern.replace(/\/:(\w+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$'), keys, fn }); }
  function render() {
    const user = DF.auth.user();
    if (!user || !DF.auth.isStaff()) return loginScreen('');
    const [rp, qs] = (location.hash.slice(1) || '/').split('?');
    const path = decodeURIComponent(rp) || '/';
    const q = {}; new URLSearchParams(qs || '').forEach((v, k) => { q[k] = v; });
    const base = '/' + (path.split('/')[1] || '');
    if (base !== '/szukaj' && !(ACCESS[user.role] || (() => false))(base)) {
      return shell(path, 'Brak dostępu', '', '', `<div class="card empty">${I('lock')}<h3>Twoja rola (${ROLES[user.role]}) nie ma dostępu do tej sekcji.</h3><a class="btn" href="#/">Wróć do pulpitu</a></div>`);
    }
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) { const p = {}; r.keys.forEach((k, i) => { p[k] = m[i + 1]; }); return r.fn(p, q, path); }
    }
    shell(path, 'Nie znaleziono', '', '', '<div class="card empty">Ta strona nie istnieje.</div>');
  }

  /* ---------------- pomocnicze statystyki ---------------- */
  function series(orders, days, end, pick) {
    const out = [];
    const start = startOfDay(end) - (days - 1) * DAY;
    for (let i = 0; i < days; i++) out.push(0);
    orders.forEach(o => { const i = Math.floor((o.createdAt - start) / DAY); if (i >= 0 && i < days) out[i] += pick(o); });
    return out;
  }
  function startOfDay(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dayLabels(days, end) {
    const start = startOfDay(end) - (days - 1) * DAY;
    return Array.from({ length: days }, (_, i) => new Date(start + i * DAY));
  }
  const delta = (cur, prev, inverse) => {
    if (!prev) return '';
    const d = (cur - prev) / prev;
    const good = inverse ? d < 0 : d >= 0;
    return `<div class="d ${good ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${u.pct(Math.abs(d))} <span class="muted" style="font-weight:600">vs poprzedni okres</span></div>`;
  };
  const statusTag = s => `<span class="tag ${DF.db.STATUSES[s].cls}">${DF.db.STATUSES[s].name}</span>`;
  const period = (q, base) => `<div class="period">${[[7, '7 dni'], [30, '30 dni'], [90, '90 dni']].map(([d, t]) => `<a href="#${base}?d=${d}" class="${(+q.d || 30) === d ? 'on' : ''}">${t}</a>`).join('')}</div>`;

  /* ---------------- pulpit ---------------- */
  on('/', (p, q, path) => {
    const s = DF.db.state;
    const days = +q.d || 30;
    const now = Date.now();
    const from = startOfDay(now) - (days - 1) * DAY, prevFrom = from - days * DAY;
    const cur = s.orders.filter(o => o.createdAt >= from && valid(o));
    const prev = s.orders.filter(o => inRange(o, prevFrom, from) && valid(o));
    const rev = a => a.reduce((x, o) => x + o.totals.gross, 0);
    const sess = (a, b) => Object.entries(s.traffic).filter(([k]) => { const t = new Date(k).getTime(); return t >= startOfDay(a) && t < b; }).reduce((x, [, v]) => x + v.sessions, 0);
    const sNow = sess(from, now + DAY), sPrev = sess(prevFrom, from);
    const b2cNow = cur.filter(o => o.channel === 'b2c').length, b2cPrev = prev.filter(o => o.channel === 'b2c').length;
    const newCust = s.users.filter(x => ['customer', 'b2b'].includes(x.role) && x.createdAt >= from).length;
    const newCustPrev = s.users.filter(x => ['customer', 'b2b'].includes(x.role) && inRange(x, prevFrom, from)).length;
    const b2bShare = rev(cur.filter(o => o.channel === 'b2b')) / (rev(cur) || 1);
    const revSeries = series(cur, days, now, o => o.totals.gross);
    const n = counts();
    const overdue = s.orders.map(DF.invoice.of).filter(i => i && i.state === 'overdue');
    const byStatus = {};
    s.orders.filter(o => o.createdAt >= from).forEach(o => { byStatus[o.status] = (byStatus[o.status] || 0) + 1; });
    const prodRev = {};
    cur.forEach(o => o.items.forEach(i => { const pr = DF.db.product(i.pid); const k = pr ? pr.name + ' ' + pr.matShort : i.name; prodRev[k] = (prodRev[k] || 0) + i.unitNet * i.qty; }));
    const top = Object.entries(prodRev).sort((a, b) => b[1] - a[1]).slice(0, 7);
    const recent = s.orders.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
    const labels = dayLabels(days, now);

    const v = shell(path, 'Pulpit', `Dzień dobry! Oto sprzedaż z ostatnich ${days} dni.`, period(q, '/'), `
      <div class="alerts">
        <a class="alert" href="#/zamowienia?status=do_realizacji"><span class="ai a">${I('box')}</span><span><b>${n.orders}</b>zamówień do realizacji</span></a>
        <a class="alert" href="#/magazyn"><span class="ai w">${I('layers')}</span><span><b>${n.stock}</b>wariantów z niskim stanem</span></a>
        <a class="alert" href="#/b2b?tab=wnioski"><span class="ai o">${I('building')}</span><span><b>${n.apps}</b>wniosków B2B do akceptacji</span></a>
        <a class="alert" href="#/wiadomosci?status=nowa"><span class="ai r">${I('msg')}</span><span><b>${n.msgs}</b>wiadomości bez odpowiedzi</span></a>
      </div>
      <div class="kpis six">
        <div class="kpi"><div class="k">Przychód brutto</div><div class="v">${u.money(rev(cur)).replace(/,\d\d /, ' ')}</div>${delta(rev(cur), rev(prev))}<div style="margin-top:8px">${DF.chart.spark(revSeries)}</div></div>
        <div class="kpi"><div class="k">Zamówienia</div><div class="v">${u.num(cur.length)}</div>${delta(cur.length, prev.length)}<div style="margin-top:8px">${DF.chart.spark(series(cur, days, now, () => 1))}</div></div>
        <div class="kpi"><div class="k">Średnia wartość zamówienia</div><div class="v">${u.money(rev(cur) / (cur.length || 1))}</div>${delta(rev(cur) / (cur.length || 1), rev(prev) / (prev.length || 1))}</div>
        <div class="kpi"><div class="k">Konwersja sklepu (B2C)</div><div class="v">${u.pct(b2cNow / (sNow || 1), 2)}</div>${delta(b2cNow / (sNow || 1), b2cPrev / (sPrev || 1))}<div class="d muted">${u.num(sNow)} sesji</div></div>
        <div class="kpi"><div class="k">Nowi klienci</div><div class="v">${u.num(newCust)}</div>${delta(newCust, newCustPrev)}</div>
        <div class="kpi"><div class="k">Udział B2B w przychodzie</div><div class="v">${u.pct(b2bShare)}</div><div class="d muted">${u.money(rev(cur.filter(o => o.channel === 'b2b')))}</div></div>
      </div>
      <div class="g-2-1 mt">
        <div class="card"><div class="card-h"><h3>Przychód brutto dziennie</h3><span class="small muted">sklep (B2C) i firmy (B2B)</span></div><div class="card-b"><div data-c1></div></div></div>
        <div class="card"><div class="card-h"><h3>Zamówienia wg statusu</h3></div><div class="card-b"><div data-c2></div></div></div>
      </div>
      <div class="g-2-1 mt">
        <div class="card"><div class="card-h"><h3>Ostatnie zamówienia</h3><a class="link small" href="#/zamowienia">Wszystkie →</a></div><div class="card-b table-wrap">
          <table class="t"><thead><tr><th>Numer</th><th>Klient</th><th>Kanał</th><th>Status</th><th class="r">Kwota</th><th>Data</th></tr></thead>
          <tbody>${recent.map(o => `<tr class="click" data-href="#/zamowienia/${o.id}"><td><b>${esc(o.no)}</b></td><td>${esc(o.customer.name)}</td><td><span class="tag ${o.channel === 'b2b' ? 'dark' : ''}">${o.channel.toUpperCase()}</span></td><td>${statusTag(o.status)}</td><td class="r"><b>${u.money(o.totals.gross)}</b></td><td class="small muted">${u.ago(o.createdAt)}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="card"><div class="card-h"><h3>Najlepiej sprzedające się</h3><span class="small muted">przychód netto</span></div><div class="card-b"><div data-c3></div></div></div>
      </div>
      ${overdue.length ? `<div class="card mt"><div class="card-h"><h3>Faktury B2B po terminie</h3><span class="tag r">${overdue.length}</span></div><div class="card-b table-wrap"><table class="t"><thead><tr><th>Faktura</th><th>Firma</th><th>Termin</th><th class="r">Kwota</th><th></th></tr></thead><tbody>
        ${overdue.slice(0, 6).map(i => `<tr><td><b>${esc(i.no)}</b></td><td>${esc(i.order.customer.name)}</td><td class="red">${u.date(i.due)} (${Math.floor((Date.now() - i.due) / DAY)} dni)</td><td class="r"><b>${u.money(i.amount)}</b></td><td class="r"><a class="btn sm line" href="#/zamowienia/${i.order.id}">Otwórz</a></td></tr>`).join('')}</tbody></table></div></div>` : ''}`);

    const fmtD = d => d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
    DF.chart.line(v.querySelector('[data-c1]'), {
      labels: labels.map(fmtD), tipLabels: labels.map(d => d.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })),
      series: [{ name: 'Sklep (B2C)', values: series(cur.filter(o => o.channel === 'b2c'), days, now, o => o.totals.gross) }, { name: 'Firmy (B2B)', values: series(cur.filter(o => o.channel === 'b2b'), days, now, o => o.totals.gross) }],
      fmt: u.money, height: 270
    });
    const ST = DF.db.STATUSES;
    const stColors = { nowe: 'var(--s1)', oplacone: 'var(--s3)', w_realizacji: 'var(--s4)', wyslane: 'var(--s2)', dostarczone: 'var(--s6)', anulowane: '#9aa2ad', zwrot: 'var(--s5)' };
    DF.chart.donut(v.querySelector('[data-c2]'), { items: Object.keys(ST).filter(k => byStatus[k]).map(k => ({ label: ST[k].name, value: byStatus[k], color: stColors[k] })), centerLabel: 'zamówień' });
    DF.chart.hbars(v.querySelector('[data-c3]'), { items: top.map(([l, val]) => ({ label: l, value: val })), fmt: u.money });
  });

  /* ---------------- analityka ---------------- */
  on('/analityka', (p, q, path) => {
    const s = DF.db.state;
    const days = +q.d || 30;
    const now = Date.now();
    const from = startOfDay(now) - (days - 1) * DAY;
    const tr = Object.entries(s.traffic).filter(([k]) => new Date(k).getTime() >= from).sort();
    const sessions = tr.reduce((a, [, v]) => a + v.sessions, 0);
    const carts = tr.reduce((a, [, v]) => a + v.carts, 0);
    const mobile = tr.reduce((a, [, v]) => a + v.sessions * v.mobile, 0) / (sessions || 1);
    const ord = s.orders.filter(o => o.createdAt >= from);
    const val = ord.filter(valid);
    const b2c = val.filter(o => o.channel === 'b2c');
    const revenue = val.reduce((a, o) => a + o.totals.gross, 0);
    const bySrc = {};
    tr.forEach(([, v]) => Object.entries(v.src).forEach(([k, n]) => { bySrc[k] = (bySrc[k] || 0) + n; }));
    const srcOrders = {}, srcRev = {};
    b2c.forEach(o => { srcOrders[o.source] = (srcOrders[o.source] || 0) + 1; srcRev[o.source] = (srcRev[o.source] || 0) + o.totals.gross; });
    const catRev = {}, regRev = {};
    val.forEach(o => {
      o.items.forEach(i => { catRev[i.cat] = (catRev[i.cat] || 0) + i.unitNet * i.qty; });
      const r = o.customer.region || o.customer.city || 'nieznane'; regRev[r] = (regRev[r] || 0) + o.totals.gross;
    });
    const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
    val.forEach(o => { const d = new Date(o.createdAt); heat[(d.getDay() + 6) % 7][d.getHours()]++; });
    const months = [];
    const nd = new Date();
    for (let i = 4; i >= 0; i--) {
      const a = new Date(nd.getFullYear(), nd.getMonth() - i, 1).getTime(), b = new Date(nd.getFullYear(), nd.getMonth() - i + 1, 1).getTime();
      const mo = s.orders.filter(o => inRange(o, a, b) && valid(o));
      months.push({ label: new Date(a).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' }), b2c: mo.filter(o => o.channel === 'b2c').reduce((x, o) => x + o.totals.gross, 0), b2b: mo.filter(o => o.channel === 'b2b').reduce((x, o) => x + o.totals.gross, 0), n: mo.length });
    }
    const views = Object.entries(s.views).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const adsSess = bySrc.google_ads || 0, adsRev = srcRev.google_ads || 0;
    const labels = tr.map(([k]) => new Date(k));

    const v = shell(path, 'Analityka', 'Ruch na stronie, źródła klientów, konwersja i sprzedaż. W wersji produkcyjnej dane z Google Analytics 4 i Google Ads.', period(q, '/analityka'), `
      <div class="kpis six">
        <div class="kpi"><div class="k">Sesje</div><div class="v">${u.num(sessions)}</div><div class="d muted">${u.num(sessions / (tr.length || 1))} dziennie</div></div>
        <div class="kpi"><div class="k">Konwersja (B2C)</div><div class="v">${u.pct(b2c.length / (sessions || 1), 2)}</div><div class="d muted">${b2c.length} zamówień</div></div>
        <div class="kpi"><div class="k">Przychód / sesja</div><div class="v">${u.money(b2c.reduce((a, o) => a + o.totals.gross, 0) / (sessions || 1))}</div></div>
        <div class="kpi"><div class="k">Porzucone koszyki</div><div class="v">${u.pct(1 - b2c.length / (carts || 1))}</div><div class="d muted">${u.num(carts)} koszyków</div></div>
        <div class="kpi"><div class="k">Ruch z telefonów</div><div class="v">${u.pct(mobile)}</div></div>
        <div class="kpi"><div class="k">Google Ads: przychód / sesja</div><div class="v">${u.money(adsRev / (adsSess || 1))}</div><div class="d muted">${u.num(adsSess)} sesji z reklam</div></div>
      </div>
      <div class="g-2-1 mt">
        <div class="card"><div class="card-h"><h3>Sesje dziennie</h3></div><div class="card-b"><div data-a1></div></div></div>
        <div class="card"><div class="card-h"><h3>Źródła ruchu</h3><span class="small muted">sesje</span></div><div class="card-b"><div data-a2></div></div></div>
      </div>
      <div class="g-1-1 mt">
        <div class="card"><div class="card-h"><h3>Lejek sprzedaży (B2C)</h3></div><div class="card-b"><div class="funnel">
          ${[['Sesje', sessions], ['Dodanie do koszyka', carts], ['Zamówienie', b2c.length]].map(([l, n], i, a) => `<div class="st"><span>${l}</span><div><div class="bar" style="width:${Math.max(4, n / a[0][1] * 100)}%;background:${['#338ced', '#2370cd', '#0e3d7e'][i]}">${u.num(n)}</div></div><span class="small muted right">${i ? u.pct(n / a[i - 1][1]) + ' z poprz.' : '100%'}</span></div>`).join('')}
        </div><p class="small muted" style="margin-top:14px">Po wdrożeniu GA4 lejek obejmie też wyświetlenia produktów i rozpoczęte zamówienia.</p></div></div>
        <div class="card"><div class="card-h"><h3>Skuteczność źródeł (B2C)</h3></div><div class="card-b table-wrap"><table class="t">
          <thead><tr><th>Źródło</th><th class="r">Sesje</th><th class="r">Zamówienia</th><th class="r">Konwersja</th><th class="r">Przychód</th></tr></thead>
          <tbody>${Object.keys(SOURCES).map(k => `<tr><td><b>${SOURCES[k]}</b></td><td class="r">${u.num(bySrc[k] || 0)}</td><td class="r">${srcOrders[k] || 0}</td><td class="r">${u.pct((srcOrders[k] || 0) / (bySrc[k] || 1), 2)}</td><td class="r"><b>${u.money(srcRev[k] || 0)}</b></td></tr>`).join('')}</tbody></table></div></div>
      </div>
      <div class="g-1-1 mt">
        <div class="card"><div class="card-h"><h3>Sprzedaż wg kategorii</h3><span class="small muted">netto</span></div><div class="card-b"><div data-a3></div></div></div>
        <div class="card"><div class="card-h"><h3>Sprzedaż wg miejscowości</h3><span class="small muted">brutto</span></div><div class="card-b"><div data-a4></div></div></div>
      </div>
      <div class="card mt"><div class="card-h"><h3>Kiedy klienci zamawiają?</h3><span class="small muted">liczba zamówień wg dnia tygodnia i godziny – przydatne do harmonogramu reklam</span></div><div class="card-b"><div data-a5></div></div></div>
      <div class="g-1-1 mt">
        <div class="card"><div class="card-h"><h3>Przychód miesięcznie</h3></div><div class="card-b table-wrap"><table class="t">
          <thead><tr><th>Miesiąc</th><th class="r">Sklep (B2C)</th><th class="r">Firmy (B2B)</th><th class="r">Razem</th><th class="r">Zamówienia</th></tr></thead>
          <tbody>${months.map(m => `<tr><td>${m.label}</td><td class="r">${u.money(m.b2c)}</td><td class="r">${u.money(m.b2b)}</td><td class="r"><b>${u.money(m.b2c + m.b2b)}</b></td><td class="r">${m.n}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="card"><div class="card-h"><h3>Najczęściej oglądane produkty</h3><span class="small muted">od uruchomienia</span></div><div class="card-b">${views.length ? '<div data-a6></div>' : '<p class="muted">Dane pojawią się, gdy klienci zaczną oglądać produkty w sklepie.</p>'}</div></div>
      </div>
      <div class="notice mt">${I('info')}<div>Przychód w tym okresie: <b>${u.money(revenue)}</b> z ${val.length} zamówień. Ruch liczy własna, anonimowa analityka sklepu (wizyty, źródła wejść, koszyki, wyświetlenia produktów). Koszt kampanii i ROAS pojawią się po podłączeniu Google Ads.</div></div>`);
    DF.chart.line(v.querySelector('[data-a1]'), { labels: labels.map(d => d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' })), series: [{ name: 'Sesje', values: tr.map(([, x]) => x.sessions) }], area: true, height: 250 });
    DF.chart.donut(v.querySelector('[data-a2]'), { items: Object.keys(SOURCES).map(k => ({ label: SOURCES[k], value: bySrc[k] || 0 })), centerLabel: 'sesji' });
    DF.chart.hbars(v.querySelector('[data-a3]'), { items: Object.entries(catRev).sort((a, b) => b[1] - a[1]).map(([k, val]) => ({ label: DF.db.category(k).name, value: val })), fmt: u.money });
    DF.chart.hbars(v.querySelector('[data-a4]'), { items: Object.entries(regRev).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, val]) => ({ label: k, value: val })), fmt: u.money });
    DF.chart.heat(v.querySelector('[data-a5]'), { rows: ['pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.', 'niedz.'], cols: Array.from({ length: 24 }, (_, i) => i + ':00'), values: heat, fmt: n => n + ' zam.' });
    const a6 = v.querySelector('[data-a6]');
    if (a6) DF.chart.hbars(a6, { items: views.map(([pid, n]) => { const pr = DF.db.product(pid); return { label: pr ? pr.name + ' ' + pr.matShort : pid, value: n }; }), fmt: n => u.num(n) + ' wyśw.' });
  });

  return { on, render, shell, statusTag, series, startOfDay, ROLES, SOURCES, valid, DAY };
})();
