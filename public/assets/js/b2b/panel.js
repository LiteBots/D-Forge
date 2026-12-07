/* D-Forge · panel klienta B2B: pulpit, cennik, szybkie zamówienie, zamówienia, faktury, listy, wiadomości, firma. */
DF.pages = DF.pages || {};
(function () {
  const u = DF.u, esc = u.esc, I = u.icon, S = DF.site;
  const ST = () => DF.db.STATUSES;

  const MENU = [
    ['panel', 'home', 'Pulpit'], ['szybkie-zamowienie', 'bolt', 'Szybkie zamówienie'], ['cennik', 'tag', 'Mój cennik'],
    ['zamowienia', 'box', 'Zamówienia'], ['faktury', 'invoice', 'Faktury i płatności'], ['listy', 'list', 'Listy zakupowe'],
    ['wiadomosci', 'msg', 'Kontakt z opiekunem'], ['firma', 'building', 'Firma i użytkownicy']
  ];

  function ctx() {
    const user = DF.auth.user();
    const company = DF.auth.company();
    if (!user || !company) { DF.router.go('/logowanie?next=' + encodeURIComponent(DF.router.current.path)); return null; }
    const orders = DF.db.list('orders').filter(o => o.companyId === company.id).sort((a, b) => b.createdAt - a.createdAt);
    const manager = DF.db.find('users', company.manager);
    const threads = DF.db.list('threads').filter(t => t.companyId === company.id);
    return { user, company, orders, manager, threads };
  }

  function layout(c, page, title, body) {
    const unread = c.threads.filter(t => t.messages[t.messages.length - 1].by === 'staff' && !t.readByClient).length;
    const inv = c.orders.map(DF.invoice.of).filter(i => i && i.state === 'overdue').length;
    S.mount(`<div class="wrap">${S.crumbs([['Panel B2B', '#/b2b/panel'], [title]])}
      <div class="acc-layout">
        <aside class="side">
          <div class="who"><div class="row"><div class="avatar">${I('building')}</div><div><b>${esc(c.company.name)}</b><span class="small muted">${esc(c.user.name)}</span></div></div>
            <div class="row" style="margin-top:10px;gap:6px"><span class="tag ok">${esc(DF.db.settings.groups[c.company.group].name)} −${Math.round(DF.db.settings.groups[c.company.group].disc * 100)}%</span><span class="tag">${c.company.terms} dni</span></div></div>
          ${MENU.map(([k, ic, t]) => `<a href="#/b2b/${k}" class="${page === k ? 'on' : ''}">${I(ic)}${t}${k === 'wiadomosci' && unread ? `<span class="n">${unread}</span>` : ''}${k === 'faktury' && inv ? `<span class="n" style="background:var(--red)">${inv}</span>` : ''}</a>`).join('')}
          <a href="#/sklep">${I('grid')}Katalog produktów</a>
          <a href="#/" data-logout>${I('logout')}Wyloguj</a>
        </aside>
        <div data-b2b>${body}</div>
      </div></div>`, title + ' · Panel B2B');
    document.querySelector('[data-logout]').onclick = async e => { e.preventDefault(); await DF.auth.logout(); u.toast('Wylogowano'); DF.router.go('/'); };
    return document.querySelector('[data-b2b]');
  }

  const statusTag = s => `<span class="tag ${ST()[s].cls}">${ST()[s].name}</span>`;
  const orderRows = (orders, withAgain) => orders.map(o => `<tr class="click" data-href="#/b2b/zamowienia/${o.id}"><td><b>${esc(o.no)}</b>${o.poNumber ? `<br><span class="small muted">PO ${esc(o.poNumber)}</span>` : ''}</td><td>${u.date(o.createdAt)}</td><td>${statusTag(o.status)}</td><td>${o.items.length} poz.</td><td class="r"><b>${u.money(o.totals.net)}</b><br><span class="small muted">${u.money(o.totals.gross)} brutto</span></td>${withAgain ? `<td class="r"><button class="btn sm line" data-again="${o.id}">${I('refresh')}Ponów</button></td>` : ''}</tr>`).join('');

  function bindCommon(root, c) {
    root.querySelectorAll('tr[data-href]').forEach(tr => tr.onclick = e => { if (!e.target.closest('button')) location.hash = tr.dataset.href; });
    root.querySelectorAll('[data-again]').forEach(b => b.onclick = () => {
      const o = DF.db.find('orders', b.dataset.again); let n = 0;
      o.items.forEach(i => { if (DF.db.variant(i.sku)) { DF.cart.add(i.sku, i.qty); n++; } });
      u.toast('Dodano do koszyka ' + n + ' poz. z zamówienia ' + o.no); DF.router.go('/koszyk');
    });
  }

  /* ---------------- pulpit ---------------- */
  DF.pages.b2bDash = function () {
    const c = ctx(); if (!c) return;
    const cr = DF.orders.creditInfo(c.company);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const valid = c.orders.filter(o => o.status !== 'anulowane');
    const month = valid.filter(o => o.createdAt >= monthStart);
    const saved = valid.reduce((a, o) => a + o.items.reduce((b, i) => { const f = DF.db.variant(i.sku); return b + (f ? Math.max(0, f.v.price - i.unitNet) * i.qty : 0); }, 0), 0);
    const invs = c.orders.map(DF.invoice.of).filter(Boolean);
    const open = invs.filter(i => i.state !== 'paid');
    const overdue = invs.filter(i => i.state === 'overdue');
    // najczęściej kupowane
    const top = {};
    valid.forEach(o => o.items.forEach(i => { top[i.sku] = top[i.sku] || { sku: i.sku, name: i.name, qty: 0, n: 0 }; top[i.sku].qty += i.qty; top[i.sku].n++; }));
    const topList = Object.values(top).sort((a, b) => b.n - a.n).slice(0, 6);
    // zakupy w ostatnich 6 miesiącach
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1), e = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      months.push({ label: d.toLocaleDateString('pl-PL', { month: 'short' }), tip: d.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' }), value: valid.filter(o => o.createdAt >= d && o.createdAt < e).reduce((a, o) => a + o.totals.net, 0) });
    }
    const m = c.manager;
    const root = layout(c, 'panel', 'Pulpit', `
      <div class="row between wrap mb"><div><h1 class="h2 mb0">Dzień dobry, ${esc(c.user.name.split(' ')[0])}</h1><p class="muted mb0">${esc(c.company.name)} · NIP ${esc(c.company.nip)}</p></div>
        <div class="row"><a class="btn" href="#/b2b/szybkie-zamowienie">${I('bolt')}Szybkie zamówienie</a><a class="btn line" href="#/sklep">Katalog</a></div></div>
      ${overdue.length ? `<div class="notice err mb">${I('alert')}<div>Masz <b>${overdue.length}</b> ${u.plural(overdue.length, 'fakturę', 'faktury', 'faktur')} po terminie na kwotę <b>${u.money(overdue.reduce((a, i) => a + i.amount, 0))}</b>. <a class="link" href="#/b2b/faktury">Zobacz faktury</a></div></div>` : ''}
      <div class="kpis">
        <div class="kpi"><div class="k">${I('coins')}Zakupy w tym miesiącu</div><div class="v">${u.money(month.reduce((a, o) => a + o.totals.net, 0))}</div><div class="d muted">netto · ${month.length} ${u.plural(month.length, 'zamówienie', 'zamówienia', 'zamówień')}</div></div>
        <div class="kpi"><div class="k">${I('percent')}Zaoszczędzone z rabatami</div><div class="v ok">${u.money(saved)}</div><div class="d muted">od początku współpracy</div></div>
        <div class="kpi"><div class="k">${I('invoice')}Do zapłaty</div><div class="v ${overdue.length ? 'red' : ''}">${u.money(open.reduce((a, i) => a + i.amount, 0))}</div><div class="d muted">${open.length} ${u.plural(open.length, 'faktura', 'faktury', 'faktur')}</div></div>
        <div class="kpi"><div class="k">${I('shield')}Wolny limit kupiecki</div><div class="v">${u.money(cr.free)}</div><div class="prog ${cr.pct > 0.9 ? 'red' : cr.pct > 0.7 ? 'warn' : ''}" style="margin-top:10px"><i style="width:${cr.pct * 100}%"></i></div><div class="d muted">wykorzystano ${u.money(cr.used)} z ${u.money(c.company.limit)}</div></div>
      </div>
      <div class="grid mt" style="grid-template-columns:1.6fr 1fr">
        <div class="card"><div class="card-h"><h3>Zakupy netto – ostatnie 6 miesięcy</h3></div><div class="card-b"><div data-chart></div></div></div>
        <div class="card pad">
          <div class="small muted" style="font-weight:700">Twój opiekun handlowy</div>
          ${m ? `<div class="manager mt" style="margin-top:12px"><div class="avatar">${esc(m.name.split(' ').map(x => x[0]).join(''))}</div><div><b>${esc(m.name)}</b><div class="small muted">Dział sprzedaży B2B</div></div></div>
            <div class="stack mt small"><a class="row" href="tel:+48${(m.phone || '').replace(/\s/g, '')}">${I('phone')}${esc(m.phone || '')}</a><a class="row" href="mailto:${esc(m.email)}">${I('mail')}${esc(m.email)}</a></div>` : '<p class="muted">Opiekun zostanie przypisany wkrótce.</p>'}
          <a class="btn block mt" href="#/b2b/wiadomosci/nowa">${I('msg')}Napisz do opiekuna</a>
          <div class="small muted mt">Średni czas odpowiedzi: do 2 godzin w dni robocze.</div>
        </div>
      </div>
      <div class="grid mt" style="grid-template-columns:1.6fr 1fr">
        <div class="card"><div class="card-h"><h3>Ostatnie zamówienia</h3><a class="link small" href="#/b2b/zamowienia">Wszystkie →</a></div>
          <div class="card-b table-wrap">${c.orders.length ? `<table class="t"><thead><tr><th>Numer</th><th>Data</th><th>Status</th><th>Pozycje</th><th class="r">Kwota</th><th></th></tr></thead><tbody>${orderRows(c.orders.slice(0, 5), true)}</tbody></table>` : '<div class="empty">Brak zamówień.</div>'}</div></div>
        <div class="card"><div class="card-h"><h3>Najczęściej kupujesz</h3></div><div class="card-b stack">
          ${topList.map(t => `<div class="row between"><span class="small"><b>${esc(t.name)}</b><br><span class="muted">${t.n}× zamawiane · łącznie ${u.num(t.qty)} szt.</span></span><button class="icon-btn" data-quick="${esc(t.sku)}" data-q="${Math.round(t.qty / t.n)}" aria-label="Dodaj do koszyka">${I('cart')}</button></div>`).join('') || '<p class="muted">Pojawią się tu po pierwszych zamówieniach.</p>'}
        </div></div>
      </div>`);
    DF.chart.bars(root.querySelector('[data-chart]'), { items: months, fmt: u.money, color: 'var(--s1)', height: 220 });
    bindCommon(root, c);
    root.querySelectorAll('[data-quick]').forEach(b => b.onclick = () => { DF.cart.add(b.dataset.quick, +b.dataset.q); u.toast('Dodano do koszyka'); });
  };

  /* ---------------- szybkie zamówienie ---------------- */
  DF.pages.b2bQuick = function () {
    const c = ctx(); if (!c) return;
    const allVars = [];
    DF.db.list('products').forEach(p => p.active && p.variants.forEach(v => allVars.push({ p, v })));
    const root = layout(c, 'szybkie-zamowienie', 'Szybkie zamówienie', `
      <h1 class="h2">Szybkie zamówienie</h1><p class="muted">Wpisz kody produktów (SKU) i ilości, wklej listę z arkusza albo wgraj plik CSV. Ceny liczymy według Twojego cennika.</p>
      <div class="grid" style="grid-template-columns:1.3fr 1fr;align-items:start">
        <div class="card pad">
          <div class="row between"><h3 class="mb0">Pozycje</h3><button class="btn ghost sm" data-addrow>${I('plus')}Dodaj wiersz</button></div>
          <datalist id="skus">${allVars.slice(0, 2000).map(x => `<option value="${esc(x.v.sku)}">${esc(x.p.name + ' ' + x.p.matShort + ' ' + x.v.label)}</option>`).join('')}</datalist>
          <div class="table-wrap mt"><table class="t"><thead><tr><th>Kod produktu</th><th>Produkt</th><th class="r">Ilość</th><th class="r">Wartość netto</th><th></th></tr></thead><tbody data-rows></tbody></table></div>
        </div>
        <div class="stack">
          <div class="card pad"><h3>Wklej z arkusza</h3><p class="small muted">Jeden produkt w wierszu: <span class="kbd">KOD;ILOŚĆ</span> lub <span class="kbd">KOD ILOŚĆ</span>. Możesz też wpisać rozmiar, np. <span class="kbd">DIN 933 M10×40 8.8;500</span>.</p>
            <textarea class="input" rows="6" data-paste placeholder="DF-SR01-M8X40;500&#10;DF-NK08-M8;500"></textarea>
            <div class="row mt"><button class="btn sm dark" data-parse>Wczytaj listę</button><label class="btn sm line" style="cursor:pointer">${I('upload')}Plik CSV<input type="file" accept=".csv,.txt" hidden data-file></label></div></div>
          <div class="card pad"><div class="row between"><span class="muted">Razem netto</span><b data-total style="font-size:22px">0,00 zł</b></div>
            <div class="small muted" data-info></div>
            <button class="btn lg block mt" data-tocart>${I('cart')}Dodaj wszystko do koszyka</button></div>
        </div>
      </div>`);
    const rows = root.querySelector('[data-rows]');
    const find = code => {
      code = code.trim();
      if (!code) return null;
      const exact = allVars.find(x => x.v.sku.toLowerCase() === code.toLowerCase());
      if (exact) return exact;
      const r = S.search(code.replace(/x/gi, '×'), 1)[0];
      if (r && r.v) return { p: r.p, v: r.v };
      return null;
    };
    function row(code, qty) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><input class="input mono" list="skus" value="${esc(code || '')}" placeholder="DF-…" data-code style="min-width:170px" aria-label="Kod produktu"></td><td class="small" data-name></td>
        <td class="r"><input class="input" type="number" min="1" value="${qty || 1}" data-qty style="width:90px;text-align:right" aria-label="Ilość"></td><td class="r" data-val></td><td><button class="icon-btn" data-del aria-label="Usuń">${I('x')}</button></td>`;
      rows.appendChild(tr);
      tr.querySelector('[data-code]').oninput = calc; tr.querySelector('[data-qty]').oninput = calc;
      tr.querySelector('[data-del]').onclick = () => { tr.remove(); calc(); };
      return tr;
    }
    function calc() {
      let tot = 0, ok = 0, bad = 0;
      rows.querySelectorAll('tr').forEach(tr => {
        const code = tr.querySelector('[data-code]').value, q = Math.max(1, +tr.querySelector('[data-qty]').value || 1);
        const f = find(code);
        tr.dataset.sku = f ? f.v.sku : '';
        if (f) {
          const pr = DF.price.unit(f.v, q, c.company);
          tr.querySelector('[data-name]').innerHTML = `<b>${esc(f.p.name)} ${esc(f.p.matShort)} ${esc(f.v.label)}</b><br><span class="muted">${u.money(pr.net)} / szt. · ${f.v.stock >= q ? '<span class="ok">dostępne</span>' : '<span class="warn">częściowo na zamówienie</span>'}</span>`;
          tr.querySelector('[data-val]').innerHTML = `<b>${u.money(pr.net * q)}</b>`;
          tot += pr.net * q; ok++;
        } else {
          tr.querySelector('[data-name]').innerHTML = code.trim() ? '<span class="red">Nie znaleziono kodu</span>' : '<span class="muted">—</span>';
          tr.querySelector('[data-val]').textContent = '';
          if (code.trim()) bad++;
        }
      });
      root.querySelector('[data-total]').textContent = u.money(tot);
      root.querySelector('[data-info]').textContent = ok + ' ' + u.plural(ok, 'pozycja rozpoznana', 'pozycje rozpoznane', 'pozycji rozpoznanych') + (bad ? ' · ' + bad + ' do poprawy' : '');
    }
    const top = {};
    c.orders.forEach(o => o.items.forEach(i => { top[i.sku] = (top[i.sku] || 0) + 1; }));
    const fav = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
    (fav.length ? fav : [allVars[0].v.sku]).forEach(s => row(s, 100));
    row('', 1);
    calc();
    root.querySelector('[data-addrow]').onclick = () => { row('', 1).querySelector('input').focus(); };
    const parse = text => {
      let n = 0;
      text.split(/\r?\n/).forEach(line => {
        const m = line.trim().match(/^(.+?)[;,\t ]+(\d+)\s*$/);
        if (m) { row(m[1].replace(/^"|"$/g, ''), +m[2]); n++; } // nagłówek „Kod;Ilość” nie pasuje, bo ilość musi być liczbą
      });
      rows.querySelectorAll('tr').forEach(tr => { if (!tr.querySelector('[data-code]').value.trim() && rows.children.length > 1) tr.remove(); });
      calc(); u.toast('Wczytano ' + n + ' ' + u.plural(n, 'wiersz', 'wiersze', 'wierszy'));
    };
    root.querySelector('[data-parse]').onclick = () => { parse(root.querySelector('[data-paste]').value); root.querySelector('[data-paste]').value = ''; };
    root.querySelector('[data-file]').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => parse(String(r.result)); r.readAsText(f); };
    root.querySelector('[data-tocart]').onclick = () => {
      let n = 0;
      rows.querySelectorAll('tr').forEach(tr => { if (tr.dataset.sku) { DF.cart.add(tr.dataset.sku, Math.max(1, +tr.querySelector('[data-qty]').value || 1)); n++; } });
      if (!n) { u.toast('Brak rozpoznanych pozycji.', 'err'); return; }
      u.toast('Dodano ' + n + ' poz. do koszyka'); DF.router.go('/koszyk');
    };
  };

  /* ---------------- cennik ---------------- */
  DF.pages.b2bPrices = function (params, q) {
    const c = ctx(); if (!c) return;
    const all = [];
    DF.db.list('products').forEach(p => p.active && p.variants.forEach(v => all.push({ p, v, pr: DF.price.unit(v, 1, c.company) })));
    const cat = q.kat || '';
    const term = (q.q || '').toLowerCase();
    let list = all.filter(x => (!cat || x.p.cat === cat) && (!term || (x.p.name + ' ' + x.p.norm + ' ' + x.v.label + ' ' + x.v.sku + ' ' + x.p.matShort).toLowerCase().includes(term)));
    if (q.special) list = list.filter(x => x.pr.src === 'contract');
    const pg = u.paginate(list, +q.page || 1, 40);
    const link = patch => { const n = Object.assign({}, q, patch); Object.keys(n).forEach(k => !n[k] && delete n[k]); const s = new URLSearchParams(n).toString(); return '#/b2b/cennik' + (s ? '?' + s : ''); };
    const nSpecial = all.filter(x => x.pr.src === 'contract').length;
    const root = layout(c, 'cennik', 'Mój cennik', `
      <div class="row between wrap mb"><div><h1 class="h2 mb0">Mój cennik</h1><p class="muted mb0">Ceny netto za sztukę dla ${esc(c.company.name)}. Rabat grupowy: <b>−${Math.round(DF.db.settings.groups[c.company.group].disc * 100)}%</b>${nSpecial ? ` · ceny kontraktowe: <b>${nSpecial}</b>` : ''}. Rabat ilościowy dolicza się w koszyku.</p></div>
        <button class="btn line" data-export>${I('download')}Pobierz cennik (CSV)</button></div>
      <form class="row wrap mb" data-f><input class="input" name="q" value="${esc(q.q || '')}" placeholder="Szukaj w cenniku: kod, norma, rozmiar…" style="max-width:340px">
        <select class="input" name="kat" style="max-width:220px"><option value="">Wszystkie kategorie</option>${DF.catalog.categories.map(k => `<option value="${k.id}" ${k.id === cat ? 'selected' : ''}>${k.name}</option>`).join('')}</select>
        <label class="check"><input type="checkbox" name="special" ${q.special ? 'checked' : ''}>Tylko ceny kontraktowe</label><button class="btn sm dark">Filtruj</button></form>
      <div class="card"><div class="table-wrap"><table class="t">
        <thead><tr><th>Kod</th><th>Produkt</th><th>Norma</th><th class="r">Cena katalogowa</th><th class="r">Twoja cena</th><th class="r">Rabat</th><th>Stan</th><th></th></tr></thead>
        <tbody>${pg.items.map(x => `<tr><td class="mono">${esc(x.v.sku)}</td><td><a href="#/produkt/${x.p.slug}?v=${encodeURIComponent(x.v.sku)}"><b>${esc(x.p.name)} ${esc(x.v.label)}</b></a> <span class="small muted">${esc(x.p.matShort)}</span></td><td class="small">${esc(x.p.norm)}</td>
          <td class="r muted">${u.money(x.pr.list)}</td><td class="r"><b>${u.money(x.pr.net)}</b>${x.pr.src === 'contract' ? '<br><span class="tag acc">kontrakt</span>' : ''}</td><td class="r ok"><b>−${Math.round(x.pr.disc * 100)}%</b></td>
          <td class="small">${x.v.stock > 0 ? `<span class="ok">${u.num(x.v.stock)}</span>` : '<span class="warn">3–5 dni</span>'}</td><td><button class="icon-btn" data-add="${esc(x.v.sku)}" data-pack="${x.v.pack > 1 && x.v.pack <= 100 ? x.v.pack : 1}" aria-label="Do koszyka">${I('cart')}</button></td></tr>`).join('')}</tbody></table></div></div>
      ${u.pager(pg, i => link({ page: i }))}`);
    root.querySelector('[data-f]').onsubmit = e => { e.preventDefault(); const d = u.formData(e.target); location.hash = link({ q: d.q, kat: d.kat, special: d.special ? '1' : '', page: '' }); };
    root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { DF.cart.add(b.dataset.add, +b.dataset.pack); u.toast('Dodano ' + b.dataset.pack + ' szt. do koszyka'); });
    root.querySelector('[data-export]').onclick = () => u.download('cennik-' + u.slug(c.company.name) + '.csv', u.csv([['Kod', 'Produkt', 'Rozmiar', 'Norma', 'Materiał', 'Cena katalogowa netto', 'Twoja cena netto', 'Rabat %', 'Stan']].concat(list.map(x => [x.v.sku, x.p.name, x.v.label, x.p.norm, x.p.matShort, x.pr.list.toFixed(4).replace('.', ','), x.pr.net.toFixed(4).replace('.', ','), Math.round(x.pr.disc * 100), x.v.stock]))));
  };

  /* ---------------- zamówienia ---------------- */
  DF.pages.b2bOrders = function (params, q) {
    const c = ctx(); if (!c) return;
    if (params.id) return orderDetail(c, params.id);
    const st = q.status || '';
    const list = c.orders.filter(o => !st || o.status === st);
    const pg = u.paginate(list, +q.page || 1, 15);
    const root = layout(c, 'zamowienia', 'Zamówienia', `
      <div class="row between wrap mb"><h1 class="h2 mb0">Zamówienia</h1><button class="btn line sm" data-export>${I('download')}Eksport CSV</button></div>
      <div class="tabs mb">${[['', 'Wszystkie'], ['nowe', 'Nowe'], ['w_realizacji', 'W realizacji'], ['wyslane', 'Wysłane'], ['dostarczone', 'Dostarczone']].map(([k, t]) => `<a href="#/b2b/zamowienia${k ? '?status=' + k : ''}" class="${st === k ? 'on' : ''}">${t}</a>`).join('')}</div>
      <div class="card"><div class="table-wrap">${pg.items.length ? `<table class="t"><thead><tr><th>Numer</th><th>Data</th><th>Status</th><th>Pozycje</th><th class="r">Kwota</th><th></th></tr></thead><tbody>${orderRows(pg.items, true)}</tbody></table>` : `<div class="empty">${I('box')}<p>Brak zamówień w tym widoku.</p></div>`}</div></div>
      ${u.pager(pg, i => '#/b2b/zamowienia?' + new URLSearchParams(Object.assign({}, q, { page: i })).toString())}`);
    bindCommon(root, c);
    root.querySelector('[data-export]').onclick = () => u.download('zamowienia.csv', u.csv([['Numer', 'Data', 'Status', 'Netto', 'Brutto', 'PO']].concat(list.map(o => [o.no, u.date(o.createdAt), ST()[o.status].name, o.totals.net.toFixed(2).replace('.', ','), o.totals.gross.toFixed(2).replace('.', ','), o.poNumber || '']))));
  };

  function orderDetail(c, id) {
    const o = c.orders.find(x => x.id === id);
    if (!o) return DF.pages.notFound();
    const flow = ['nowe', 'oplacone', 'w_realizacji', 'wyslane', 'dostarczone'];
    const idx = flow.indexOf(o.status);
    const root = layout(c, 'zamowienia', o.no, `
      <a href="#/b2b/zamowienia" class="link small">← Wszystkie zamówienia</a>
      <div class="row between wrap mt mb"><div><h1 class="h2 mb0">Zamówienie ${esc(o.no)}</h1><span class="muted">${u.dateTime(o.createdAt)} · złożył(a) ${esc(o.customer.person || o.customer.name)}</span></div>
        <div class="row">${statusTag(o.status)}<button class="btn line sm" data-inv>${I('invoice')}Faktura</button><button class="btn sm" data-again="${o.id}">${I('refresh')}Zamów ponownie</button></div></div>
      ${idx >= 0 ? `<div class="card pad mb"><div class="co-steps" style="margin:0">${flow.map((s, i) => `<span class="${i < idx ? 'done' : i === idx ? 'on' : ''}"><b>${i < idx ? I('check') : i + 1}</b>${ST()[s].name}</span>${i < flow.length - 1 ? '<i></i>' : ''}`).join('')}</div>${o.tracking ? `<p class="small mt0" style="margin-top:12px">Numer przesyłki: <b class="mono">${esc(o.tracking)}</b></p>` : ''}</div>` : ''}
      <div class="grid" style="grid-template-columns:1.6fr 1fr;align-items:start">
        <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Produkt</th><th class="r">Ilość</th><th class="r">Cena netto</th><th class="r">Wartość</th></tr></thead>
          <tbody>${o.items.map(i => `<tr><td><b>${esc(i.name)}</b> <span class="small muted">${esc(i.mat)}</span><br><span class="mono small muted">${esc(i.sku)}</span></td><td class="r">${u.num(i.qty)}</td><td class="r">${u.money(i.unitNet)}</td><td class="r"><b>${u.money(i.unitNet * i.qty)}</b></td></tr>`).join('')}</tbody></table></div></div>
        <div class="sum" style="position:static"><div class="l"><span>Netto</span><b>${u.money(o.totals.net)}</b></div><div class="l"><span>VAT</span><span>${u.money(o.totals.vat)}</span></div><div class="l"><span>Dostawa (${esc(o.shipping.name)})</span><span>${o.shipping.cost ? u.money(o.shipping.cost) : 'gratis'}</span></div>
          <div class="tot"><span>Brutto</span><span>${u.money(o.totals.gross)}</span></div>
          <div class="l small mt"><span>Płatność</span><span>${esc((DF.db.settings.payments.find(p => p.id === o.payment) || {}).name || o.payment)}</span></div>
          ${o.due ? `<div class="l small"><span>Termin płatności</span><b>${u.date(o.due)}</b></div>` : ''}
          ${o.poNumber ? `<div class="l small"><span>Nr PO</span><span>${esc(o.poNumber)}</span></div>` : ''}
          <a class="btn line block mt" href="#/b2b/wiadomosci/nowa?zam=${encodeURIComponent(o.no)}">${I('msg')}Pytanie lub reklamacja</a></div>
      </div>`);
    bindCommon(root, c);
    root.querySelector('[data-inv]').onclick = () => DF.invoice.print(o);
  }

  /* ---------------- faktury ---------------- */
  DF.pages.b2bInvoices = function (params, q) {
    const c = ctx(); if (!c) return;
    const all = c.orders.map(DF.invoice.of).filter(Boolean);
    const st = q.s || '';
    const list = all.filter(i => !st || i.state === st || (st === 'open' && i.state === 'overdue'));
    const pg = u.paginate(list, +q.page || 1, 20);
    const sumOf = a => a.reduce((x, i) => x + i.amount, 0);
    const overdue = all.filter(i => i.state === 'overdue'), open = all.filter(i => i.state !== 'paid');
    const cr = DF.orders.creditInfo(c.company);
    const root = layout(c, 'faktury', 'Faktury i płatności', `
      <h1 class="h2">Faktury i płatności</h1>
      <div class="kpis mb" style="grid-template-columns:repeat(3,1fr)">
        <div class="kpi"><div class="k">Do zapłaty</div><div class="v">${u.money(sumOf(open))}</div><div class="d muted">${open.length} ${u.plural(open.length, 'faktura', 'faktury', 'faktur')}</div></div>
        <div class="kpi"><div class="k">Po terminie</div><div class="v ${overdue.length ? 'red' : 'ok'}">${u.money(sumOf(overdue))}</div><div class="d muted">${overdue.length ? 'prosimy o pilną wpłatę' : 'wszystko w terminie'}</div></div>
        <div class="kpi"><div class="k">Limit kupiecki</div><div class="v">${u.money(cr.free)}</div><div class="d muted">wolne z ${u.money(c.company.limit)} · termin ${c.company.terms} dni</div></div>
      </div>
      <div class="tabs mb">${[['', 'Wszystkie'], ['open', 'Do zapłaty'], ['overdue', 'Po terminie'], ['paid', 'Zapłacone']].map(([k, t]) => `<a href="#/b2b/faktury${k ? '?s=' + k : ''}" class="${st === k ? 'on' : ''}">${t}</a>`).join('')}</div>
      <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Faktura</th><th>Zamówienie</th><th>Wystawiona</th><th>Termin</th><th>Status</th><th class="r">Kwota brutto</th><th></th></tr></thead>
        <tbody>${pg.items.map(i => `<tr><td><b>${esc(i.no)}</b></td><td><a class="link" href="#/b2b/zamowienia/${i.order.id}">${esc(i.order.no)}</a></td><td>${u.date(i.issued)}</td><td class="${i.state === 'overdue' ? 'red' : ''}">${u.date(i.due)}</td><td><span class="tag ${DF.invoice.STATE[i.state][1]}">${DF.invoice.STATE[i.state][0]}</span></td><td class="r"><b>${u.money(i.amount)}</b></td><td class="r"><button class="btn sm line" data-pdf="${i.order.id}">${I('download')}PDF</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Brak faktur.</td></tr>'}</tbody></table></div></div>
      ${u.pager(pg, i => '#/b2b/faktury?' + new URLSearchParams(Object.assign({}, q, { page: i })).toString())}
      <p class="small muted mt">Dane do przelewu: ${esc(DF.db.settings.shop.bank)} · w tytule podaj numer faktury.</p>`);
    root.querySelectorAll('[data-pdf]').forEach(b => b.onclick = () => DF.invoice.print(DF.db.find('orders', b.dataset.pdf)));
  };

  /* ---------------- listy zakupowe ---------------- */
  DF.pages.b2bLists = function () {
    const c = ctx(); if (!c) return;
    const lists = DF.db.list('lists').filter(l => l.companyId === c.company.id);
    const root = layout(c, 'listy', 'Listy zakupowe', `
      <div class="row between wrap mb"><div><h1 class="h2 mb0">Listy zakupowe</h1><p class="muted mb0">Zapisz stałe zestawy produktów i zamawiaj je jednym kliknięciem.</p></div><button class="btn" data-new>${I('plus')}Nowa lista</button></div>
      ${lists.length ? lists.map(l => {
        const lines = l.items.map(i => ({ i, f: DF.db.variant(i.sku) })).filter(x => x.f);
        const tot = lines.reduce((a, x) => a + DF.price.unit(x.f.v, x.i.qty, c.company).net * x.i.qty, 0);
        return `<div class="card mb"><div class="card-h"><h3>${esc(l.name)}</h3><div class="row"><span class="muted small">${lines.length} poz. · ${u.money(tot)} netto</span><button class="btn sm" data-buy="${l.id}">${I('cart')}Do koszyka</button><button class="icon-btn" data-del="${l.id}" aria-label="Usuń listę">${I('trash')}</button></div></div>
          <div class="card-b table-wrap"><table class="t"><tbody>${lines.map(x => `<tr><td><b>${esc(x.f.p.name)} ${esc(x.f.p.matShort)} ${esc(x.f.v.label)}</b><br><span class="mono small muted">${esc(x.i.sku)}</span></td><td class="r">${u.num(x.i.qty)} szt.</td><td class="r">${u.money(DF.price.unit(x.f.v, x.i.qty, c.company).net * x.i.qty)}</td><td class="r"><button class="icon-btn" data-rmi="${l.id}|${esc(x.i.sku)}" aria-label="Usuń pozycję">${I('x')}</button></td></tr>`).join('') || '<tr><td class="muted">Lista jest pusta – dodawaj produkty przyciskiem „Dodaj do listy zakupowej” na karcie produktu.</td></tr>'}</tbody></table></div></div>`;
      }).join('') : `<div class="card empty">${I('list')}<h3>Nie masz jeszcze list</h3><p>Utwórz listę albo zapisz koszyk jako listę.</p></div>`}`);
    root.querySelector('[data-new]').onclick = () => { const n = prompt('Nazwa nowej listy:'); if (n) { DF.db.insert('lists', { id: u.uid('l'), companyId: c.company.id, name: n, items: [] }); DF.pages.b2bLists(); } };
    root.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const l = DF.db.find('lists', b.dataset.buy); l.items.forEach(i => DF.db.variant(i.sku) && DF.cart.add(i.sku, i.qty)); u.toast('Lista dodana do koszyka'); DF.router.go('/koszyk'); });
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => u.confirm('Usunąć tę listę?', () => { DF.db.remove('lists', b.dataset.del); DF.pages.b2bLists(); }, 'Usuń'));
    root.querySelectorAll('[data-rmi]').forEach(b => b.onclick = () => { const [lid, sku] = b.dataset.rmi.split('|'); DF.db.update('lists', lid, l => { l.items = l.items.filter(i => i.sku !== sku); }); DF.pages.b2bLists(); });
  };

  /* ---------------- wiadomości z opiekunem ---------------- */
  DF.pages.b2bMessages = function (params, q) {
    const c = ctx(); if (!c) return;
    const threads = c.threads.slice().sort((a, b) => b.messages[b.messages.length - 1].at - a.messages[a.messages.length - 1].at);
    const sel = params.id === 'nowa' ? null : threads.find(t => t.id === params.id) || (params.id ? null : threads[0]);
    if (sel && !sel.readByClient) { sel.readByClient = true; DF.db.save(); }
    const mgr = c.manager;
    const topics = ['Zapytanie ofertowe', 'Pytanie o zamówienie', 'Reklamacja', 'Dostawa i logistyka', 'Faktury i płatności', 'Zmiana warunków współpracy', 'Inne'];
    const root = layout(c, 'wiadomosci', 'Kontakt z opiekunem', `
      <div class="row between wrap mb"><div><h1 class="h2 mb0">Kontakt z opiekunem</h1><p class="muted mb0">${mgr ? `Wiadomości trafiają bezpośrednio do: <b>${esc(mgr.name)}</b> · ${esc(mgr.phone || '')}` : 'Wiadomości trafiają do działu B2B.'}</p></div><a class="btn" href="#/b2b/wiadomosci/nowa">${I('plus')}Nowa wiadomość</a></div>
      <div class="grid" style="grid-template-columns:300px 1fr;align-items:start">
        <div class="card" style="padding:8px">${threads.map(t => { const last = t.messages[t.messages.length - 1]; return `<a href="#/b2b/wiadomosci/${t.id}" class="side-thread ${sel && sel.id === t.id ? 'on' : ''}" style="display:block;padding:12px;border-radius:14px;${sel && sel.id === t.id ? 'background:var(--chip)' : ''}"><div class="row between"><b class="small">${esc(t.subject)}</b>${last.by === 'staff' && !t.readByClient ? '<span class="dot" style="color:var(--acc)"></span>' : ''}</div><div class="small muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(last.text)}</div><div class="tiny soft">${u.ago(last.at)} · ${t.status === 'zamknieta' ? 'zamknięta' : t.status === 'nowa' ? 'oczekuje na odpowiedź' : 'w toku'}</div></a>`; }).join('') || '<p class="muted small" style="padding:12px">Brak wiadomości.</p>'}</div>
        <div class="card pad">${sel ? `
          <div class="row between mb"><div><h3 class="mb0">${esc(sel.subject)}</h3><span class="small muted">Rozpoczęta ${u.dateTime(sel.createdAt)}</span></div><span class="tag ${sel.status === 'zamknieta' ? '' : sel.status === 'nowa' ? 'w' : 'acc'}">${sel.status === 'zamknieta' ? 'Zamknięta' : sel.status === 'nowa' ? 'Czeka na odpowiedź' : 'W toku'}</span></div>
          ${sel.attachment ? `<p class="small">${I('file')} Załącznik: ${sel.attachment.id ? `<a class="link" href="${DF.db.fileUrl(sel.attachment.id)}">${esc(sel.attachment.name)}</a>` : esc(sel.attachment)}</p>` : ''}
          <div class="thread">${sel.messages.map(m => `<div class="bubble ${m.by === 'client' ? 'me' : 'them'}">${esc(m.text).replace(/\n/g, '<br>')}<div class="meta">${esc(m.name)} · ${u.dateTime(m.at)}</div></div>`).join('')}</div>
          <form class="mt" data-reply><label class="field">Odpowiedź<textarea name="text" required rows="3" placeholder="Napisz wiadomość…"></textarea><span class="err">Wpisz treść.</span></label><div class="row between mt"><span class="small muted">Odpowiedź zwykle w ciągu 2 godzin roboczych</span><button class="btn">${I('send')}Wyślij</button></div></form>`
        : `<h3>Nowa wiadomość do opiekuna</h3>
          <form data-new novalidate><div class="form-grid mt">
            ${S.field('Temat', 'topic', { select: topics, value: q.zam ? 'Pytanie o zamówienie' : '' })}
            ${S.field('Dotyczy zamówienia', 'order', { value: q.zam || '', ph: 'np. DF/2026/01234 (opcjonalnie)' })}
            ${S.field('Tytuł', 'subject', { required: true, full: true, ph: 'np. Zapytanie o 5000 szt. M12×80' })}
            ${S.field('Wiadomość', 'text', { required: true, area: true, full: true, min: 5 })}
            <label class="field full">Załącznik (opcjonalnie)<input type="file" name="file" accept=".xlsx,.xls,.csv,.pdf,.jpg,.jpeg,.png,.doc,.docx,.dwg,.dxf,.zip"><span class="hint">do 5 MB</span></label>
            <label class="check full"><input type="checkbox" name="urgent">Pilne – proszę o telefon</label>
          </div><button class="btn lg mt">${I('send')}Wyślij do opiekuna</button></form>`}
        </div>
      </div>`);
    const nf = root.querySelector('[data-new]');
    if (nf) nf.onsubmit = async e => {
      e.preventDefault(); if (!S.validate(nf)) return;
      const d = u.formData(nf); const file = nf.file.files[0];
      const btn = nf.querySelector('button.btn'); btn.disabled = true;
      let t;
      try {
        const att = file ? await DF.db.upload(file) : null;
        t = await DF.db.create('threads', { id: u.uid('t'), type: 'b2b', subject: d.subject, topic: d.topic, order: d.order, urgent: !!d.urgent, attachment: att, messages: [{ by: 'client', text: d.text }] });
      } catch (err) { btn.disabled = false; u.toast(err.message, 'err'); return; }
      u.toast('Wiadomość wysłana do opiekuna'); DF.router.go('/b2b/wiadomosci/' + t.id);
    };
    const rf = root.querySelector('[data-reply]');
    if (rf) rf.onsubmit = e => {
      e.preventDefault(); const text = rf.text.value.trim(); if (!text) { rf.querySelector('.field').classList.add('invalid'); return; }
      sel.messages.push({ by: 'client', name: c.user.name, at: Date.now(), text }); sel.status = 'nowa'; DF.db.save();
      DF.pages.b2bMessages(params, q);
    };
  };

  /* ---------------- firma i użytkownicy ---------------- */
  DF.pages.b2bCompany = function () {
    const c = ctx(); if (!c) return;
    const users = DF.db.list('users').filter(x => x.company === c.company.id);
    const isOwner = c.user.companyRole === 'owner';
    const root = layout(c, 'firma', 'Firma i użytkownicy', `
      <h1 class="h2">Firma i użytkownicy</h1>
      <div class="grid g2" style="align-items:start">
        <div class="card pad"><h3>Dane firmy</h3><div class="spec">
          <div>Nazwa</div><div><b>${esc(c.company.name)}</b></div><div>NIP</div><div>${esc(c.company.nip)}</div>
          <div>Adres</div><div>${esc(c.company.street)}, ${esc(c.company.zip)} ${esc(c.company.city)}</div><div>Branża</div><div>${esc(c.company.industry || '—')}</div>
          <div>Grupa rabatowa</div><div>${esc(DF.db.settings.groups[c.company.group].name)} (−${Math.round(DF.db.settings.groups[c.company.group].disc * 100)}%)</div>
          <div>Termin płatności</div><div>${c.company.terms} dni</div><div>Limit kupiecki</div><div>${u.money(c.company.limit)}</div>
          <div>Klient od</div><div>${u.date(c.company.createdAt)}</div></div>
          <a class="btn line sm mt" href="#/b2b/wiadomosci/nowa">Zgłoś zmianę danych</a></div>
        <div class="card pad"><div class="row between"><h3 class="mb0">Adresy dostaw</h3>${isOwner ? `<button class="btn sm line" data-addaddr>${I('plus')}Dodaj</button>` : ''}</div>
          <div class="stack mt">${c.company.addresses.map(a => `<div class="opt" style="cursor:default"><span class="grow"><b>${esc(a.label)}</b><br><span class="small muted">${esc(a.street)}, ${esc(a.zip)} ${esc(a.city)}</span></span>${a.id !== 'a1' ? (isOwner ? `<button class="icon-btn" data-rmaddr="${a.id}" aria-label="Usuń">${I('trash')}</button>` : '') : '<span class="tag">główny</span>'}</div>`).join('')}</div></div>
      </div>
      <div class="card mt"><div class="card-h"><h3>Użytkownicy konta</h3>${isOwner ? `<button class="btn sm" data-adduser>${I('plus')}Dodaj użytkownika</button>` : ''}</div>
        <div class="card-b table-wrap"><table class="t"><thead><tr><th>Osoba</th><th>E-mail</th><th>Rola</th><th>Ostatnie logowanie</th></tr></thead>
        <tbody>${users.map(x => `<tr><td><b>${esc(x.name)}</b>${x.id === c.user.id ? ' <span class="tag acc">Ty</span>' : ''}</td><td>${esc(x.email)}</td><td>${x.companyRole === 'owner' ? 'Administrator konta' : 'Kupujący'}</td><td class="small muted">${x.lastLogin ? u.dateTime(x.lastLogin) : '—'}</td></tr>`).join('')}</tbody></table>
        <p class="small muted">Administrator konta zarządza użytkownikami i adresami. Kupujący mogą składać zamówienia i pisać do opiekuna.</p></div></div>
      <form class="card pad mt" data-pw novalidate style="max-width:520px"><h3>Moje hasło</h3><div class="stack">
        <label class="field">Obecne hasło<input type="password" name="old" required autocomplete="current-password"><span class="err">Podaj obecne hasło.</span></label>
        <label class="field">Nowe hasło<input type="password" name="pw" required minlength="8" autocomplete="new-password"><span class="err">Min. 8 znaków.</span></label>
        <button class="btn">Zmień hasło</button></div></form>`);
    const pwf = root.querySelector('[data-pw]');
    pwf.onsubmit = e => {
      e.preventDefault(); if (!S.validate(pwf)) return;
      DF.db.http('POST', '/api/account/password', { old: pwf.old.value, password: pwf.pw.value })
        .then(() => { pwf.reset(); u.toast('Hasło zmienione'); }).catch(err => u.toast(err.message, 'err'));
    };
    const aa = root.querySelector('[data-addaddr]');
    if (aa) aa.onclick = () => u.modal({
      title: 'Nowy adres dostawy', body: `<form class="form-grid" data-a>${S.field('Nazwa', 'label', { required: true, full: true, ph: 'np. Budowa – Ustka' })}${S.field('Ulica i numer', 'street', { required: true, full: true })}${S.field('Kod', 'zip', { required: true, zip: true, err: 'Format 00-000' })}${S.field('Miasto', 'city', { required: true })}</form>`,
      actions: '<button class="btn line" data-close>Anuluj</button><button class="btn" data-ok>Zapisz</button>',
      onOpen(el, close) { el.querySelector('[data-ok]').onclick = () => { const f = el.querySelector('[data-a]'); if (!S.validate(f)) return; c.company.addresses.push(Object.assign({ id: u.uid('a') }, u.formData(f))); DF.db.save(); close(); DF.pages.b2bCompany(); }; }
    });
    root.querySelectorAll('[data-rmaddr]').forEach(b => b.onclick = () => { c.company.addresses = c.company.addresses.filter(a => a.id !== b.dataset.rmaddr); DF.db.save(); DF.pages.b2bCompany(); });
    const au = root.querySelector('[data-adduser]');
    if (au) au.onclick = () => u.modal({
      title: 'Nowy użytkownik', body: `<form class="stack" data-u>${S.field('Imię i nazwisko', 'name', { required: true })}${S.field('E-mail (login)', 'email', { required: true, type: 'email', err: 'Podaj poprawny e-mail.' })}${S.field('Telefon', 'phone', { type: 'tel' })}<label class="field">Hasło startowe *<input type="password" name="password" required minlength="8" autocomplete="new-password"><span class="hint">Min. 8 znaków – przekaż je osobie, może je potem zmienić</span><span class="err">Min. 8 znaków.</span></label></form>`,
      actions: '<button class="btn line" data-close>Anuluj</button><button class="btn" data-ok>Dodaj</button>',
      onOpen(el, close) {
        el.querySelector('[data-ok]').onclick = async () => {
          const f = el.querySelector('[data-u]'); if (!S.validate(f)) return;
          try { const j = await DF.db.http('POST', '/api/b2b/users', u.formData(f)); if (j.state) DF.db.setState(j.state); }
          catch (err) { u.toast(err.message, 'err'); return; }
          close(); u.toast('Użytkownik dodany'); DF.pages.b2bCompany();
        };
      }
    });
  };
})();
