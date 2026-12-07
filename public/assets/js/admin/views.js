/* D-Forge · panel administratora: zamówienia, produkty, magazyn, klienci, B2B, wiadomości, rabaty, użytkownicy, ustawienia. */
(function () {
  const A = DF.admin, u = DF.u, esc = u.esc, I = u.icon, S = DF.site;
  const ST = DF.db.STATUSES;
  const me = () => DF.auth.user();
  const qlink = (base, q, patch) => { const n = Object.assign({}, q, patch); Object.keys(n).forEach(k => (n[k] === '' || n[k] == null) && delete n[k]); const s = new URLSearchParams(n).toString(); return '#' + base + (s ? '?' + s : ''); };
  const payName = id => (DF.db.settings.payments.find(p => p.id === id) || { name: id }).name;
  const reload = () => A.render();

  /* ================= ZAMÓWIENIA ================= */
  A.on('/zamowienia', (p, q, path) => {
    const all = DF.db.list('orders').slice().sort((a, b) => b.createdAt - a.createdAt);
    const term = (q.q || '').toLowerCase();
    let list = all.filter(o =>
      (!q.status || (q.status === 'do_realizacji' ? ['nowe', 'oplacone', 'w_realizacji'].includes(o.status) : o.status === q.status)) &&
      (!q.ch || o.channel === q.ch) &&
      (!q.pay || (q.pay === 'unpaid' ? !o.paid && o.status !== 'anulowane' : o.payment === q.pay)) &&
      (!q.days || o.createdAt >= Date.now() - q.days * A.DAY) &&
      (!term || (o.no + ' ' + o.customer.name + ' ' + o.customer.email + ' ' + (o.customer.nip || '') + ' ' + o.items.map(i => i.sku).join(' ')).toLowerCase().includes(term)));
    const pg = u.paginate(list, +q.page || 1, 25);
    const tot = list.filter(A.valid).reduce((a, o) => a + o.totals.gross, 0);
    const v = A.shell(path, 'Zamówienia', `${list.length} zamówień · ${u.money(tot)} brutto (bez anulowanych)`, `<button class="btn line" data-csv>${I('download')}Eksport CSV</button>`, `
      <div class="tabs mb">${[['', 'Wszystkie'], ['do_realizacji', 'Do realizacji'], ['nowe', 'Nowe'], ['oplacone', 'Opłacone'], ['w_realizacji', 'W realizacji'], ['wyslane', 'Wysłane'], ['dostarczone', 'Dostarczone'], ['anulowane', 'Anulowane']].map(([k, t]) => `<a href="${qlink('/zamowienia', q, { status: k, page: '' })}" class="${(q.status || '') === k ? 'on' : ''}">${t}</a>`).join('')}</div>
      <form class="filterbar" data-f>
        <input class="input grow" name="q" value="${esc(q.q || '')}" placeholder="Numer, klient, e-mail, NIP, SKU…">
        <select name="ch"><option value="">Kanał: wszystkie</option><option value="b2c" ${q.ch === 'b2c' ? 'selected' : ''}>Sklep (B2C)</option><option value="b2b" ${q.ch === 'b2b' ? 'selected' : ''}>Firmy (B2B)</option></select>
        <select name="pay"><option value="">Płatność: wszystkie</option><option value="unpaid" ${q.pay === 'unpaid' ? 'selected' : ''}>Nieopłacone</option>${DF.db.settings.payments.map(x => `<option value="${x.id}" ${q.pay === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <select name="days"><option value="">Cały okres</option>${[[1, 'Dziś'], [7, '7 dni'], [30, '30 dni'], [90, '90 dni']].map(([d, t]) => `<option value="${d}" ${+q.days === d ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <button class="btn sm dark">Filtruj</button>${Object.keys(q).length ? `<a class="btn sm ghost" href="#/zamowienia">Wyczyść</a>` : ''}
      </form>
      <div class="bulk" data-bulk hidden><span data-bn></span><select data-bs>${Object.keys(ST).map(k => `<option value="${k}">${ST[k].name}</option>`).join('')}</select><button class="btn sm" data-bgo>Zmień status zaznaczonych</button></div>
      <div class="card"><div class="table-wrap"><table class="t">
        <thead><tr><th><input type="checkbox" data-all aria-label="Zaznacz wszystkie"></th><th>Numer</th><th>Data</th><th>Klient</th><th>Kanał</th><th>Dostawa</th><th>Płatność</th><th>Status</th><th class="r">Kwota</th></tr></thead>
        <tbody>${pg.items.map(o => `<tr class="click" data-href="#/zamowienia/${o.id}"><td><input type="checkbox" data-sel="${o.id}" aria-label="Zaznacz ${esc(o.no)}"></td><td><b>${esc(o.no)}</b></td><td class="small">${u.dateTime(o.createdAt)}</td>
          <td><b>${esc(o.customer.name)}</b><br><span class="small muted">${esc(o.customer.city || '')}</span></td><td><span class="tag ${o.channel === 'b2b' ? 'dark' : ''}">${o.channel.toUpperCase()}</span></td>
          <td class="small">${esc(o.shipping.name)}</td><td class="small">${esc(payName(o.payment))}<br>${o.paid ? '<span class="ok">opłacone</span>' : o.status === 'anulowane' ? '' : '<span class="warn">nieopłacone</span>'}</td><td>${A.statusTag(o.status)}</td><td class="r"><b>${u.money(o.totals.gross)}</b></td></tr>`).join('') || '<tr><td colspan="9" class="empty">Brak zamówień dla tych filtrów.</td></tr>'}</tbody></table></div></div>
      ${u.pager(pg, i => qlink('/zamowienia', q, { page: i }))}`);
    v.querySelector('[data-f]').onsubmit = e => { e.preventDefault(); location.hash = qlink('/zamowienia', q, Object.assign(u.formData(e.target), { page: '' })); };
    const sel = () => [...v.querySelectorAll('[data-sel]:checked')].map(c => c.dataset.sel);
    const upd = () => { const n = sel().length; v.querySelector('[data-bulk]').hidden = !n; v.querySelector('[data-bn]').textContent = 'Zaznaczono: ' + n; };
    v.querySelectorAll('[data-sel]').forEach(c => c.onchange = upd);
    v.querySelector('[data-all]').onchange = e => { v.querySelectorAll('[data-sel]').forEach(c => { c.checked = e.target.checked; }); upd(); };
    v.querySelector('[data-bgo]').onclick = () => {
      const st = v.querySelector('[data-bs]').value, ids = sel();
      ids.forEach(id => setStatus(DF.db.find('orders', id), st, ''));
      u.toast('Zmieniono status ' + ids.length + ' zamówień'); reload();
    };
    v.parentNode.parentNode.querySelector('[data-csv]').onclick = () => u.download('zamowienia-d-forge.csv', u.csv([['Numer', 'Data', 'Klient', 'E-mail', 'NIP', 'Kanał', 'Status', 'Płatność', 'Opłacone', 'Dostawa', 'Netto', 'VAT', 'Brutto']].concat(list.map(o => [o.no, u.dateTime(o.createdAt), o.customer.name, o.customer.email, o.customer.nip, o.channel, ST[o.status].name, payName(o.payment), o.paid ? 'tak' : 'nie', o.shipping.name, o.totals.net.toFixed(2).replace('.', ','), o.totals.vat.toFixed(2).replace('.', ','), o.totals.gross.toFixed(2).replace('.', ',')]))));
  });

  function setStatus(o, st, note) {
    if (o.status === st && !note) return;
    if (st === 'anulowane' && o.status !== 'anulowane') o.items.forEach(i => { const f = DF.db.variant(i.sku); if (f) f.v.stock += i.qty; });
    o.status = st;
    if (st === 'oplacone') o.paid = true;
    o.history.push({ at: Date.now(), status: st, by: me().name, note });
    DF.db.save(); DF.db.log('Zamówienie ' + o.no + ': status → ' + ST[st].name, me().name);
  }

  A.on('/zamowienia/:id', (p, q, path) => {
    const o = DF.db.find('orders', p.id);
    if (!o) return A.shell(path, 'Nie znaleziono', '', '', '<div class="card empty">Zamówienie nie istnieje.</div>');
    const company = o.companyId ? DF.db.find('companies', o.companyId) : null;
    const v = A.shell(path, 'Zamówienie ' + esc(o.no), `${u.dateTime(o.createdAt)} · ${o.channel === 'b2b' ? 'Firma B2B' : 'Sklep internetowy'} · źródło: ${esc(A.SOURCES[o.source] || o.source)}`,
      `<a class="btn line" href="#/zamowienia">← Lista</a><button class="btn line" data-inv>${I('invoice')}Faktura</button><button class="btn line" data-mail>${I('mail')}Wyślij e-mail</button>`, `
      <div class="g-2-1">
        <div class="stack">
          <div class="card"><div class="card-h"><h3>Produkty (${o.items.length})</h3></div><div class="card-b table-wrap"><table class="t">
            <thead><tr><th>Produkt</th><th>SKU</th><th class="r">Ilość</th><th class="r">Cena netto</th><th class="r">Wartość netto</th><th>Stan teraz</th></tr></thead>
            <tbody>${o.items.map(i => { const f = DF.db.variant(i.sku); return `<tr><td><b>${esc(i.name)}</b> <span class="small muted">${esc(i.mat)}</span></td><td class="mono small">${esc(i.sku)}</td><td class="r">${u.num(i.qty)}</td><td class="r">${u.money(i.unitNet)}</td><td class="r"><b>${u.money(i.unitNet * i.qty)}</b></td><td class="small">${f ? (f.v.stock > 0 ? `<span class="ok">${u.num(f.v.stock)}</span>` : '<span class="red">brak</span>') : '—'}</td></tr>`; }).join('')}</tbody></table>
            <div class="row" style="justify-content:flex-end;gap:28px;margin-top:14px;font-size:14px">${o.discount ? `<span>Rabat ${esc(o.coupon)}: <b>−${u.money(o.discount)}</b></span>` : ''}<span>Netto: <b>${u.money(o.totals.net)}</b></span><span>VAT: ${u.money(o.totals.vat)}</span><span>Dostawa: ${o.shipping.cost ? u.money(o.shipping.cost) : 'gratis'}</span><span style="font-size:18px">Brutto: <b>${u.money(o.totals.gross)}</b></span></div></div></div>
          <div class="card"><div class="card-h"><h3>Realizacja</h3></div><div class="card-b">
            <form class="form-grid" data-st>
              <label class="field">Status<select name="status">${Object.keys(ST).map(k => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${ST[k].name}</option>`).join('')}</select></label>
              <label class="field">Numer przesyłki<input name="tracking" value="${esc(o.tracking || '')}" placeholder="np. 6200 1234 5678"></label>
              <label class="field full">Notatka do zmiany (widoczna w historii)<input name="note" placeholder="np. Wysłano 2 paczki"></label>

              <div class="full row"><button class="btn">Zapisz</button>${!o.paid && o.status !== 'anulowane' ? `<button type="button" class="btn line" data-paid>${I('check')}Oznacz jako opłacone</button>` : ''}</div>
            </form></div></div>
          <div class="card"><div class="card-h"><h3>Notatki wewnętrzne</h3></div><div class="card-b"><textarea class="input" rows="3" data-notes placeholder="Widoczne tylko dla zespołu">${esc(o.internal || '')}</textarea><button class="btn sm line mt" data-savenotes>Zapisz notatkę</button></div></div>
        </div>
        <div class="stack">
          <div class="card pad"><div class="row between"><h3 class="mb0">Status</h3>${A.statusTag(o.status)}</div>
            <div class="spec mt" style="grid-template-columns:130px 1fr;font-size:14px"><div>Płatność</div><div>${esc(payName(o.payment))}</div><div>Opłacone</div><div>${o.paid ? '<b class="ok">tak</b>' : '<b class="warn">nie</b>'}</div>${o.due ? `<div>Termin</div><div>${u.date(o.due)}</div>` : ''}<div>Dostawa</div><div>${esc(o.shipping.name)}${o.shipping.point ? '<br>' + esc(o.shipping.point) : ''}</div>${o.poNumber ? `<div>Nr PO</div><div>${esc(o.poNumber)}</div>` : ''}<div>Faktura</div><div>${o.invoice || o.customer.nip ? 'tak' : 'paragon'}</div></div></div>
          <div class="card pad"><h3>Klient</h3><p class="mb0"><b>${esc(o.customer.name)}</b>${o.customer.person && o.customer.person !== o.customer.name ? '<br>' + esc(o.customer.person) : ''}<br>${esc(o.customer.street || '')} ${esc(o.customer.zip || '')} ${esc(o.customer.city || '')}<br>${o.customer.nip ? 'NIP ' + esc(o.customer.nip) + '<br>' : ''}<a class="link" href="mailto:${esc(o.customer.email)}">${esc(o.customer.email)}</a><br>${esc(o.customer.phone || '')}</p>
            ${company ? `<a class="btn sm line mt" href="#/b2b/${company.id}">${I('building')}Karta firmy</a>` : o.userId ? `<a class="btn sm line mt" href="#/klienci/${o.userId}">${I('user')}Karta klienta</a>` : '<span class="tag mt">Zakup bez konta</span>'}</div>
          ${o.notes ? `<div class="card pad"><h3>Uwagi klienta</h3><p class="mb0">${esc(o.notes)}</p></div>` : ''}
          <div class="card pad"><h3>Historia</h3><ul class="timeline">${o.history.slice().reverse().map(h => `<li><b>${ST[h.status] ? ST[h.status].name : esc(h.status)}</b> · <span class="muted">${u.dateTime(h.at)}</span><br><span class="small muted">${esc(h.by)}${h.note ? ' – ' + esc(h.note) : ''}</span></li>`).join('')}</ul></div>
        </div>
      </div>`);
    const root = v.closest('.adm-body');
    root.querySelector('[data-inv]').onclick = () => DF.invoice.print(o);
    root.querySelector('[data-mail]').onclick = () => { location.href = 'mailto:' + encodeURIComponent(o.customer.email) + '?subject=' + encodeURIComponent('Zamówienie ' + o.no + ' – D-Forge'); };
    v.querySelector('[data-st]').onsubmit = e => {
      e.preventDefault(); const d = u.formData(e.target);
      o.tracking = d.tracking;
      setStatus(o, d.status, d.note);
      u.toast('Zapisano'); reload();
    };
    const pd = v.querySelector('[data-paid]');
    if (pd) pd.onclick = () => { o.paid = true; o.history.push({ at: Date.now(), status: o.status, by: me().name, note: 'Zaksięgowano wpłatę' }); DF.db.save(); u.toast('Oznaczono jako opłacone'); reload(); };
    v.querySelector('[data-savenotes]').onclick = () => { o.internal = v.querySelector('[data-notes]').value; DF.db.save(); u.toast('Notatka zapisana'); };
  });

  /* ================= PRODUKTY ================= */
  A.on('/produkty', (p, q, path) => {
    const term = (q.q || '').toLowerCase();
    const sold = {};
    DF.db.list('orders').filter(A.valid).forEach(o => o.items.forEach(i => { sold[i.pid] = (sold[i.pid] || 0) + i.unitNet * i.qty; }));
    let list = DF.db.list('products').filter(x => (!q.cat || x.cat === q.cat) && (!q.st || (q.st === 'on' ? x.active : !x.active)) && (!term || (x.name + ' ' + x.norm + ' ' + x.matShort + ' ' + x.variants.map(v => v.sku).join(' ')).toLowerCase().includes(term)));
    if (q.sort === 'sales') list = list.slice().sort((a, b) => (sold[b.id] || 0) - (sold[a.id] || 0));
    const pg = u.paginate(list, +q.page || 1, 20);
    const views = DF.db.state.views;
    const v = A.shell(path, 'Produkty', `${list.length} produktów · ${list.reduce((a, x) => a + x.variants.length, 0)} wariantów`, `<button class="btn line" data-csv>${I('download')}Eksport</button><label class="btn line" style="cursor:pointer">${I('upload')}Import CSV<input type="file" hidden accept=".csv" data-imp></label><a class="btn" href="#/produkty/nowy">${I('plus')}Dodaj produkt</a>`, `
      <form class="filterbar" data-f><input class="input grow" name="q" value="${esc(q.q || '')}" placeholder="Nazwa, norma, SKU…">
        <select name="cat"><option value="">Wszystkie kategorie</option>${DF.catalog.categories.map(c => `<option value="${c.id}" ${q.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
        <select name="st"><option value="">Status: wszystkie</option><option value="on" ${q.st === 'on' ? 'selected' : ''}>Widoczne</option><option value="off" ${q.st === 'off' ? 'selected' : ''}>Ukryte</option></select>
        <select name="sort"><option value="">Kolejność katalogu</option><option value="sales" ${q.sort === 'sales' ? 'selected' : ''}>Najlepiej sprzedające</option></select>
        <button class="btn sm dark">Filtruj</button></form>
      <div class="card"><div class="table-wrap"><table class="t">
        <thead><tr><th>Produkt</th><th>Kategoria</th><th class="r">Warianty</th><th class="r">Cena netto</th><th class="r">Stan łącznie</th><th class="r">Sprzedaż netto</th><th class="r">Wyświetlenia</th><th>Widoczny</th></tr></thead>
        <tbody>${pg.items.map(x => { const prices = x.variants.map(v => v.price); const low = x.variants.filter(v => v.stock < 50).length; return `<tr class="click" data-href="#/produkty/${x.id}">
          <td><div class="prod-cell"><span class="studio">${u.render(x.icon)}</span><span><b>${esc(x.name)} ${esc(x.matShort)}</b><br><span class="small muted">${esc(x.norm)}</span></span></div></td>
          <td class="small">${DF.db.category(x.cat).name}</td><td class="r">${x.variants.length}</td><td class="r small">${u.money(Math.min(...prices))} – ${u.money(Math.max(...prices))}</td>
          <td class="r">${u.num(DF.db.stockOf(x))}${low ? `<br><span class="tag w">${low} niski stan</span>` : ''}</td><td class="r">${u.money(sold[x.id] || 0)}</td><td class="r">${u.num(views[x.id] || 0)}</td>
          <td><label class="switch"><input type="checkbox" data-act="${x.id}" ${x.active ? 'checked' : ''} aria-label="Widoczny w sklepie"><span></span></label></td></tr>`; }).join('')}</tbody></table></div></div>
      ${u.pager(pg, i => qlink('/produkty', q, { page: i }))}`);
    v.querySelector('[data-f]').onsubmit = e => { e.preventDefault(); location.hash = qlink('/produkty', q, Object.assign(u.formData(e.target), { page: '' })); };
    v.querySelectorAll('[data-act]').forEach(c => c.onchange = () => { DF.db.update('products', c.dataset.act, { active: c.checked }); u.toast(c.checked ? 'Produkt widoczny w sklepie' : 'Produkt ukryty'); });
    const root = v.closest('.adm-body');
    root.querySelector('[data-csv]').onclick = () => {
      const rows = [['SKU', 'Produkt', 'Wariant', 'Kategoria', 'Norma', 'Materiał', 'Cena netto', 'Stan', 'Opakowanie']];
      list.forEach(x => x.variants.forEach(vv => rows.push([vv.sku, x.name, vv.label, x.cat, x.norm, x.matShort, vv.price.toFixed(4).replace('.', ','), vv.stock, vv.pack])));
      u.download('produkty-d-forge.csv', u.csv(rows));
    };
    root.querySelector('[data-imp]').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        let n = 0, miss = 0;
        String(r.result).split(/\r?\n/).slice(1).forEach(line => {
          const c = line.split(';'); if (c.length < 8) return;
          const hit = DF.db.variant(c[0].trim());
          if (!hit) { miss++; return; }
          const price = parseFloat(String(c[6]).replace(',', '.')); const stock = parseInt(c[7], 10);
          if (!isNaN(price)) hit.v.price = price; if (!isNaN(stock)) hit.v.stock = stock; n++;
        });
        DF.db.save(); DF.db.log('Import CSV: zaktualizowano ' + n + ' wariantów', me().name);
        u.toast(`Zaktualizowano ${n} wariantów${miss ? ', pominięto ' + miss + ' nieznanych SKU' : ''}`); reload();
      };
      r.readAsText(f);
    };
  });

  A.on('/produkty/:id', (p, q, path) => {
    const isNew = p.id === 'nowy';
    const x = isNew ? { id: u.uid('p'), name: '', slug: '', norm: '', cat: 'sruby', material: '', matShort: '', icon: 'i-bolt', desc: '', tags: [], unit: 'szt.', active: false, createdAt: Date.now(), variants: [] } : DF.db.product(p.id);
    if (!x) return A.shell(path, 'Nie znaleziono', '', '', '<div class="card empty">Produkt nie istnieje.</div>');
    const icons = [['i-bolt', 'Śruba'], ['i-sock', 'Śruba imbusowa'], ['i-nut', 'Nakrętka'], ['i-washer', 'Podkładka'], ['i-rod', 'Pręt / kotwa'], ['i-screw', 'Wkręt'], ['i-kit', 'Zestaw'], ['i-drill', 'Wiertło'], ['i-chain', 'Łańcuch']];
    const vRow = vv => `<tr><td><input class="input" name="label" value="${esc(vv.label)}" required></td><td><input class="input mono" name="sku" value="${esc(vv.sku)}" required></td><td><input class="input" name="price" type="number" step="0.0001" min="0" value="${vv.price}" style="width:110px"></td><td class="small muted" data-gross>${u.money(vv.price * 1.23)}</td><td><input class="input" name="stock" type="number" min="0" value="${vv.stock}" style="width:100px"></td><td><input class="input" name="pack" type="number" min="1" value="${vv.pack}" style="width:80px"></td><td><button type="button" class="icon-btn" data-delv aria-label="Usuń wariant">${I('trash')}</button></td></tr>`;
    const v = A.shell(path, isNew ? 'Nowy produkt' : esc(x.name + ' ' + x.matShort), isNew ? 'Uzupełnij dane i dodaj warianty.' : `ID ${x.id} · dodany ${u.date(x.createdAt)}`, `<a class="btn line" href="#/produkty">← Lista</a>${isNew ? '' : `<a class="btn line" href="index.html#/produkt/${x.slug}" target="_blank">${I('eye')}Podgląd w sklepie</a>`}`, `
      <form data-pf novalidate><div class="g-2-1">
        <div class="stack">
          <div class="card pad"><h3>Podstawowe informacje</h3><div class="form-grid mt">
            ${S.field('Nazwa', 'name', { required: true, value: x.name, full: true })}
            ${S.field('Norma', 'norm', { value: x.norm, ph: 'np. DIN 933 / ISO 4017' })}
            <label class="field">Kategoria<select name="cat">${DF.catalog.categories.map(c => `<option value="${c.id}" ${x.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
            ${S.field('Materiał (pełny opis)', 'material', { value: x.material, ph: 'np. stal nierdzewna A2 (304)' })}
            ${S.field('Materiał (skrót)', 'matShort', { required: true, value: x.matShort, ph: 'np. A2' })}
            ${S.field('Adres URL (slug)', 'slug', { value: x.slug, hint: 'Puste = utworzy się z nazwy', full: true })}
            ${S.field('Opis', 'desc', { area: true, value: x.desc, full: true })}
          </div></div>
          <div class="card"><div class="card-h"><h3>Warianty i ceny</h3><button type="button" class="btn sm line" data-addv>${I('plus')}Dodaj wariant</button></div>
            <div class="card-b table-wrap"><table class="t v-edit"><thead><tr><th>Wariant</th><th>SKU</th><th>Cena netto</th><th>Brutto</th><th>Stan</th><th>Opak.</th><th></th></tr></thead><tbody data-vars>${x.variants.map(vRow).join('')}</tbody></table>
            <div class="row mt"><span class="small muted">Masowo:</span><input class="input" style="width:90px" type="number" data-pct value="5"><span class="small">%</span><button type="button" class="btn sm line" data-up>Podnieś ceny</button><button type="button" class="btn sm line" data-down>Obniż ceny</button></div></div></div>
        </div>
        <div class="stack">
          <div class="card pad"><h3>Publikacja</h3><label class="row between mt"><span>Widoczny w sklepie</span><span class="switch"><input type="checkbox" name="active" ${x.active ? 'checked' : ''}><span></span></span></label>
            <label class="check mt"><input type="checkbox" name="t_bestseller" ${x.tags.includes('bestseller') ? 'checked' : ''}>Bestseller (strona główna)</label>
            <label class="check mt"><input type="checkbox" name="t_nowosc" ${x.tags.includes('nowosc') ? 'checked' : ''}>Nowość</label>
            <label class="field mt">Jednostka<select name="unit">${['szt.', 'kpl.', 'm', 'opak.'].map(un => `<option ${x.unit === un ? 'selected' : ''}>${un}</option>`).join('')}</select></label>
            <button class="btn block mt">${I('check')}Zapisz produkt</button>
            ${isNew ? '' : `<button type="button" class="btn ghost block mt red" data-del>${I('trash')}Usuń produkt</button>`}</div>
          <div class="card pad"><h3>Zdjęcie / render</h3><div class="studio" style="height:150px" data-prev>${u.render(x.icon)}</div>
            <label class="field mt">Wizualizacja<select name="icon">${icons.map(([k, t]) => `<option value="${k}" ${x.icon === k ? 'selected' : ''}>${t}</option>`).join('')}</select><span class="hint">W wersji produkcyjnej: upload zdjęć produktu</span></label></div>
          <div class="card pad"><h3>SEO</h3><p class="small muted">Tytuł strony: <b>${esc(x.name || 'Nazwa produktu')} ${esc(x.matShort)} – D-Forge</b></p><p class="small muted mb0">Opis meta tworzy się z opisu produktu (pierwsze 155 znaków).</p></div>
        </div>
      </div></form>`);
    const f = v.querySelector('[data-pf]'), tb = v.querySelector('[data-vars]');
    const bindRows = () => tb.querySelectorAll('tr').forEach(tr => {
      tr.querySelector('[data-delv]').onclick = () => tr.remove();
      tr.querySelector('[name=price]').oninput = e => { tr.querySelector('[data-gross]').textContent = u.money((+e.target.value || 0) * 1.23); };
    });
    bindRows();
    v.querySelector('[data-addv]').onclick = () => { tb.insertAdjacentHTML('beforeend', vRow({ label: '', sku: 'DF-NEW-' + Math.random().toString(36).slice(2, 6).toUpperCase(), price: 0, stock: 0, pack: 1 })); bindRows(); };
    const bump = k => { const pct = (+v.querySelector('[data-pct]').value || 0) / 100 * k; tb.querySelectorAll('[name=price]').forEach(i => { i.value = Math.round(+i.value * (1 + pct) * 10000) / 10000; i.oninput({ target: i }); }); };
    v.querySelector('[data-up]').onclick = () => bump(1); v.querySelector('[data-down]').onclick = () => bump(-1);
    f.icon.onchange = () => { v.querySelector('[data-prev]').innerHTML = u.render(f.icon.value); };
    const del = v.querySelector('[data-del]');
    if (del) del.onclick = () => u.confirm('Usunąć produkt „' + x.name + '” ze wszystkimi wariantami? Tej operacji nie można cofnąć.', () => { DF.db.remove('products', x.id); DF.db.log('Usunięto produkt ' + x.name, me().name); u.toast('Produkt usunięty'); location.hash = '#/produkty'; }, 'Usuń produkt');
    f.onsubmit = e => {
      e.preventDefault();
      if (!S.validate(f)) return;
      const d = u.formData(f);
      const vars = [...tb.querySelectorAll('tr')].map(tr => ({ label: tr.querySelector('[name=label]').value.trim(), sku: tr.querySelector('[name=sku]').value.trim(), price: +tr.querySelector('[name=price]').value || 0, stock: +tr.querySelector('[name=stock]').value || 0, pack: +tr.querySelector('[name=pack]').value || 1 }));
      if (!vars.length) { u.toast('Dodaj co najmniej jeden wariant.', 'err'); return; }
      if (vars.some(vv => !vv.label || !vv.sku)) { u.toast('Każdy wariant musi mieć nazwę i SKU.', 'err'); return; }
      const dup = vars.find(vv => DF.db.list('products').some(pp => pp.id !== x.id && pp.variants.some(w => w.sku === vv.sku)));
      if (dup) { u.toast('SKU ' + dup.sku + ' jest już używane w innym produkcie.', 'err'); return; }
      const old = {}; x.variants.forEach(w => { old[w.sku] = w; });
      Object.assign(x, { name: d.name, norm: d.norm, cat: d.cat, material: d.material || d.matShort, matShort: d.matShort, slug: d.slug || u.slug(d.name + '-' + d.matShort), desc: d.desc, unit: d.unit, icon: d.icon, active: !!d.active,
        tags: [d.t_bestseller && 'bestseller', d.t_nowosc && 'nowosc'].filter(Boolean).concat(x.tags.filter(t => !['bestseller', 'nowosc'].includes(t))),
        variants: vars.map(vv => Object.assign({ size: vv.label.split('×')[0], len: parseInt(vv.label.split('×')[1], 10) || null, weight: old[vv.sku] ? old[vv.sku].weight : 0.01 }, vv)) });
      if (isNew) DF.db.insert('products', x); else DF.db.save();
      DF.db.log((isNew ? 'Dodano' : 'Zmieniono') + ' produkt ' + x.name, me().name);
      u.toast('Produkt zapisany'); location.hash = '#/produkty/' + x.id;
      if (!isNew) reload();
    };
  });

  /* ================= MAGAZYN ================= */
  A.on('/magazyn', (p, q, path) => {
    const lim = +q.lim || 50;
    const rows = [];
    DF.db.list('products').forEach(x => x.variants.forEach(vv => { if (vv.stock < lim && (!q.zero || vv.stock === 0)) rows.push({ x, vv }); }));
    rows.sort((a, b) => a.vv.stock - b.vv.stock);
    const sold30 = {};
    DF.db.list('orders').filter(o => A.valid(o) && o.createdAt > Date.now() - 30 * A.DAY).forEach(o => o.items.forEach(i => { sold30[i.sku] = (sold30[i.sku] || 0) + i.qty; }));
    const pg = u.paginate(rows, +q.page || 1, 40);
    const value = DF.db.list('products').reduce((a, x) => a + x.variants.reduce((b, vv) => b + vv.stock * vv.price * 0.62, 0), 0);
    const v = A.shell(path, 'Magazyn', 'Stany magazynowe wymagające uwagi. W wersji produkcyjnej synchronizacja z programem magazynowym (np. Subiekt GT / Optima).', `<button class="btn line" data-order>${I('download')}Lista do zamówienia u dostawcy</button>`, `
      <div class="kpis mb" style="grid-template-columns:repeat(4,1fr)">
        <div class="kpi"><div class="k">Wartość magazynu (szac.)</div><div class="v">${u.money(value)}</div><div class="d muted">po cenie zakupu ≈ 62% ceny katalogowej</div></div>
        <div class="kpi"><div class="k">Brak na stanie</div><div class="v red">${DF.db.list('products').reduce((a, x) => a + x.variants.filter(vv => vv.stock === 0).length, 0)}</div><div class="d muted">wariantów</div></div>
        <div class="kpi"><div class="k">Niski stan (&lt; 50)</div><div class="v warn">${DF.db.list('products').reduce((a, x) => a + x.variants.filter(vv => vv.stock > 0 && vv.stock < 50).length, 0)}</div><div class="d muted">wariantów</div></div>
        <div class="kpi"><div class="k">Wszystkie warianty</div><div class="v">${u.num(DF.db.list('products').reduce((a, x) => a + x.variants.length, 0))}</div></div>
      </div>
      <div class="filterbar"><div class="tabs">${[[50, 'Poniżej 50'], [200, 'Poniżej 200'], [1000, 'Poniżej 1000']].map(([l, t]) => `<a href="${qlink('/magazyn', q, { lim: l, page: '' })}" class="${lim === l ? 'on' : ''}">${t}</a>`).join('')}</div>
        <label class="check"><input type="checkbox" data-zero ${q.zero ? 'checked' : ''}>Tylko brak na stanie</label></div>
      <div class="card"><div class="table-wrap"><table class="t">
        <thead><tr><th>Produkt</th><th>SKU</th><th class="r">Sprzedaż 30 dni</th><th class="r">Wystarczy na</th><th class="r">Stan</th><th>Korekta</th></tr></thead>
        <tbody>${pg.items.map(({ x, vv }) => { const s30 = sold30[vv.sku] || 0; const daysLeft = s30 ? Math.floor(vv.stock / (s30 / 30)) : null; return `<tr>
          <td><a href="#/produkty/${x.id}"><b>${esc(x.name)} ${esc(x.matShort)} ${esc(vv.label)}</b></a></td><td class="mono small">${esc(vv.sku)}</td>
          <td class="r">${u.num(s30)}</td><td class="r">${daysLeft == null ? '—' : daysLeft < 7 ? `<b class="red">${daysLeft} dni</b>` : daysLeft + ' dni'}</td>
          <td class="r"><b class="${vv.stock === 0 ? 'red' : 'warn'}">${u.num(vv.stock)}</b></td>
          <td><div class="row" style="gap:6px"><input class="input" type="number" style="width:100px" value="${Math.max(s30 * 2, 200)}" data-add="${esc(vv.sku)}" aria-label="Przyjęcie"><button class="btn sm dark" data-recv="${esc(vv.sku)}">Przyjmij</button></div></td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">Brak pozycji poniżej progu.</td></tr>'}</tbody></table></div></div>
      ${u.pager(pg, i => qlink('/magazyn', q, { page: i }))}`);
    v.querySelector('[data-zero]').onchange = e => { location.hash = qlink('/magazyn', q, { zero: e.target.checked ? '1' : '', page: '' }); };
    v.querySelectorAll('[data-recv]').forEach(b => b.onclick = () => {
      const sku = b.dataset.recv, n = parseInt(v.querySelector(`[data-add="${CSS.escape(sku)}"]`).value, 10) || 0;
      const f = DF.db.variant(sku); f.v.stock += n; DF.db.save(); DF.db.log('Przyjęcie magazynowe ' + sku + ': +' + n, me().name);
      u.toast('Przyjęto ' + n + ' szt. ' + f.v.label); reload();
    });
    v.closest('.adm-body').querySelector('[data-order]').onclick = () => u.download('zamowienie-do-dostawcy.csv', u.csv([['SKU', 'Produkt', 'Stan', 'Sprzedaż 30 dni', 'Sugerowana ilość']].concat(rows.map(({ x, vv }) => [vv.sku, x.name + ' ' + x.matShort + ' ' + vv.label, vv.stock, sold30[vv.sku] || 0, Math.max((sold30[vv.sku] || 0) * 2, 200) - vv.stock]))));
  });

  /* ================= KLIENCI DETALICZNI ================= */
  function custStats(uid) {
    const os = DF.db.list('orders').filter(o => o.userId === uid);
    const val = os.filter(A.valid);
    return { os, n: val.length, total: val.reduce((a, o) => a + o.totals.gross, 0), last: os.reduce((a, o) => Math.max(a, o.createdAt), 0) };
  }
  A.on('/klienci', (p, q, path) => {
    const term = (q.q || '').toLowerCase();
    let list = DF.db.list('users').filter(x => x.role === 'customer' && (!term || (x.name + ' ' + x.email + ' ' + (x.city || '')).toLowerCase().includes(term))).map(x => Object.assign({ x }, custStats(x.id)));
    const sort = q.sort || 'total';
    list.sort((a, b) => sort === 'new' ? b.x.createdAt - a.x.createdAt : sort === 'last' ? b.last - a.last : b.total - a.total);
    const pg = u.paginate(list, +q.page || 1, 25);
    const v = A.shell(path, 'Klienci detaliczni', `${list.length} kont · ${list.filter(c => c.x.newsletter).length} zapisanych do newslettera`, `<button class="btn line" data-news>${I('mail')}Newsletter (${(DF.db.list('subscribers') || []).length + DF.db.list('users').filter(x => x.newsletter).length})</button><button class="btn line" data-csv>${I('download')}Eksport</button>`, `
      <form class="filterbar" data-f><input class="input grow" name="q" value="${esc(q.q || '')}" placeholder="Imię, e-mail, miasto…">
        <select name="sort"><option value="total">Najwięcej wydali</option><option value="last" ${sort === 'last' ? 'selected' : ''}>Ostatnie zakupy</option><option value="new" ${sort === 'new' ? 'selected' : ''}>Najnowsze konta</option></select><button class="btn sm dark">Filtruj</button></form>
      <div class="card"><div class="table-wrap"><table class="t">
        <thead><tr><th>Klient</th><th>Miasto</th><th>Konto od</th><th class="r">Zamówienia</th><th class="r">Wartość zakupów</th><th>Ostatni zakup</th><th>Newsletter</th></tr></thead>
        <tbody>${pg.items.map(c => `<tr class="click" data-href="#/klienci/${c.x.id}"><td><b>${esc(c.x.name)}</b>${c.x.blocked ? ' <span class="tag r">zablokowany</span>' : ''}<br><span class="small muted">${esc(c.x.email)}</span></td><td>${esc(c.x.city || '—')}</td><td class="small">${u.date(c.x.createdAt)}</td><td class="r">${c.n}</td><td class="r"><b>${u.money(c.total)}</b></td><td class="small">${c.last ? u.ago(c.last) : '—'}</td><td>${c.x.newsletter ? '<span class="tag ok">tak</span>' : '<span class="tag">nie</span>'}</td></tr>`).join('')}</tbody></table></div></div>
      ${u.pager(pg, i => qlink('/klienci', q, { page: i }))}`);
    v.querySelector('[data-f]').onsubmit = e => { e.preventDefault(); location.hash = qlink('/klienci', q, Object.assign(u.formData(e.target), { page: '' })); };
    v.closest('.adm-body').querySelector('[data-news]').onclick = () => {
      const rows = new Map();
      DF.db.list('subscribers').forEach(s => rows.set(s.email, [s.email, '', 'stopka strony', u.date(s.createdAt)]));
      DF.db.list('users').filter(x => x.newsletter).forEach(x => rows.set(x.email.toLowerCase(), [x.email, x.name, 'konto klienta', u.date(x.createdAt)]));
      DF.db.list('orders').filter(o => o.newsletter && o.customer.email).forEach(o => { if (!rows.has(o.customer.email.toLowerCase())) rows.set(o.customer.email.toLowerCase(), [o.customer.email, o.customer.person, 'zamówienie bez konta', u.date(o.createdAt)]); });
      u.download('newsletter-d-forge.csv', u.csv([['E-mail', 'Imię i nazwisko', 'Źródło zapisu', 'Data']].concat(Array.from(rows.values()))));
    };
    v.closest('.adm-body').querySelector('[data-csv]').onclick = () => u.download('klienci.csv', u.csv([['Imię i nazwisko', 'E-mail', 'Telefon', 'Miasto', 'Zamówienia', 'Wartość', 'Newsletter']].concat(list.map(c => [c.x.name, c.x.email, c.x.phone, c.x.city, c.n, c.total.toFixed(2).replace('.', ','), c.x.newsletter ? 'tak' : 'nie']))));
  });

  A.on('/klienci/:id', (p, q, path) => {
    const x = DF.db.find('users', p.id);
    if (!x) return A.shell(path, 'Nie znaleziono', '', '', '<div class="card empty">Klient nie istnieje.</div>');
    const st = custStats(x.id);
    const v = A.shell(path, esc(x.name), `${esc(x.email)} · klient od ${u.date(x.createdAt)}`, `<a class="btn line" href="#/klienci">← Lista</a><button class="btn line" data-setpw>${I('lock')}Ustaw nowe hasło</button><button class="btn ${x.blocked ? '' : 'danger'}" data-block>${x.blocked ? 'Odblokuj konto' : 'Zablokuj konto'}</button>`, `
      <div class="kpis mb" style="grid-template-columns:repeat(4,1fr)"><div class="kpi"><div class="k">Zamówienia</div><div class="v">${st.n}</div></div><div class="kpi"><div class="k">Wartość zakupów</div><div class="v">${u.money(st.total)}</div></div><div class="kpi"><div class="k">Średnie zamówienie</div><div class="v">${u.money(st.total / (st.n || 1))}</div></div><div class="kpi"><div class="k">Ostatni zakup</div><div class="v" style="font-size:20px">${st.last ? u.date(st.last) : '—'}</div></div></div>
      <div class="g-2-1"><div class="card"><div class="card-h"><h3>Zamówienia</h3></div><div class="card-b table-wrap"><table class="t"><thead><tr><th>Numer</th><th>Data</th><th>Status</th><th class="r">Kwota</th></tr></thead>
        <tbody>${st.os.sort((a, b) => b.createdAt - a.createdAt).map(o => `<tr class="click" data-href="#/zamowienia/${o.id}"><td><b>${esc(o.no)}</b></td><td>${u.date(o.createdAt)}</td><td>${A.statusTag(o.status)}</td><td class="r">${u.money(o.totals.gross)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Brak zamówień</td></tr>'}</tbody></table></div></div>
        <div class="card pad"><h3>Dane kontaktowe</h3><div class="spec" style="grid-template-columns:110px 1fr;font-size:14px"><div>E-mail</div><div><a class="link" href="mailto:${esc(x.email)}">${esc(x.email)}</a></div><div>Telefon</div><div>${esc(x.phone || '—')}</div><div>Miasto</div><div>${esc(x.city || '—')}</div><div>Województwo</div><div>${esc(x.region || '—')}</div><div>Newsletter</div><div>${x.newsletter ? 'tak' : 'nie'}</div><div>Logowanie</div><div>${x.lastLogin ? u.dateTime(x.lastLogin) : '—'}</div></div></div></div>`);
    v.closest('.adm-body').querySelector('[data-setpw]').onclick = () => setPassword(x);
    v.closest('.adm-body').querySelector('[data-block]').onclick = () => { DF.db.update('users', x.id, { blocked: !x.blocked }); DF.db.log((x.blocked ? 'Zablokowano' : 'Odblokowano') + ' konto ' + x.email, me().name); reload(); };
  });

  /** Nowe hasło dla klienta (np. gdy zapomniał) – przekaż je klientowi telefonicznie. */
  function setPassword(x) {
    if (!x) return;
    u.modal({
      title: 'Nowe hasło – ' + esc(x.name), body: `<form class="stack" data-np><label class="field">Nowe hasło<input type="text" name="pw" required minlength="8" autocomplete="off" value="${esc(Math.random().toString(36).slice(2, 8) + '-' + Math.random().toString(36).slice(2, 8))}"><span class="hint">Min. 8 znaków. Przekaż je klientowi – może je potem zmienić na swoim koncie.</span><span class="err">Min. 8 znaków.</span></label></form>`,
      actions: '<button class="btn line" data-close>Anuluj</button><button class="btn" data-ok>Ustaw hasło</button>',
      onOpen(el, close) {
        el.querySelector('[data-ok]').onclick = () => {
          const f = el.querySelector('[data-np]'); if (!S.validate(f)) return;
          x.newPassword = f.pw.value; DF.db.save(); close(); u.toast('Hasło ustawione dla ' + x.email);
        };
      }
    });
  }

  /* ================= FIRMY B2B ================= */
  A.on('/b2b', (p, q, path) => {
    const tab = q.tab || 'firmy';
    const all = DF.db.list('companies');
    const staff = DF.db.list('users').filter(x => ['admin', 'sales'].includes(x.role));
    const G = DF.db.settings.groups;
    const stats = id => { const os = DF.db.list('orders').filter(o => o.companyId === id && A.valid(o)); return { n: os.length, total: os.reduce((a, o) => a + o.totals.net, 0), y: os.filter(o => o.createdAt > Date.now() - 365 * A.DAY).reduce((a, o) => a + o.totals.net, 0) }; };
    const pend = all.filter(c => c.status === 'pending');
    let body;
    if (tab === 'wnioski') {
      body = pend.length ? pend.map(c => `<div class="card pad mb"><div class="row between wrap"><div><h3 class="mb0">${esc(c.name)}</h3><span class="small muted">NIP ${esc(c.nip)} · ${esc(c.industry)} · ${esc(c.zip)} ${esc(c.city)} · wniosek ${u.ago(c.createdAt)}</span></div><span class="tag w">oczekuje</span></div>
        <div class="g-3 mt" style="font-size:14px"><div><span class="muted small">Osoba kontaktowa</span><br><b>${esc(c.contact)}</b><br>${esc(c.email)}<br>${esc(c.phone)}</div><div><span class="muted small">Deklarowane zakupy</span><br><b>${esc(c.volume)}</b></div><div><span class="muted small">Uwagi</span><br>${esc(c.note || '—')}</div></div>
        <form class="filterbar mt" data-approve="${c.id}" style="margin-bottom:0"><select name="group">${Object.keys(G).map(k => `<option value="${k}">${G[k].name} −${Math.round(G[k].disc * 100)}%</option>`).join('')}</select>
          <input class="input" name="limit" type="number" value="5000" step="1000" style="width:130px" aria-label="Limit kupiecki"><select name="terms">${[0, 7, 14, 21, 30].map(t => `<option value="${t}" ${t === 14 ? 'selected' : ''}>${t ? t + ' dni' : 'przedpłata'}</option>`).join('')}</select>
          <select name="manager"><option value="">— opiekun: dział B2B —</option>${staff.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
          <button class="btn sm ok">${I('check')}Zatwierdź</button><button type="button" class="btn sm line" data-reject="${c.id}">Odrzuć</button></form></div>`).join('')
        : `<div class="card empty">${I('check')}<h3>Brak wniosków do rozpatrzenia</h3></div>`;
    } else {
      const term = (q.q || '').toLowerCase();
      const list = all.filter(c => c.status !== 'pending' && c.status !== 'rejected' && (!q.g || c.group === q.g) && (!term || (c.name + ' ' + c.nip + ' ' + c.city).toLowerCase().includes(term))).map(c => Object.assign({ c, cr: DF.orders.creditInfo(c) }, stats(c.id))).sort((a, b) => b.y - a.y);
      body = `<form class="filterbar" data-f><input class="input grow" name="q" value="${esc(q.q || '')}" placeholder="Nazwa, NIP, miasto…"><select name="g"><option value="">Wszystkie grupy</option>${Object.keys(G).map(k => `<option value="${k}" ${q.g === k ? 'selected' : ''}>${G[k].name}</option>`).join('')}</select><input type="hidden" name="tab" value="firmy"><button class="btn sm dark">Filtruj</button></form>
        <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Firma</th><th>Grupa</th><th>Opiekun</th><th class="r">Obrót 12 mies. netto</th><th class="r">Zamówienia</th><th>Limit kupiecki</th><th>Termin</th><th>Status</th></tr></thead>
        <tbody>${list.map(({ c, cr, n, y }) => `<tr class="click" data-href="#/b2b/${c.id}"><td><b>${esc(c.name)}</b><br><span class="small muted">NIP ${esc(c.nip)} · ${esc(c.city)}</span></td><td><span class="tag ok">${esc(G[c.group].name)}</span></td><td class="small">${esc((staff.find(s => s.id === c.manager) || { name: '—' }).name)}</td><td class="r"><b>${u.money(y)}</b></td><td class="r">${n}</td>
          <td style="min-width:160px"><div class="small">${u.money(cr.used)} / ${u.money(c.limit)}</div><div class="prog ${cr.pct > 0.9 ? 'red' : cr.pct > 0.7 ? 'warn' : ''}"><i style="width:${cr.pct * 100}%"></i></div></td><td>${c.terms} dni</td><td>${c.status === 'active' ? '<span class="tag ok">aktywna</span>' : '<span class="tag r">zablokowana</span>'}</td></tr>`).join('')}</tbody></table></div></div>`;
    }
    const v = A.shell(path, 'Firmy B2B', 'Klienci firmowi, grupy rabatowe, limity kupieckie i wnioski o konto.', '', `<div class="tabs mb"><a href="#/b2b" class="${tab === 'firmy' ? 'on' : ''}">Firmy</a><a href="#/b2b?tab=wnioski" class="${tab === 'wnioski' ? 'on' : ''}">Wnioski ${pend.length ? `<span class="tag acc">${pend.length}</span>` : ''}</a></div>${body}`);
    const f = v.querySelector('[data-f]');
    if (f) f.onsubmit = e => { e.preventDefault(); location.hash = qlink('/b2b', {}, u.formData(e.target)); };
    v.querySelectorAll('[data-approve]').forEach(fm => fm.onsubmit = e => {
      e.preventDefault(); const d = u.formData(fm);
      DF.db.update('companies', fm.dataset.approve, { status: 'active', group: d.group, limit: +d.limit || 0, terms: +d.terms, manager: d.manager, approvedAt: Date.now() });
      DF.db.log('Zatwierdzono firmę B2B ' + DF.db.find('companies', fm.dataset.approve).name, me().name);
      u.toast('Firma zatwierdzona – klient może się już zalogować'); reload();
    });
    v.querySelectorAll('[data-reject]').forEach(b => b.onclick = () => u.confirm('Odrzucić wniosek tej firmy?', () => { DF.db.update('companies', b.dataset.reject, { status: 'rejected' }); u.toast('Wniosek odrzucony'); reload(); }, 'Odrzuć wniosek'));
  });

  A.on('/b2b/:id', (p, q, path) => {
    const c = DF.db.find('companies', p.id);
    if (!c) return A.shell(path, 'Nie znaleziono', '', '', '<div class="card empty">Firma nie istnieje.</div>');
    const G = DF.db.settings.groups;
    const staff = DF.db.list('users').filter(x => ['admin', 'sales'].includes(x.role));
    const orders = DF.db.list('orders').filter(o => o.companyId === c.id).sort((a, b) => b.createdAt - a.createdAt);
    const users = DF.db.list('users').filter(x => x.company === c.id);
    const cr = DF.orders.creditInfo(c);
    const invs = orders.map(DF.invoice.of).filter(i => i && i.state !== 'paid');
    const sp = Object.entries(c.special || {});
    const v = A.shell(path, esc(c.name), `NIP ${esc(c.nip)} · ${esc(c.street)}, ${esc(c.zip)} ${esc(c.city)} · ${esc(c.industry || '')}`, `<a class="btn line" href="#/b2b">← Firmy</a><a class="btn line" href="#/wiadomosci?firma=${c.id}">${I('msg')}Wiadomości</a>`, `
      <div class="kpis mb" style="grid-template-columns:repeat(4,1fr)">
        <div class="kpi"><div class="k">Obrót netto (łącznie)</div><div class="v">${u.money(orders.filter(A.valid).reduce((a, o) => a + o.totals.net, 0))}</div><div class="d muted">${orders.length} zamówień</div></div>
        <div class="kpi"><div class="k">Limit kupiecki</div><div class="v">${u.money(cr.free)}</div><div class="prog ${cr.pct > 0.9 ? 'red' : cr.pct > 0.7 ? 'warn' : ''}" style="margin-top:8px"><i style="width:${cr.pct * 100}%"></i></div><div class="d muted">wykorzystane ${u.money(cr.used)} z ${u.money(c.limit)}</div></div>
        <div class="kpi"><div class="k">Nierozliczone faktury</div><div class="v ${invs.some(i => i.state === 'overdue') ? 'red' : ''}">${u.money(invs.reduce((a, i) => a + i.amount, 0))}</div><div class="d muted">${invs.length} szt., po terminie: ${invs.filter(i => i.state === 'overdue').length}</div></div>
        <div class="kpi"><div class="k">Klient od</div><div class="v" style="font-size:20px">${u.date(c.createdAt)}</div></div>
      </div>
      <div class="g-2-1">
        <div class="stack">
          <div class="card"><div class="card-h"><h3>Ceny kontraktowe</h3><span class="small muted">mają pierwszeństwo przed rabatem grupowym</span></div><div class="card-b">
            <table class="t"><thead><tr><th>Produkt</th><th class="r">Cena katalogowa</th><th class="r">Cena kontraktowa</th><th class="r">Rabat</th><th></th></tr></thead><tbody>
            ${sp.map(([sku, price]) => { const f = DF.db.variant(sku); return f ? `<tr><td><b>${esc(f.p.name)} ${esc(f.p.matShort)} ${esc(f.v.label)}</b><br><span class="mono small muted">${esc(sku)}</span></td><td class="r">${u.money(f.v.price)}</td><td class="r"><b>${u.money(price)}</b></td><td class="r ok">−${Math.round((1 - price / f.v.price) * 100)}%</td><td class="r"><button class="icon-btn" data-rmsp="${esc(sku)}" aria-label="Usuń">${I('trash')}</button></td></tr>` : ''; }).join('') || '<tr><td colspan="5" class="muted">Brak cen kontraktowych – obowiązuje rabat grupowy.</td></tr>'}</tbody></table>
            <form class="filterbar mt" data-sp style="margin-bottom:0"><input class="input grow mono" name="sku" placeholder="SKU, np. DF-SR01-M10X50" list="allsku" required><input class="input" name="price" type="number" step="0.0001" placeholder="Cena netto" style="width:140px" required><button class="btn sm">${I('plus')}Dodaj</button></form>
            <datalist id="allsku">${DF.db.list('products').flatMap(x => x.variants.map(vv => `<option value="${esc(vv.sku)}">${esc(x.name + ' ' + x.matShort + ' ' + vv.label)}</option>`)).join('')}</datalist></div></div>
          <div class="card"><div class="card-h"><h3>Zamówienia</h3></div><div class="card-b table-wrap"><table class="t"><thead><tr><th>Numer</th><th>Data</th><th>Status</th><th>Płatność</th><th class="r">Netto</th></tr></thead>
            <tbody>${orders.slice(0, 12).map(o => { const inv = DF.invoice.of(o); return `<tr class="click" data-href="#/zamowienia/${o.id}"><td><b>${esc(o.no)}</b></td><td>${u.date(o.createdAt)}</td><td>${A.statusTag(o.status)}</td><td class="small">${inv ? `<span class="tag ${DF.invoice.STATE[inv.state][1]}">${DF.invoice.STATE[inv.state][0]}</span>` : ''}</td><td class="r">${u.money(o.totals.net)}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Brak zamówień</td></tr>'}</tbody></table></div></div>
        </div>
        <div class="stack">
          <form class="card pad" data-cf><h3>Warunki współpracy</h3><div class="stack mt">
            <label class="field">Grupa rabatowa<select name="group">${Object.keys(G).map(k => `<option value="${k}" ${c.group === k ? 'selected' : ''}>${G[k].name} (−${Math.round(G[k].disc * 100)}%)</option>`).join('')}</select></label>
            <label class="field">Limit kupiecki [zł]<input type="number" name="limit" step="1000" min="0" value="${c.limit}"></label>
            <label class="field">Termin płatności<select name="terms">${[0, 7, 14, 21, 30, 45, 60].map(t => `<option value="${t}" ${c.terms === t ? 'selected' : ''}>${t ? t + ' dni' : 'przedpłata'}</option>`).join('')}</select></label>
            <label class="field">Opiekun handlowy<select name="manager"><option value="">— dział B2B (brak osoby) —</option>${staff.map(s => `<option value="${s.id}" ${c.manager === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
            <label class="field">Status konta<select name="status"><option value="active" ${c.status === 'active' ? 'selected' : ''}>Aktywne</option><option value="blocked" ${c.status === 'blocked' ? 'selected' : ''}>Zablokowane (np. zaległości)</option></select></label>
            <label class="field">Notatka wewnętrzna<textarea name="notes" rows="3">${esc(c.notes || '')}</textarea></label>
            <button class="btn">Zapisz warunki</button></div></form>
          <div class="card pad"><h3>Użytkownicy (${users.length})</h3>${users.map(x => `<div class="row between" style="padding:6px 0"><span class="small"><b>${esc(x.name)}</b><br><span class="muted">${esc(x.email)}</span></span><span class="row" style="gap:6px"><span class="tag">${x.companyRole === 'owner' ? 'administrator' : 'kupujący'}</span><button class="btn sm ghost" data-setpw="${x.id}" title="Ustaw nowe hasło">${I('lock')}</button></span></div>`).join('')}</div>
          ${invs.length ? `<div class="card pad"><h3>Rozliczenia</h3>${invs.map(i => `<div class="row between" style="padding:6px 0"><span class="small"><b>${esc(i.no)}</b><br><span class="${i.state === 'overdue' ? 'red' : 'muted'}">termin ${u.date(i.due)}</span></span><span class="row" style="gap:6px"><b class="small">${u.money(i.amount)}</b><button class="btn sm line" data-pay="${i.order.id}">Zapłacona</button></span></div>`).join('')}</div>` : ''}
        </div>
      </div>`);
    v.querySelector('[data-cf]').onsubmit = e => { e.preventDefault(); const d = u.formData(e.target); DF.db.update('companies', c.id, { group: d.group, limit: +d.limit || 0, terms: +d.terms, manager: d.manager, status: d.status, notes: d.notes }); DF.db.log('Zmieniono warunki firmy ' + c.name, me().name); u.toast('Warunki zapisane'); reload(); };
    v.querySelector('[data-sp]').onsubmit = e => {
      e.preventDefault(); const d = u.formData(e.target);
      const f = DF.db.variant(d.sku); if (!f) { u.toast('Nie ma takiego SKU.', 'err'); return; }
      c.special = c.special || {}; c.special[d.sku] = Math.round((+d.price) * 10000) / 10000; DF.db.save(); u.toast('Dodano cenę kontraktową'); reload();
    };
    v.querySelectorAll('[data-rmsp]').forEach(b => b.onclick = () => { delete c.special[b.dataset.rmsp]; DF.db.save(); reload(); });
    v.querySelectorAll('[data-setpw]').forEach(b => b.onclick = () => setPassword(DF.db.find('users', b.dataset.setpw)));
    v.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => { const o = DF.db.find('orders', b.dataset.pay); o.paid = true; o.history.push({ at: Date.now(), status: o.status, by: me().name, note: 'Zaksięgowano wpłatę' }); DF.db.save(); u.toast('Faktura rozliczona'); reload(); });
  });

  /* ================= WIADOMOŚCI ================= */
  const TYPES = { b2b: ['Panel B2B', 'dark'], kontakt: ['Formularz kontaktowy', ''], wycena: ['Zapytanie ofertowe', 'acc'] };
  const TST = { nowa: ['Nowa', 'w'], w_toku: ['W toku', 'acc'], zamknieta: ['Zamknięta', ''] };
  A.on('/wiadomosci', (p, q, path) => threadView(p, q, path));
  A.on('/wiadomosci/:id', (p, q, path) => threadView(p, q, path));
  function threadView(p, q, path) {
    const list = DF.db.list('threads').filter(t => (!q.type || t.type === q.type) && (!q.status || t.status === q.status) && (!q.firma || t.companyId === q.firma))
      .sort((a, b) => b.messages[b.messages.length - 1].at - a.messages[a.messages.length - 1].at);
    const sel = p.id ? DF.db.find('threads', p.id) : list[0];
    const comp = sel && sel.companyId ? DF.db.find('companies', sel.companyId) : null;
    const v = A.shell(path, 'Wiadomości', 'Formularze kontaktowe, zapytania ofertowe i wiadomości z panelu B2B w jednym miejscu.', '', `
      <div class="filterbar"><div class="tabs">${[['', 'Wszystkie'], ['b2b', 'Panel B2B'], ['wycena', 'Wyceny'], ['kontakt', 'Kontakt']].map(([k, t]) => `<a href="${qlink('/wiadomosci', q, { type: k })}" class="${(q.type || '') === k ? 'on' : ''}">${t}</a>`).join('')}</div>
        <div class="tabs">${[['', 'Każdy status'], ['nowa', 'Nowe'], ['w_toku', 'W toku'], ['zamknieta', 'Zamknięte']].map(([k, t]) => `<a href="${qlink('/wiadomosci', q, { status: k })}" class="${(q.status || '') === k ? 'on' : ''}">${t}</a>`).join('')}</div></div>
      <div class="grid" style="grid-template-columns:360px 1fr;align-items:start">
        <div class="card" style="padding:8px;max-height:75vh;overflow:auto">${list.map(t => { const last = t.messages[t.messages.length - 1]; return `<a href="${qlink('/wiadomosci/' + t.id, q, {})}" style="display:block;padding:12px;border-radius:12px;${sel && sel.id === t.id ? 'background:var(--chip)' : ''}">
          <div class="row between"><span class="tag ${TYPES[t.type][1]}">${TYPES[t.type][0]}</span><span class="tag ${TST[t.status][1]}">${TST[t.status][0]}</span></div>
          <b class="small" style="display:block;margin-top:6px">${esc(t.subject)}</b><div class="small muted">${esc(t.from.company || (t.companyId ? (DF.db.find('companies', t.companyId) || {}).name : '') || t.from.name)}</div>
          <div class="tiny soft">${u.ago(last.at)}${last.by === 'client' && t.status !== 'zamknieta' ? ' · <b class="warn">czeka na odpowiedź</b>' : ''}${t.urgent ? ' · <b class="red">pilne</b>' : ''}</div></a>`; }).join('') || '<p class="muted" style="padding:12px">Brak wiadomości.</p>'}</div>
        <div class="card pad">${sel ? `
          <div class="row between wrap"><div><h3 class="mb0">${esc(sel.subject)}</h3><span class="small muted">${TYPES[sel.type][0]} · ${u.dateTime(sel.createdAt)}</span></div>
            <select class="input" style="width:auto" data-tst>${Object.keys(TST).map(k => `<option value="${k}" ${sel.status === k ? 'selected' : ''}>${TST[k][0]}</option>`).join('')}</select></div>
          <div class="row wrap mt small" style="gap:18px;background:var(--bg);border-radius:12px;padding:10px 14px"><span>${I('user')} <b>${esc(sel.from.name)}</b></span><a class="link" href="mailto:${esc(sel.from.email)}">${esc(sel.from.email)}</a>${sel.from.phone ? `<span>${I('phone')} ${esc(sel.from.phone)}</span>` : ''}${comp ? `<a class="link" href="#/b2b/${comp.id}">${I('building')} ${esc(comp.name)}</a>` : sel.from.company ? `<span>${esc(sel.from.company)}</span>` : ''}${sel.attachment ? (sel.attachment.id ? `<a class="tag" href="${DF.db.fileUrl(sel.attachment.id)}">${I('download')} ${esc(sel.attachment.name)}</a>` : `<span class="tag">${I('file')} ${esc(sel.attachment)}</span>`) : ''}${sel.order ? `<span class="tag">Zam. ${esc(sel.order)}</span>` : ''}${sel.meta && sel.meta.place ? `<span>Dostawa: ${esc(sel.meta.place)} · ${esc(sel.meta.when)}</span>` : ''}</div>
          <div class="thread mt">${sel.messages.map(m => `<div class="bubble ${m.by === 'staff' ? 'me' : 'them'}">${esc(m.text).replace(/\n/g, '<br>')}<div class="meta">${esc(m.name)} · ${u.dateTime(m.at)}</div></div>`).join('')}</div>
          <form class="mt" data-rep><label class="field">Odpowiedź ${sel.type === 'b2b' || sel.companyId ? '(klient zobaczy ją w panelu B2B)' : '(zapiszemy ją w historii i otworzymy wiadomość e-mail do klienta)'}<textarea name="text" rows="4" required placeholder="Dzień dobry, …"></textarea></label>
            <div class="row between mt wrap"><div class="row">${['Dziękujemy, sprawdzamy i wracamy z odpowiedzią do końca dnia.', 'W załączeniu oferta zgodnie z zapytaniem.'].map((t, i) => `<button type="button" class="btn sm ghost" data-tpl="${esc(t)}">Szablon ${i + 1}</button>`).join('')}</div><button class="btn">${I('send')}Wyślij odpowiedź</button></div></form>` : '<div class="empty">Wybierz wątek z listy.</div>'}</div>
      </div>`);
    if (!sel) return;
    v.querySelector('[data-tst]').onchange = e => { sel.status = e.target.value; DF.db.save(); u.toast('Status zmieniony'); reload(); };
    v.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => { v.querySelector('[name=text]').value = b.dataset.tpl; });
    v.querySelector('[data-rep]').onsubmit = e => {
      e.preventDefault(); const text = e.target.text.value.trim(); if (!text) return;
      sel.messages.push({ by: 'staff', name: me().name, at: Date.now(), text }); sel.status = 'w_toku'; sel.readByClient = false; DF.db.save();
      DF.db.log('Odpowiedź na wiadomość: ' + sel.subject, me().name);
      if (!(sel.type === 'b2b' || sel.companyId)) {
        // klient bez panelu – odpowiedź idzie e-mailem z programu pocztowego
        location.href = 'mailto:' + encodeURIComponent(sel.from.email) + '?subject=' + encodeURIComponent('Re: ' + sel.subject) + '&body=' + encodeURIComponent(text);
        u.toast('Odpowiedź zapisana – wyślij ją w programie pocztowym');
      } else u.toast('Odpowiedź wysłana do panelu klienta');
      reload();
    };
  }

  /* ================= KODY RABATOWE ================= */
  A.on('/rabaty', (p, q, path) => {
    const list = DF.db.list('coupons');
    const v = A.shell(path, 'Kody rabatowe', 'Kody dla klientów detalicznych (nie łączą się z cenami B2B).', `<button class="btn" data-new>${I('plus')}Nowy kod</button>`, `
      <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Kod</th><th>Rabat</th><th>Warunki</th><th class="r">Użycia</th><th>Ważny do</th><th>Opis</th><th>Aktywny</th><th></th></tr></thead>
        <tbody>${list.map(c => `<tr><td><b class="mono">${esc(c.code)}</b></td><td>${c.type === 'pct' ? '−' + c.value + '%' : 'darmowa dostawa'}${c.cat ? `<br><span class="small muted">tylko ${DF.db.category(c.cat).name}</span>` : ''}</td><td class="small">od ${u.money(c.min)}</td><td class="r">${c.uses}${c.limit ? ' / ' + c.limit : ''}</td><td class="small ${c.expires && c.expires < Date.now() ? 'red' : ''}">${c.expires ? u.date(c.expires) : 'bezterminowo'}</td><td class="small">${esc(c.note || '')}</td>
          <td><label class="switch"><input type="checkbox" data-tg="${c.id}" ${c.active ? 'checked' : ''}><span></span></label></td><td class="r"><button class="icon-btn" data-ed="${c.id}" aria-label="Edytuj">${I('edit')}</button><button class="icon-btn" data-rm="${c.id}" aria-label="Usuń">${I('trash')}</button></td></tr>`).join('')}</tbody></table></div></div>`);
    v.querySelectorAll('[data-tg]').forEach(c => c.onchange = () => { DF.db.update('coupons', c.dataset.tg, { active: c.checked }); u.toast('Zapisano'); });
    v.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => u.confirm('Usunąć kod?', () => { DF.db.remove('coupons', b.dataset.rm); reload(); }, 'Usuń'));
    const edit = c => u.modal({
      title: c ? 'Edytuj kod' : 'Nowy kod rabatowy',
      body: `<form class="form-grid" data-k>${S.field('Kod', 'code', { required: true, value: c ? c.code : '', ph: 'np. WIOSNA15' })}
        <label class="field">Typ<select name="type"><option value="pct" ${c && c.type === 'pct' ? 'selected' : ''}>Procent</option><option value="ship" ${c && c.type === 'ship' ? 'selected' : ''}>Darmowa dostawa</option></select></label>
        ${S.field('Wartość [%]', 'value', { type: 'number', value: c ? c.value : 10 })}${S.field('Minimalna kwota [zł brutto]', 'min', { type: 'number', value: c ? c.min : 0 })}
        ${S.field('Limit użyć (0 = bez limitu)', 'limit', { type: 'number', value: c ? c.limit : 0 })}${S.field('Ważny dni od dziś', 'days', { type: 'number', value: c && c.expires ? Math.max(0, Math.ceil((c.expires - Date.now()) / A.DAY)) : 30 })}
        <label class="field full">Tylko kategoria<select name="cat"><option value="">Wszystkie</option>${DF.catalog.categories.map(k => `<option value="${k.id}" ${c && c.cat === k.id ? 'selected' : ''}>${k.name}</option>`).join('')}</select></label>
        ${S.field('Opis wewnętrzny', 'note', { full: true, value: c ? c.note : '' })}</form>`,
      actions: '<button class="btn line" data-close>Anuluj</button><button class="btn" data-ok>Zapisz</button>',
      onOpen(el, close) {
        el.querySelector('[data-ok]').onclick = () => {
          const f = el.querySelector('[data-k]'); if (!S.validate(f)) return; const d = u.formData(f);
          const code = d.code.toUpperCase().replace(/\s/g, '');
          if (DF.db.list('coupons').some(x => x.code === code && (!c || x.id !== c.id))) { u.toast('Taki kod już istnieje.', 'err'); return; }
          const obj = { code, type: d.type, value: +d.value || 0, min: +d.min || 0, limit: +d.limit || 0, expires: Date.now() + (+d.days || 30) * A.DAY, cat: d.cat || undefined, note: d.note };
          if (c) DF.db.update('coupons', c.id, obj); else DF.db.insert('coupons', Object.assign({ id: u.uid('k'), uses: 0, active: true }, obj));
          close(); u.toast('Kod zapisany'); reload();
        };
      }
    });
    v.closest('.adm-body').querySelector('[data-new]').onclick = () => edit(null);
    v.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => edit(DF.db.find('coupons', b.dataset.ed)));
  });

  /* ================= UŻYTKOWNICY I ROLE ================= */
  A.on('/uzytkownicy', (p, q, path) => {
    const role = q.role || 'staff';
    const list = DF.db.list('users').filter(x => role === 'staff' ? ['admin', 'sales', 'warehouse'].includes(x.role) : x.role === role);
    const v = A.shell(path, 'Użytkownicy i role', 'Konta zespołu i klientów. Rola decyduje o dostępie do sekcji panelu.', `<button class="btn" data-new>${I('plus')}Dodaj opiekuna</button>`, `
      <div class="tabs mb">${[['staff', 'Zespół'], ['b2b', 'Użytkownicy B2B'], ['customer', 'Klienci']].map(([k, t]) => `<a href="#/uzytkownicy?role=${k}" class="${role === k ? 'on' : ''}">${t} (${DF.db.list('users').filter(x => k === 'staff' ? ['admin', 'sales', 'warehouse'].includes(x.role) : x.role === k).length})</a>`).join('')}</div>
      ${role === 'staff' ? `<div class="notice mb small">${I('info')}<div><b>Zespół</b> to opiekunowie handlowi przypisywani firmom B2B – klient widzi w panelu imię, telefon i e-mail opiekuna. Do panelu administracyjnego wchodzi się pod adresem <b>/admin</b> kodem dostępu ustawionym na serwerze (zmienna ADMIN_CODE).</div></div>` : ''}
      <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Osoba</th><th>E-mail</th><th>Rola</th>${role === 'b2b' ? '<th>Firma</th>' : ''}<th>Utworzono</th><th>Ostatnie logowanie</th><th>Status</th></tr></thead>
        <tbody>${list.slice(0, 200).map(x => `<tr><td><b>${esc(x.name)}</b>${x.id === me().id ? ' <span class="tag acc">Ty</span>' : ''}</td><td>${esc(x.email)}</td>
          <td>${role === 'staff' && x.id !== me().id ? `<select class="input" style="width:auto" data-role="${x.id}">${['admin', 'sales', 'warehouse'].map(r => `<option value="${r}" ${x.role === r ? 'selected' : ''}>${A.ROLES[r]}</option>`).join('')}</select>` : A.ROLES[x.role]}</td>
          ${role === 'b2b' ? `<td><a class="link" href="#/b2b/${x.company}">${esc((DF.db.find('companies', x.company) || { name: '—' }).name)}</a></td>` : ''}
          <td class="small">${u.date(x.createdAt)}</td><td class="small">${x.lastLogin ? u.dateTime(x.lastLogin) : '—'}</td>
          <td>${x.id === me().id ? '' : `<label class="switch" title="Konto aktywne"><input type="checkbox" data-act="${x.id}" ${x.blocked ? '' : 'checked'}><span></span></label>`}</td></tr>`).join('')}</tbody></table></div></div>`);
    v.querySelectorAll('[data-role]').forEach(s => s.onchange = () => { DF.db.update('users', s.dataset.role, { role: s.value }); DF.db.log('Zmiana roli: ' + DF.db.find('users', s.dataset.role).email + ' → ' + A.ROLES[s.value], me().name); u.toast('Rola zmieniona'); });
    v.querySelectorAll('[data-act]').forEach(c => c.onchange = () => { DF.db.update('users', c.dataset.act, { blocked: !c.checked }); u.toast(c.checked ? 'Konto aktywne' : 'Konto zablokowane'); });
    v.closest('.adm-body').querySelector('[data-new]').onclick = () => u.modal({
      title: 'Nowy pracownik', body: `<form class="stack" data-n>${S.field('Imię i nazwisko', 'name', { required: true })}${S.field('E-mail', 'email', { required: true, type: 'email' })}${S.field('Telefon', 'phone', {})}<label class="field">Rola<select name="role"><option value="sales">Handlowiec / opiekun B2B</option><option value="warehouse">Magazyn</option><option value="admin">Kierownik</option></select></label></form>`,
      actions: '<button class="btn line" data-close>Anuluj</button><button class="btn" data-ok>Dodaj</button>',
      onOpen(el, close) { el.querySelector('[data-ok]').onclick = () => { const f = el.querySelector('[data-n]'); if (!S.validate(f)) return; const d = u.formData(f); if (DF.db.list('users').some(x => x.email === d.email)) { u.toast('Ten e-mail ma już konto.', 'err'); return; } DF.db.insert('users', Object.assign({ id: u.uid('u'), createdAt: Date.now() }, d)); DF.db.log('Dodano pracownika ' + d.email, me().name); close(); reload(); }; }
    });
  });

  /* ================= USTAWIENIA ================= */
  A.on('/ustawienia', (p, q, path) => {
    const s = DF.db.settings;
    const v = A.shell(path, 'Ustawienia', 'Dane sklepu, dostawa, płatności i program B2B.', '', `
      <form data-s><div class="g-1-1">
        <div class="card pad"><h3>Dane sklepu</h3><div class="form-grid mt">
          ${[['name', 'Nazwa'], ['legal', 'Pełna nazwa firmy'], ['street', 'Ulica'], ['city', 'Kod i miasto'], ['phone', 'Telefon'], ['email', 'E-mail'], ['b2bEmail', 'E-mail działu B2B'], ['hours', 'Godziny otwarcia'], ['nip', 'NIP'], ['bank', 'Numer konta']].map(([k, t]) => `<label class="field ${k === 'legal' || k === 'bank' ? 'full' : ''}">${t}<input name="shop.${k}" value="${esc(s.shop[k])}"></label>`).join('')}
        </div></div>
        <div class="stack">
          <div class="card pad"><h3>Dostawa</h3><table class="t mt"><thead><tr><th>Metoda</th><th>Cena brutto</th><th>Maks. waga</th><th>Aktywna</th></tr></thead><tbody>
            ${s.shipping.map((m, i) => `<tr><td><b>${esc(m.name)}</b><br><span class="small muted">${esc(m.eta)}</span></td><td><input class="input" type="number" step="0.01" name="ship.${i}.price" value="${m.price}" style="width:100px"></td><td><input class="input" type="number" name="ship.${i}.maxKg" value="${m.maxKg}" style="width:100px"></td><td><label class="switch"><input type="checkbox" name="ship.${i}.active" ${m.active ? 'checked' : ''}><span></span></label></td></tr>`).join('')}</tbody></table>
            <div class="form-grid mt"><label class="field">Darmowa dostawa od (B2C, brutto)<input type="number" name="freeShipping" value="${s.freeShipping}"></label><label class="field">Darmowa dostawa od (B2B, netto)<input type="number" name="freeShippingB2B" value="${s.freeShippingB2B}"></label><label class="field">Wysyłka tego samego dnia do godz.<input name="cutoff" value="${esc(s.cutoff)}"></label></div></div>
          <div class="card pad"><h3>Płatności</h3>${s.payments.map((m, i) => `<label class="row between" style="padding:6px 0"><span>${esc(m.name)}${m.fee ? ` <span class="small muted">(+${u.money(m.fee)})</span>` : ''}</span><span class="switch"><input type="checkbox" name="pay.${i}.active" ${m.active ? 'checked' : ''}><span></span></span></label>`).join('')}
            <p class="small muted mb0">Integracja: Przelewy24 / PayU (klucze API w konfiguracji serwera).</p></div>
        </div>
      </div>
      <div class="g-1-1 mt">
        <div class="card pad"><h3>Grupy rabatowe B2B</h3><table class="t mt"><thead><tr><th>Grupa</th><th>Nazwa</th><th>Rabat [%]</th><th class="r">Firm</th></tr></thead><tbody>
          ${Object.keys(s.groups).map(k => `<tr><td><b>${k}</b></td><td><input class="input" name="grp.${k}.name" value="${esc(s.groups[k].name)}"></td><td><input class="input" type="number" step="1" name="grp.${k}.disc" value="${Math.round(s.groups[k].disc * 100)}" style="width:90px"></td><td class="r">${DF.db.list('companies').filter(c => c.group === k && c.status === 'active').length}</td></tr>`).join('')}</tbody></table></div>
        <div class="card pad"><h3>Rabaty ilościowe (wszyscy klienci)</h3><table class="t mt"><thead><tr><th>Od ilości [szt.]</th><th>Rabat [%]</th></tr></thead><tbody>
          ${s.tiers.map((t, i) => `<tr><td><input class="input" type="number" name="tier.${i}.min" value="${t.min}" style="width:120px" ${i === 0 ? 'readonly' : ''}></td><td><input class="input" type="number" step="0.5" name="tier.${i}.d" value="${Math.round(t.d * 1000) / 10}" style="width:90px"></td></tr>`).join('')}</tbody></table></div>
      </div>
      <div class="row mt"><button class="btn lg">${I('check')}Zapisz ustawienia</button></div></form>
      <div class="card pad mt"><h3>Kopia zapasowa</h3><p class="muted">Eksport danych sklepu (produkty, zamówienia, klienci, firmy, wiadomości) do pliku JSON – bez haseł. Pełne kopie bazy wykonuj też w MongoDB (Railway → Backups).</p>
        <div class="row wrap"><button class="btn line" data-exp>${I('download')}Eksport danych (JSON)</button></div></div>`);
    v.querySelector('[data-s]').onsubmit = e => {
      e.preventDefault();
      const f = e.target;
      f.querySelectorAll('[name]').forEach(el => {
        const path2 = el.name.split('.'); const val = el.type === 'checkbox' ? el.checked : el.value;
        if (path2[0] === 'shop') s.shop[path2[1]] = val;
        else if (path2[0] === 'ship') s.shipping[+path2[1]][path2[2]] = path2[2] === 'active' ? val : +val;
        else if (path2[0] === 'pay') s.payments[+path2[1]].active = val;
        else if (path2[0] === 'grp') s.groups[path2[1]][path2[2]] = path2[2] === 'disc' ? (+val || 0) / 100 : val;
        else if (path2[0] === 'tier') s.tiers[+path2[1]][path2[2]] = path2[2] === 'd' ? (+val || 0) / 100 : +val;
        else if (['freeShipping', 'freeShippingB2B'].includes(path2[0])) s[path2[0]] = +val;
        else if (path2[0] === 'cutoff') s.cutoff = val;
      });
      DF.db.save(); u.toast('Ustawienia zapisane');
    };
    v.querySelector('[data-exp]').onclick = () => u.download('d-forge-kopia-' + u.dayKey(Date.now()) + '.json', JSON.stringify(DF.db.state, null, 1), 'application/json');
  });

  /* ================= DZIENNIK ================= */
  A.on('/dziennik', (p, q, path) => {
    const pg = u.paginate(DF.db.list('log'), +q.page || 1, 50);
    A.shell(path, 'Dziennik zdarzeń', 'Kto i kiedy zmienił dane w sklepie.', '', `<div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Kiedy</th><th>Kto</th><th>Zdarzenie</th></tr></thead>
      <tbody>${pg.items.map(l => `<tr><td class="small nowrap">${u.dateTime(l.at)}</td><td class="small">${esc(l.by)}</td><td>${esc(l.text)}</td></tr>`).join('')}</tbody></table></div></div>${u.pager(pg, i => '#/dziennik?page=' + i)}`);
  });

  /* ================= WYSZUKIWANIE GLOBALNE ================= */
  A.on('/szukaj', (p, q, path) => {
    const t = (q.q || '').toLowerCase().trim();
    const orders = t ? DF.db.list('orders').filter(o => (o.no + ' ' + o.customer.name + ' ' + o.customer.email + ' ' + (o.customer.nip || '')).toLowerCase().includes(t)).slice(0, 10) : [];
    const prods = t ? S.search(t, 10) : [];
    const users = t ? DF.db.list('users').filter(x => (x.name + ' ' + x.email).toLowerCase().includes(t)).slice(0, 10) : [];
    const comps = t ? DF.db.list('companies').filter(c => (c.name + ' ' + c.nip).toLowerCase().includes(t)).slice(0, 10) : [];
    A.shell(path, 'Wyniki wyszukiwania', `„${esc(q.q || '')}”`, '', `<div class="g-1-1">
      <div class="card pad"><h3>Zamówienia (${orders.length})</h3>${orders.map(o => `<a class="row between" style="padding:6px 0" href="#/zamowienia/${o.id}"><span><b>${esc(o.no)}</b> · ${esc(o.customer.name)}</span>${A.statusTag(o.status)}</a>`).join('') || '<p class="muted small">Brak</p>'}</div>
      <div class="card pad"><h3>Produkty (${prods.length})</h3>${prods.map(r => `<a style="display:block;padding:6px 0" href="#/produkty/${r.p.id}"><b>${esc(r.p.name)} ${esc(r.p.matShort)}</b>${r.v ? ' · ' + esc(r.v.label) : ''}</a>`).join('') || '<p class="muted small">Brak</p>'}</div>
      <div class="card pad"><h3>Firmy B2B (${comps.length})</h3>${comps.map(c => `<a style="display:block;padding:6px 0" href="#/b2b/${c.id}"><b>${esc(c.name)}</b> · NIP ${esc(c.nip)}</a>`).join('') || '<p class="muted small">Brak</p>'}</div>
      <div class="card pad"><h3>Osoby (${users.length})</h3>${users.map(x => `<a style="display:block;padding:6px 0" href="${x.role === 'customer' ? '#/klienci/' + x.id : x.role === 'b2b' ? '#/b2b/' + x.company : '#/uzytkownicy'}"><b>${esc(x.name)}</b> · ${esc(x.email)} <span class="tag">${A.ROLES[x.role]}</span></a>`).join('') || '<p class="muted small">Brak</p>'}</div></div>`);
  });

  // dane z serwera: przy każdej zmianie widoku dociągamy świeże (nowe zamówienia, wiadomości)
  window.addEventListener('hashchange', () => { DF.db.fresh(15000).then(A.render); });
  window.addEventListener('df:data', A.render);
  DF.db.boot().then(A.render).catch(err => {
    document.getElementById('app').innerHTML = `<div class="login-adm"><div class="card pad-lg"><h1 class="h3">Brak połączenia z serwerem</h1><p class="muted">${esc(err.message)}</p><button class="btn" onclick="location.reload()">Spróbuj ponownie</button></div></div>`;
  });
})();
