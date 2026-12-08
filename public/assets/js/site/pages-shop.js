/* D-Forge · sklep: lista produktów z filtrami, karta produktu, koszyk, kasa, potwierdzenie. */
DF.pages = DF.pages || {};
(function () {
  const u = DF.u, esc = u.esc, I = u.icon, S = DF.site;
  const cats = DF.catalog.categories;

  /* ---------------- lista produktów ---------------- */
  DF.pages.shop = function (params, q) {
    const company = DF.auth.company();
    const cat = params.cat ? DF.db.category(params.cat) : null;
    if (params.cat && !cat) return DF.pages.notFound();
    let base = q.q ? S.search(q.q).map(r => r.p) : DF.db.list('products').filter(p => p.active);
    if (cat) base = base.filter(p => p.cat === cat.id);

    const sel = k => (q[k] || '').split(',').filter(Boolean);
    const fMat = sel('mat'), fNorm = sel('norm'), fSize = sel('size');
    const match = (p, skip) =>
      (skip === 'mat' || !fMat.length || fMat.includes(p.matShort)) &&
      (skip === 'norm' || !fNorm.length || fNorm.includes(p.norm)) &&
      (skip === 'size' || !fSize.length || p.variants.some(v => fSize.includes(v.size))) &&
      (!q.stock || DF.db.stockOf(p) > 0);
    let list = base.filter(p => match(p));

    const count = (key, fn) => {
      const m = new Map();
      base.filter(p => match(p, key)).forEach(p => [].concat(fn(p)).forEach(x => m.set(x, (m.get(x) || 0) + 1)));
      return [...m.entries()];
    };
    const mats = count('mat', p => p.matShort).sort((a, b) => b[1] - a[1]);
    const norms = count('norm', p => p.norm).sort((a, b) => b[1] - a[1]);
    const sizeOrder = s => { const n = parseFloat(String(s).replace(/[^\d.,]/g, '').replace(',', '.')); return (String(s).startsWith('M') ? 0 : 1000) + n; };
    const sizes = count('size', p => [...new Set(p.variants.map(v => v.size))]).sort((a, b) => sizeOrder(a[0]) - sizeOrder(b[0]));

    const sort = q.sort || 'pop';
    const views = DF.db.state.views;
    const minP = p => DF.db.minPrice(p);
    list.sort({
      pop: (a, b) => (b.tags.includes('bestseller') - a.tags.includes('bestseller')) || ((views[b.id] || 0) - (views[a.id] || 0)),
      asc: (a, b) => minP(a) - minP(b), desc: (a, b) => minP(b) - minP(a),
      name: (a, b) => a.name.localeCompare(b.name, 'pl'), new: (a, b) => b.createdAt - a.createdAt
    }[sort] || (() => 0));
    const pg = u.paginate(list, +q.page || 1, 12);
    const view = q.view === 'list' ? 'list' : 'grid';

    const link = patch => {
      const nq = Object.assign({}, q, patch);
      Object.keys(nq).forEach(k => { if (nq[k] === '' || nq[k] == null) delete nq[k]; });
      const s = new URLSearchParams(nq).toString();
      return '#/sklep' + (cat ? '/' + cat.id : '') + (s ? '?' + s : '');
    };
    const toggle = (key, val) => { const a = sel(key); const i = a.indexOf(val); i >= 0 ? a.splice(i, 1) : a.push(val); return link({ [key]: a.join(','), page: '' }); };
    const active = [...fMat.map(v => ['mat', v]), ...fNorm.map(v => ['norm', v]), ...fSize.map(v => ['size', v])];
    const title = q.q ? `Wyniki dla „${esc(q.q)}”` : cat ? cat.name : 'Wszystkie produkty';

    S.mount(`<div class="wrap">
      ${S.crumbs(cat ? [['Sklep', '#/sklep'], [cat.name]] : [['Sklep']])}
      ${cat ? `<div class="cat-hero"><div><div class="eyebrow">Kategoria</div><h1 class="h2">${cat.name}</h1><p class="lead mb0">${esc(cat.lead)}</p></div><div class="studio">${u.render(cat.icon)}</div></div>`
        : `<h1 class="h2">${title}</h1>`}
      <div class="cat-strip"><a href="#/sklep" class="${!cat ? 'on' : ''}">${I('grid')} Wszystko</a>${cats.map(c => `<a href="#/sklep/${c.id}" class="${cat && cat.id === c.id ? 'on' : ''}"><span class="studio">${u.render(c.icon)}</span>${c.name}</a>`).join('')}</div>
      <div class="shop">
        <aside class="filters" aria-label="Filtry">
          <h4>Dostępność</h4>
          <a class="check" href="${link({ stock: q.stock ? '' : '1', page: '' })}"><input type="checkbox" ${q.stock ? 'checked' : ''} tabindex="-1">Tylko dostępne od ręki</a>
          ${mats.length > 1 || fMat.length ? `<h4>Materiał</h4>${mats.map(([m, n]) => `<a class="check" href="${toggle('mat', m)}"><input type="checkbox" ${fMat.includes(m) ? 'checked' : ''} tabindex="-1">${esc(m)}<span class="n">${n}</span></a>`).join('')}` : ''}
          ${norms.length > 1 || fNorm.length ? `<h4>Norma</h4>${norms.map(([m, n]) => `<a class="check" href="${toggle('norm', m)}"><input type="checkbox" ${fNorm.includes(m) ? 'checked' : ''} tabindex="-1">${esc(m)}<span class="n">${n}</span></a>`).join('')}` : ''}
          ${sizes.length > 1 ? `<h4>Rozmiar</h4><div class="chips">${sizes.slice(0, 30).map(([s]) => `<a class="chip ${fSize.includes(s) ? 'on' : ''}" href="${toggle('size', s)}">${esc(s)}</a>`).join('')}</div>` : ''}
          ${active.length || q.stock ? `<a class="btn line sm block mt" href="${link({ mat: '', norm: '', size: '', stock: '', page: '' })}">Wyczyść filtry</a>` : ''}
          <div class="notice mt small">${I('info')}<div>Nie widzisz rozmiaru? <a class="link" href="#/wycena">Zapytaj o wycenę</a> – sprowadzimy go.</div></div>
        </aside>
        <div>
          <div class="toolbar">
            <div class="row wrap"><b>${pg.total} ${u.plural(pg.total, 'produkt', 'produkty', 'produktów')}</b>
              ${active.map(([k, v]) => `<a class="tag acc" href="${toggle(k, v)}">${esc(v)} ${I('x', 'sm')}</a>`).join('')}</div>
            <div class="row">
              <label class="sr" for="sort">Sortowanie</label>
              <select id="sort" data-sort>${[['pop', 'Najpopularniejsze'], ['asc', 'Cena: od najniższej'], ['desc', 'Cena: od najwyższej'], ['name', 'Nazwa A–Z'], ['new', 'Najnowsze']].map(([k, t]) => `<option value="${k}" ${k === sort ? 'selected' : ''}>${t}</option>`).join('')}</select>
              <div class="tabs"><a class="${view === 'grid' ? 'on' : ''}" href="${link({ view: '' })}" aria-label="Siatka">${I('grid')}</a><a class="${view === 'list' ? 'on' : ''}" href="${link({ view: 'list' })}" aria-label="Lista">${I('list')}</a></div>
            </div>
          </div>
          ${pg.items.length ? `<div class="pgrid ${view === 'list' ? 'plist' : ''}">${pg.items.map(p => S.productCard(p, company)).join('')}</div>`
            : `<div class="card empty">${I('search')}<h3>Brak produktów dla wybranych filtrów</h3><p>Zmień filtry albo <a class="link" href="#/wycena">wyślij zapytanie</a> – znajdziemy to dla Ciebie.</p></div>`}
          ${u.pager(pg, i => link({ page: i }))}
        </div>
      </div></div>`, title.replace(/<[^>]+>/g, ''), DF.keepScroll);
    DF.keepScroll = false;
    document.querySelector('[data-sort]').onchange = e => { location.hash = link({ sort: e.target.value, page: '' }); };
    document.querySelectorAll('.filters a, .toolbar .tag, .toolbar .tabs a').forEach(a => a.addEventListener('click', () => { DF.keepScroll = true; }));
  };

  /* ---------------- karta produktu ---------------- */
  DF.pages.product = function (params, q) {
    const p = DF.db.product(params.slug);
    if (!p || !p.active) return DF.pages.notFound();
    DF.db.trackView(p.id);
    const company = DF.auth.company();
    const cat = DF.db.category(p.cat);
    // domyślnie popularny rozmiar (M10 / M8), a nie najmniejszy
    let cur = p.variants.find(v => v.sku === q.v) || ['M10', 'M8'].map(s => p.variants.find(v => v.size === s && v.stock > 0)).find(Boolean) ||
      p.variants.filter(v => v.stock > 0)[Math.floor(p.variants.filter(v => v.stock > 0).length / 3)] || p.variants[0];
    let qty = cur.pack > 1 && cur.pack <= 100 ? cur.pack : 1;
    const sizes = [...new Set(p.variants.map(v => v.size))];
    const hasLen = p.variants.some(v => v.len) && p.variants.length > sizes.length;

    const lists = company ? DF.db.list('lists').filter(l => l.companyId === company.id) : [];
    const related = DF.db.list('products').filter(x => x.cat === p.cat && x.id !== p.id && x.active).slice(0, 4);
    const related2 = DF.db.list('products').filter(x => x.cat === (p.cat === 'sruby' ? 'nakretki' : 'sruby') && x.matShort === p.matShort).slice(0, 2);

    S.mount(`<div class="wrap">
      ${S.crumbs([['Sklep', '#/sklep'], [cat.name, '#/sklep/' + cat.id], [p.name + ' ' + p.matShort]])}
      <div class="pp">
        <div class="gallery">
          <div class="studio main" data-main>${u.render(p.icon)}</div>
          <div class="thumbs">${[p.icon, p.icon, p.icon, p.icon].map((ic, i) => `<button class="${i ? '' : 'on'}" data-thumb="${i}" aria-label="Zdjęcie ${i + 1}"><span class="studio" style="${['', 'transform:scaleX(-1)', 'background:#2a3038', 'background:#e9edff'][i]}">${u.render(ic)}</span></button>`).join('')}</div>
          <div class="card pad mt">
            <h3 class="h3" style="font-size:18px">Opis produktu</h3>
            <p class="muted">${esc(p.desc)}</p>
            <div class="spec">
              <div>Norma</div><div><b>${esc(p.norm)}</b></div>
              <div>Materiał</div><div>${esc(p.material)}</div>
              <div>Kategoria</div><div><a class="link" href="#/sklep/${cat.id}">${cat.name}</a></div>
              <div>Jednostka sprzedaży</div><div>${esc(p.unit)}</div>
              <div>Dokumenty</div><div class="row wrap"><a class="link small" href="#/kontakt">${I('file')} Karta techniczna (PDF)</a><a class="link small" href="#/kontakt">${I('file')} Atest 3.1 – na życzenie</a></div>
            </div>
          </div>
        </div>
        <div class="buy" data-buy></div>
      </div>

      <section class="ptabs">
        <div class="row between wrap mb"><h2 class="h3 mb0">Wszystkie warianty (${p.variants.length})</h2><input class="input" style="max-width:260px" placeholder="Filtruj, np. M10 lub 50" data-vfilter aria-label="Filtruj warianty"></div>
        <div class="card"><div class="table-wrap"><table class="t" data-vtable>
          <thead><tr><th>Rozmiar</th><th>Kod (SKU)</th><th>Opak.</th><th>Waga / szt.</th><th>Dostępność</th><th class="r">Cena ${company ? 'netto' : 'brutto'} / ${esc(p.unit)}</th><th class="r">Ilość</th><th></th></tr></thead>
          <tbody>${p.variants.map(v => {
            const pr = DF.price.unit(v, 1, company);
            return `<tr data-label="${esc(v.label.toLowerCase())}"><td><b>${esc(v.label)}</b></td><td class="mono">${esc(v.sku)}</td><td>${v.pack > 1 ? v.pack + ' szt.' : '—'}</td><td>${v.weight >= 0.1 ? (v.weight).toFixed(2).replace('.', ',') + ' kg' : (v.weight * 1000).toFixed(1).replace('.', ',') + ' g'}</td>
              <td>${v.stock > 0 ? `<span class="ok small"><b>${u.num(v.stock)}</b> ${esc(p.unit)}</span>` : '<span class="warn small"><b>3–5 dni</b></span>'}</td>
              <td class="r"><b>${u.money(company ? pr.net : pr.gross)}</b></td>
              <td class="r"><div class="qty sm"><input type="number" min="1" value="${v.pack > 1 && v.pack <= 100 ? v.pack : 1}" data-vq="${esc(v.sku)}" aria-label="Ilość ${esc(v.label)}"></div></td>
              <td><button class="btn sm dark" data-vadd="${esc(v.sku)}" aria-label="Dodaj ${esc(v.label)} do koszyka">${I('cart')}</button></td></tr>`;
          }).join('')}</tbody></table></div></div>
      </section>

      ${related2.length ? `<section class="section tight">${S.sectionHead('Pasuje do', 'Kup razem', 'Nakrętki i podkładki z tego samego materiału.')}<div class="pgrid four">${related2.concat(DF.db.list('products').filter(x => x.cat === 'podkladki' && x.matShort.startsWith(p.matShort.slice(0, 2))).slice(0, 2)).map(x => S.productCard(x, company)).join('')}</div></section>` : ''}
      <section class="section tight">${S.sectionHead('', 'Podobne produkty', '')}<div class="pgrid four">${related.map(x => S.productCard(x, company)).join('')}</div></section>
    </div>`, p.name + ' ' + p.matShort);

    const buy = document.querySelector('[data-buy]');
    function renderBuy() {
      const pr = DF.price.unit(cur, qty, company);
      const pr1 = DF.price.unit(cur, 1, null);
      const lens = p.variants.filter(v => v.size === cur.size);
      const tiers = DF.db.settings.tiers;
      buy.innerHTML = `
        <div class="row wrap">${S.badges(p)}<span class="tag">${esc(p.norm)}</span><span class="tag">${esc(p.matShort)}</span></div>
        <h1>${esc(p.name)} ${esc(p.matShort)} <span class="accent">${esc(cur.label)}</span></h1>
        <div class="sku">Kod: <span class="mono">${esc(cur.sku)}</span>${cur.pack > 1 ? ` · opakowanie ${cur.pack} szt.` : ''}</div>
        <div class="opt-group"><b>${p.variants[0].len || p.variants[0].size.startsWith('M') || p.variants[0].size.startsWith('Ø') ? 'Średnica' : 'Wariant'}</b>
          <div class="chips">${sizes.map(s => `<button class="chip ${s === cur.size ? 'on' : ''}" data-size="${esc(s)}">${esc(hasLen ? s : p.variants.find(v => v.size === s).label)}</button>`).join('')}</div></div>
        ${hasLen ? `<div class="opt-group"><b>Długość [mm]</b><div class="chips">${lens.map(v => `<button class="chip ${v.sku === cur.sku ? 'on' : ''} ${v.stock <= 0 ? '' : ''}" data-sku="${esc(v.sku)}">${v.len}</button>`).join('')}</div></div>` : ''}
        <div class="price-box">
          <div class="row between wrap">
            <div><div class="small muted">${company ? 'Twoja cena netto' : 'Cena brutto'} za ${esc(p.unit)}</div>
              <div class="big">${u.money(company ? pr.net : pr.gross)}${(company && pr.disc > 0.001) || pr.disc > 0.001 ? `<span class="old">${u.money(company ? pr.list : pr.listGross)}</span>` : ''}</div>
              <div class="small muted" style="margin-top:4px">${company ? u.money(pr.gross) + ' brutto' : u.money(pr.net) + ' netto'}${pr.src === 'contract' ? ' · <b class="ok">cena kontraktowa</b>' : pr.src === 'group' ? ` · <b class="ok">rabat ${esc(DF.db.settings.groups[company.group].name)}</b>` : ''}</div></div>
            <div class="right">${S.stockLabel(cur.stock)}<div class="small muted">${cur.stock > 0 ? u.num(cur.stock) + ' ' + esc(p.unit) + ' w magazynie' : 'Sprowadzimy na zamówienie'}</div></div>
          </div>
          ${p.unit === 'szt.' && pr1.list < 20 ? `<div class="tiers" aria-label="Rabaty ilościowe">${tiers.map(t => `<div class="${qty >= t.min && (tiers.find(x => x.min > t.min) || { min: Infinity }).min > qty ? 'on' : ''}"><span class="muted">od ${u.num(t.min)} szt.</span><b>${u.money(company ? DF.price.unit(cur, t.min, company).net : DF.price.unit(cur, t.min, null).gross)}</b></div>`).join('')}</div>` : ''}
        </div>
        <div class="buy-row">
          <div class="qty"><button data-q="-1" aria-label="Mniej">${I('minus')}</button><input type="number" min="1" value="${qty}" data-qty aria-label="Ilość"><button data-q="1" aria-label="Więcej">${I('plus')}</button></div>
          <button class="btn lg" data-add>${I('cart')}Do koszyka · ${u.money((company ? pr.net : pr.gross) * qty)}</button>
        </div>
        ${cur.pack > 1 ? `<div class="packs"><span class="small muted">Szybki wybór:</span>${[1, 5, 10].map(n => `<button class="chip" data-pack="${n * cur.pack}">${n} opak. (${n * cur.pack} szt.)</button>`).join('')}</div>` : ''}
        ${qty > cur.stock && cur.stock > 0 ? `<div class="notice warn mt small">${I('alert')}<div>W magazynie jest ${u.num(cur.stock)} ${esc(p.unit)}. Resztę dowieziemy w 3–5 dni – albo <a class="link" href="#/wycena?produkt=${encodeURIComponent(p.name + ' ' + cur.label)}&ilosc=${qty}">zapytaj o termin</a>.</div></div>` : ''}
        <div class="row wrap mt" style="gap:8px">
          <a class="btn line sm" href="#/wycena?produkt=${encodeURIComponent(p.name + ' ' + p.matShort + ' ' + cur.label)}&ilosc=${qty}">${I('file')}Zapytaj o większą ilość</a>
          ${company ? `<button class="btn line sm" data-list>${I('list')}Dodaj do listy zakupowej</button>` : ''}
        </div>
        <div class="assure"><div>${I('truck')}Wysyłka dziś do ${esc(DF.db.settings.cutoff)}</div><div>${I('invoice')}Faktura VAT</div><div>${I('refresh')}14 dni na zwrot</div><div>${I('phone')}Doradztwo techniczne</div></div>`;

      buy.querySelectorAll('[data-size]').forEach(b => b.onclick = () => { cur = p.variants.find(v => v.size === b.dataset.size && v.stock > 0) || p.variants.find(v => v.size === b.dataset.size); syncUrl(); renderBuy(); });
      buy.querySelectorAll('[data-sku]').forEach(b => b.onclick = () => { cur = p.variants.find(v => v.sku === b.dataset.sku); syncUrl(); renderBuy(); });
      const qi = buy.querySelector('[data-qty]');
      qi.onchange = () => { qty = Math.max(1, parseInt(qi.value, 10) || 1); renderBuy(); };
      buy.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const step = cur.pack > 1 && cur.pack <= 100 ? cur.pack : 1; qty = Math.max(1, qty + (+b.dataset.q) * step); renderBuy(); });
      buy.querySelectorAll('[data-pack]').forEach(b => b.onclick = () => { qty = +b.dataset.pack; renderBuy(); });
      buy.querySelector('[data-add]').onclick = () => { DF.cart.add(cur.sku, qty); addedModal(p, cur, qty); };
      const lb = buy.querySelector('[data-list]');
      if (lb) lb.onclick = () => addToList(company, cur.sku, qty, lists);
    }
    function syncUrl() { history.replaceState(null, '', '#/produkt/' + p.slug + '?v=' + encodeURIComponent(cur.sku)); }
    renderBuy();

    document.querySelectorAll('[data-thumb]').forEach(b => b.onclick = () => {
      document.querySelectorAll('[data-thumb]').forEach(x => x.classList.toggle('on', x === b));
      document.querySelector('[data-main]').setAttribute('style', b.querySelector('.studio').getAttribute('style'));
    });
    document.querySelector('[data-vfilter]').oninput = e => {
      const t = e.target.value.toLowerCase().replace('x', '×').trim();
      document.querySelectorAll('[data-vtable] tbody tr').forEach(tr => { tr.hidden = t && !tr.dataset.label.includes(t); });
    };
    document.querySelectorAll('[data-vadd]').forEach(b => b.onclick = () => {
      const sku = b.dataset.vadd;
      const n = Math.max(1, parseInt(document.querySelector(`[data-vq="${CSS.escape(sku)}"]`).value, 10) || 1);
      DF.cart.add(sku, n);
      u.toast('Dodano do koszyka: ' + DF.db.variant(sku).v.label + ' × ' + n);
    });
  };

  function addedModal(p, v, qty) {
    const company = DF.auth.company();
    const sum = DF.cart.summary(company);
    u.modal({
      title: 'Dodano do koszyka',
      body: `<div class="row" style="gap:16px"><div class="studio" style="width:110px;height:80px;flex:none">${u.render(p.icon)}</div><div><b>${esc(p.name)} ${esc(p.matShort)} ${esc(v.label)}</b><div class="muted small">${u.num(qty)} ${esc(p.unit)}</div></div></div>
        ${sum.freeLeft > 0 ? `<div class="ship-bar">Do darmowej dostawy brakuje <b>${u.money(sum.freeLeft)}</b><div class="prog"><i style="width:${Math.min(100, 100 - sum.freeLeft / (company ? DF.db.settings.freeShippingB2B : DF.db.settings.freeShipping) * 100)}%"></i></div></div>` : `<div class="notice ok mt">${I('truck')}<div>Masz darmową dostawę!</div></div>`}`,
      actions: `<button class="btn line" data-close>Kontynuuj zakupy</button><a class="btn" href="#/koszyk" data-close>Przejdź do koszyka</a>`
    });
  }

  function addToList(company, sku, qty, lists) {
    u.modal({
      title: 'Dodaj do listy zakupowej',
      body: `${lists.length ? `<div class="stack">${lists.map(l => `<label class="opt"><input type="radio" name="list" value="${l.id}">${esc(l.name)}<span class="muted small" style="margin-left:auto">${l.items.length} poz.</span></label>`).join('')}</div>` : ''}
        <label class="field mt">Albo utwórz nową listę<input name="newList" placeholder="np. Budowa – hala Słupsk"></label>`,
      actions: `<button class="btn line" data-close>Anuluj</button><button class="btn" data-ok>Zapisz</button>`,
      onOpen(el, close) {
        el.querySelector('[data-ok]').onclick = () => {
          const name = el.querySelector('[name=newList]').value.trim();
          const chosen = el.querySelector('[name=list]:checked');
          let list;
          if (name) list = DF.db.insert('lists', { id: u.uid('l'), companyId: company.id, name, items: [] });
          else if (chosen) list = DF.db.find('lists', chosen.value);
          if (!list) { u.toast('Wybierz listę lub wpisz nazwę nowej.', 'err'); return; }
          const it = list.items.find(i => i.sku === sku);
          if (it) it.qty += qty; else list.items.push({ sku, qty });
          DF.db.save(); close(); u.toast('Zapisano na liście „' + list.name + '”');
        };
      }
    });
  }

  /* ---------------- koszyk ---------------- */
  DF.pages.cart = function () {
    const company = DF.auth.company();
    const sum = DF.cart.summary(company);
    const showP = (net, gross) => u.money(company ? net : gross);
    if (!sum.lines.length) {
      S.mount(`<div class="wrap">${S.crumbs([['Koszyk']])}<div class="card empty" style="padding:70px 20px">${I('cart')}<h1 class="h2">Twój koszyk jest pusty</h1><p>Zacznij od bestsellerów albo wpisz kod produktu w wyszukiwarkę.</p><div class="row" style="justify-content:center"><a class="btn" href="#/sklep">Przejdź do sklepu</a>${company ? '<a class="btn line" href="#/b2b/szybkie-zamowienie">Szybkie zamówienie</a>' : ''}</div></div></div>`, 'Koszyk');
      return;
    }
    S.mount(`<div class="wrap">${S.crumbs([['Koszyk']])}
      <div class="row between wrap mb"><h1 class="h2 mb0">Koszyk <span class="muted" style="font-size:.6em">(${sum.lines.length} ${u.plural(sum.lines.length, 'pozycja', 'pozycje', 'pozycji')})</span></h1>
        <div class="row">${company ? `<button class="btn line sm" data-csv>${I('download')}Eksport CSV</button><button class="btn line sm" data-savelist>${I('list')}Zapisz jako listę</button>` : ''}<button class="btn ghost sm" data-clear>${I('trash')}Wyczyść</button></div></div>
      <div class="cart">
        <div class="card">${sum.lines.map(l => `<div class="cart-line">
          <a href="#/produkt/${l.p.slug}?v=${encodeURIComponent(l.sku)}" class="studio">${u.render(l.p.icon)}</a>
          <div><a href="#/produkt/${l.p.slug}?v=${encodeURIComponent(l.sku)}"><b>${esc(l.p.name)} ${esc(l.p.matShort)} ${esc(l.v.label)}</b></a>
            <div class="small muted">${esc(l.p.norm)} · <span class="mono">${esc(l.sku)}</span></div>
            <div class="small">${showP(l.pr.net, l.pr.gross)} / ${esc(l.p.unit)}${l.pr.disc > 0.001 ? ` <span class="tag ok">−${Math.round(l.pr.disc * 100)}%</span>` : ''} ${l.short ? `<span class="tag w">dostępne ${u.num(l.v.stock)} – reszta 3–5 dni</span>` : ''}</div></div>
          <div class="qty sm"><button data-dec="${esc(l.sku)}" aria-label="Mniej">${I('minus')}</button><input type="number" min="1" value="${l.qty}" data-set="${esc(l.sku)}" aria-label="Ilość"><button data-inc="${esc(l.sku)}" aria-label="Więcej">${I('plus')}</button></div>
          <b class="nowrap">${showP(l.lineNet, l.lineGross)}</b>
          <button class="icon-btn" data-rm="${esc(l.sku)}" aria-label="Usuń">${I('trash')}</button>
        </div>`).join('')}</div>
        <aside class="sum">
          <h2 class="h3">Podsumowanie</h2>
          <div class="l"><span>Wartość produktów ${company ? 'netto' : 'netto'}</span><b>${u.money(sum.net)}</b></div>
          ${sum.disc ? `<div class="l ok"><span>Rabat (${esc(sum.coupon.code)})</span><b>−${u.money(sum.disc)}</b></div>` : ''}
          <div class="l"><span>VAT 23%</span><span>${u.money(sum.vat)}</span></div>
          <div class="l"><span>Dostawa</span><span>${sum.ship ? (sum.ship.cost ? 'od ' + u.money(Math.min(...sum.methods.map(m => m.cost).filter(c => c > 0)) || 0) : 'gratis') : '—'}</span></div>
          <div class="l small muted"><span>Waga przesyłki</span><span>${sum.weight.toFixed(1).replace('.', ',')} kg</span></div>
          ${sum.freeLeft > 0 ? `<div class="ship-bar">Do darmowej dostawy brakuje <b>${u.money(sum.freeLeft)}</b>${company ? ' netto' : ''}<div class="prog"><i style="width:${Math.min(100, 100 - sum.freeLeft / (company ? DF.db.settings.freeShippingB2B : DF.db.settings.freeShipping) * 100)}%"></i></div></div>` : `<div class="notice ok" style="margin:12px 0">${I('truck')}<div>Darmowa dostawa paczkowa</div></div>`}
          ${!company ? `<form class="row" data-coupon style="margin:10px 0"><input class="input" name="code" placeholder="Kod rabatowy" value="${esc(sum.code)}" aria-label="Kod rabatowy"><button class="btn line sm">Użyj</button></form>${sum.couponErr ? `<div class="small red">${esc(sum.couponErr)}</div>` : sum.coupon ? `<div class="small ok">Kod ${esc(sum.coupon.code)} aktywny</div>` : ''}` : ''}
          <div class="tot"><span>Razem</span><span>${u.money(sum.goodsGross)}</span></div>
          <div class="small muted right">brutto, bez kosztu dostawy</div>
          <a class="btn lg block mt" href="#/zamowienie">Przejdź do kasy ${I('arrow')}</a>
          ${!DF.auth.user() ? `<p class="small muted center" style="margin-top:12px">Masz konto? <a class="link" href="#/logowanie?next=/zamowienie">Zaloguj się</a> – firmy B2B zobaczą swoje ceny.</p>` : ''}
        </aside>
      </div></div>`, 'Koszyk', DF.keepScroll);
    DF.keepScroll = false;
    const rerender = () => { DF.keepScroll = true; DF.pages.cart(); };
    const m = document.getElementById('main');
    m.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { DF.cart.remove(b.dataset.rm); rerender(); });
    m.querySelectorAll('[data-set]').forEach(i => i.onchange = () => { DF.cart.set(i.dataset.set, parseInt(i.value, 10) || 1); rerender(); });
    m.querySelectorAll('[data-inc],[data-dec]').forEach(b => b.onclick = () => {
      const sku = b.dataset.inc || b.dataset.dec; const l = sum.lines.find(x => x.sku === sku);
      const step = l.v.pack > 1 && l.v.pack <= 100 ? l.v.pack : 1;
      DF.cart.set(sku, Math.max(1, l.qty + (b.dataset.inc ? step : -step))); rerender();
    });
    m.querySelector('[data-clear]').onclick = () => u.confirm('Usunąć wszystkie produkty z koszyka?', () => { DF.cart.clear(); rerender(); }, 'Wyczyść koszyk');
    const cf = m.querySelector('[data-coupon]');
    if (cf) cf.onsubmit = async e => { e.preventDefault(); await DF.cart.applyCoupon(cf.code.value); rerender(); };
    const csv = m.querySelector('[data-csv]');
    if (csv) csv.onclick = () => u.download('koszyk-d-forge.csv', u.csv([['SKU', 'Nazwa', 'Ilość', 'Cena netto', 'Wartość netto']].concat(sum.lines.map(l => [l.sku, l.p.name + ' ' + l.v.label, l.qty, l.pr.net.toFixed(4).replace('.', ','), l.lineNet.toFixed(2).replace('.', ',')]))));
    const sl = m.querySelector('[data-savelist]');
    if (sl) sl.onclick = () => {
      const name = prompt('Nazwa listy zakupowej:', 'Lista ' + u.date(Date.now()));
      if (!name) return;
      DF.db.insert('lists', { id: u.uid('l'), companyId: company.id, name, items: sum.lines.map(l => ({ sku: l.sku, qty: l.qty })) });
      u.toast('Zapisano listę „' + name + '”');
    };
  };

  /* ---------------- kasa ---------------- */
  DF.pages.checkout = function () {
    const user = DF.auth.user();
    const company = DF.auth.company();
    if (!DF.cart.count()) return DF.router.go('/koszyk');
    const s = DF.db.settings;
    const pays = s.payments.filter(p => p.active && (!p.b2bOnly || company));
    const credit = company ? DF.orders.creditInfo(company) : null;
    const isFirm = !!company;
    const st = { shipping: null, payment: company && credit.free > 0 ? 'termin' : 'p24' };

    S.mount(`<div class="wrap">${S.crumbs([['Koszyk', '#/koszyk'], ['Zamówienie']])}
      <div class="co-steps"><span class="done"><b>${I('check')}</b>Koszyk</span><i></i><span class="on"><b>2</b>Dane i dostawa</span><i></i><span><b>3</b>Potwierdzenie</span></div>
      ${!user ? `<div class="notice mb">${I('user')}<div>Kupujesz jako gość. <a class="link" href="#/logowanie?next=/zamowienie">Zaloguj się</a>, aby zobaczyć historię zamówień – albo kontynuuj bez konta.</div></div>` : ''}
      <form class="cart" data-co novalidate>
        <div>
          <div class="co-block"><h2><span class="n">1</span>Dane zamawiającego</h2>
            ${company ? `<div class="notice mb">${I('building')}<div>Zamawiasz jako <b>${esc(company.name)}</b> (NIP ${esc(company.nip)}). Faktura zostanie wystawiona automatycznie.</div></div>`
              : `<div class="seg"><label><input type="radio" name="kind" value="person" checked>Osoba prywatna</label><label><input type="radio" name="kind" value="firm">Firma</label></div>`}
            <div class="form-grid">
              <div class="full" data-firm ${isFirm ? '' : 'hidden'}><div class="form-grid">
                ${S.field('Nazwa firmy', 'company', { required: true, value: company ? company.name : '' })}
                ${S.field('NIP', 'nip', { required: true, nip: true, value: company ? company.nip : '', err: 'Podaj poprawny NIP (10 cyfr).', hint: 'Sprawdzimy sumę kontrolną' })}
              </div></div>
              ${S.field('Imię i nazwisko', 'name', { required: true, value: user ? user.name : '', auto: 'name' })}
              ${S.field('Telefon', 'phone', { required: true, type: 'tel', value: user ? user.phone || '' : '', auto: 'tel', hint: 'Dla kuriera' })}
              ${S.field('E-mail', 'email', { required: true, type: 'email', value: user ? user.email : '', auto: 'email', full: true, err: 'Podaj poprawny adres e-mail.' })}
              ${S.field('Ulica i numer', 'street', { required: true, full: true, value: company ? company.addresses[0].street : '', auto: 'street-address' })}
              ${S.field('Kod pocztowy', 'zip', { required: true, zip: true, ph: '00-000', value: company ? company.addresses[0].zip : '', err: 'Format: 00-000', auto: 'postal-code' })}
              ${S.field('Miejscowość', 'city', { required: true, value: company ? company.addresses[0].city : user && user.city || '', auto: 'address-level2' })}
              ${company && company.addresses.length > 1 ? `<label class="field full">Adres dostawy z książki<select data-addr>${company.addresses.map((a, i) => `<option value="${i}">${esc(a.label)}: ${esc(a.street)}, ${esc(a.city)}</option>`).join('')}</select></label>` : ''}
            </div>
            ${!company ? `<label class="check mt"><input type="checkbox" name="invoice"> Chcę fakturę VAT</label>` : ''}
          </div>
          <div class="co-block"><h2><span class="n">2</span>Dostawa</h2><div class="stack" data-ship></div>
            <div data-point hidden class="mt">${S.field('Kod paczkomatu', 'point', { ph: 'np. SLU01M', hint: 'Kod znajdziesz na inpost.pl/znajdz-paczkomat' })}</div></div>
          <div class="co-block"><h2><span class="n">3</span>Płatność</h2><div class="stack" data-pay>
            ${pays.map(p => {
              const disabled = p.id === 'termin' && credit && credit.free <= 0;
              return `<label class="opt ${disabled ? 'disabled' : ''}"><input type="radio" name="payment" value="${p.id}" ${p.id === st.payment ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span class="grow"><b>${esc(p.name)}</b>${p.id === 'termin' ? `<br><span class="small muted">Termin ${company.terms} dni · dostępny limit ${u.money(credit.free)}</span>` : p.id === 'p24' ? '<br><span class="small muted">BLIK, karta, szybki przelew – zamówienie opłacone od razu</span>' : ''}</span>${p.fee ? `<span class="small">+${u.money(p.fee)}</span>` : ''}</label>`;
            }).join('')}</div></div>
          <div class="co-block"><h2><span class="n">4</span>Uwagi</h2>
            <div class="form-grid">
              ${company ? S.field('Numer zamówienia klienta (PO)', 'po', { ph: 'np. ZAM/2026/118', hint: 'Pojawi się na fakturze' }) : ''}
              ${S.field('Uwagi do zamówienia', 'notes', { area: true, full: true, ph: 'np. proszę o atest 3.1, dostawa po 10:00' })}
            </div>
            <label class="check mt"><input type="checkbox" name="terms" required> Akceptuję <a class="link" href="#/regulamin" target="_blank">regulamin</a> i <a class="link" href="#/prywatnosc" target="_blank">politykę prywatności</a>. *</label>
            ${!user ? `<label class="check mt"><input type="checkbox" name="newsletter"> Chcę otrzymywać newsletter z promocjami (opcjonalnie)</label>` : ''}
          </div>
        </div>
        <aside class="sum" data-sum></aside>
      </form></div>`, 'Zamówienie');

    const f = document.querySelector('[data-co]');
    const firmBox = f.querySelector('[data-firm]');
    f.querySelectorAll('[name=kind]').forEach(r => r.onchange = () => {
      const firm = f.kind.value === 'firm';
      firmBox.hidden = !firm;
      if (firm) f.invoice.checked = true;
    });
    const addr = f.querySelector('[data-addr]');
    if (addr) addr.onchange = () => { const a = company.addresses[+addr.value]; f.street.value = a.street; f.zip.value = a.zip; f.city.value = a.city; };

    function refresh() {
      const sum = DF.cart.summary(company, { shipping: st.shipping, payment: st.payment });
      st.shipping = sum.ship ? sum.ship.id : null;
      f.querySelector('[data-ship]').innerHTML = sum.methods.map(m => `<label class="opt"><input type="radio" name="shipping" value="${m.id}" ${m.id === st.shipping ? 'checked' : ''}><span class="grow"><b>${esc(m.name)}</b><br><span class="small muted">${esc(m.eta)}${m.id === 'odbior' ? ' · ' + esc(s.shop.street) + ', Słupsk' : ''}</span></span><b>${m.cost ? u.money(m.cost) : 'gratis'}</b></label>`).join('') +
        (sum.weight > 25 ? `<div class="small muted">Waga zamówienia ${sum.weight.toFixed(1).replace('.', ',')} kg – część metod jest niedostępna.</div>` : '');
      f.querySelector('[data-point]').hidden = st.shipping !== 'inpost';
      f.querySelectorAll('[name=shipping]').forEach(r => r.onchange = () => { st.shipping = r.value; refresh(); });
      f.querySelector('[data-sum]').innerHTML = `<h2 class="h3">Twoje zamówienie</h2>
        <div style="max-height:260px;overflow:auto;margin:0 -6px;padding:0 6px">${sum.lines.map(l => `<div class="l small"><span>${esc(l.p.name)} ${esc(l.v.label)} <span class="muted">× ${u.num(l.qty)}</span></span><b class="nowrap">${u.money(company ? l.lineNet : l.lineGross)}</b></div>`).join('')}</div>
        <div class="l" style="border-top:1px solid var(--line);margin-top:8px;padding-top:12px"><span>Produkty netto</span><b>${u.money(sum.net)}</b></div>
        ${sum.disc ? `<div class="l ok"><span>Rabat ${esc(sum.coupon.code)}</span><b>−${u.money(sum.disc)}</b></div>` : ''}
        <div class="l"><span>VAT 23%</span><span>${u.money(sum.vat)}</span></div>
        <div class="l"><span>Dostawa</span><span>${sum.ship ? (sum.ship.cost ? u.money(sum.ship.cost) : 'gratis') : '—'}</span></div>
        ${sum.fee ? `<div class="l"><span>Opłata za pobranie</span><span>${u.money(sum.fee)}</span></div>` : ''}
        <div class="tot"><span>Do zapłaty</span><span>${u.money(sum.total)}</span></div>
        <div class="small muted right">brutto</div>
        <button class="btn lg block mt" data-place>${I('lock')}Zamawiam i płacę</button>
        <p class="small muted center" style="margin-top:10px">Zamówienie z obowiązkiem zapłaty</p>`;
    }
    f.querySelectorAll('[name=payment]').forEach(r => r.onchange = () => { st.payment = r.value; refresh(); });
    refresh();

    let sending = false;
    f.onsubmit = async e => {
      e.preventDefault();
      if (sending || !S.validate(f)) return;
      const d = u.formData(f);
      d.shipping = st.shipping; d.payment = st.payment;
      if (!company && d.kind !== 'firm') { d.company = ''; d.nip = ''; }
      if (d.kind === 'firm') d.invoice = true;
      if (st.shipping === 'inpost' && !d.point) { u.toast('Wpisz kod paczkomatu.', 'err'); f.point.focus(); return; }
      sending = true;
      const btn = f.querySelector('[data-place]'); if (btn) btn.disabled = true;
      const res = await DF.orders.place(d);
      sending = false; if (btn) btn.disabled = false;
      if (res.error) { u.toast(res.error, 'err'); return; }
      if (st.payment === 'p24') payModal(res.order);
      DF.router.go('/zamowienie/' + res.order.id);
    };
  };

  /** Bramka płatności – na razie w trybie demo (symulacja Przelewy24). */
  function payModal(o) {
    u.modal({
      title: 'Przelewy24 – płatność', body: `<div class="center"><div class="big-ic" style="width:64px;height:64px;border-radius:50%;background:var(--accs);color:var(--acc);display:grid;place-items:center;margin:10px auto">${I('lock')}</div><p>Zamówienie <b>${esc(o.no)}</b><br>Kwota: <b>${u.money(o.totals.gross)}</b></p><p class="small muted">Płatności online działają w trybie testowym – kliknięcie „Zapłać” oznaczy zamówienie jako opłacone bez pobierania pieniędzy.</p></div>`,
      actions: `<button class="btn line" data-close>Zapłacę później</button><button class="btn" data-pay>Zapłać (tryb testowy)</button>`,
      onOpen(el, close) {
        el.querySelector('[data-pay]').onclick = async () => {
          const r = await DF.orders.pay(o.id);
          if (r.error) { u.toast(r.error, 'err'); return; }
          close(); u.toast('Płatność przyjęta'); DF.pages.thanks({ id: o.id });
        };
      }
    });
  }

  /* ---------------- potwierdzenie ---------------- */
  DF.pages.thanks = function (params) {
    const o = DF.db.find('orders', params.id);
    if (!o) return DF.pages.notFound();
    const s = DF.db.settings;
    const pay = s.payments.find(p => p.id === o.payment);
    S.mount(`<div class="wrap"><div class="thanks">
      <div class="big-ic">${I('check')}</div>
      <div class="co-steps" style="justify-content:center"><span class="done"><b>${I('check')}</b>Koszyk</span><i></i><span class="done"><b>${I('check')}</b>Dane i dostawa</span><i></i><span class="on"><b>3</b>Potwierdzenie</span></div>
      <h1 class="h2">Dziękujemy! Zamówienie ${esc(o.no)} przyjęte</h1>
      ${o.payment === 'p24' && !o.paid && o.status !== 'anulowane' ? `<div class="notice mb" style="text-align:left">${I('lock')}<div class="grow">Zamówienie czeka na płatność online <b>${u.money(o.totals.gross)}</b>.</div><button class="btn sm" data-paynow>Zapłać teraz</button></div>` : o.payment === 'p24' && o.paid ? `<div class="notice ok mb" style="text-align:left">${I('check')}<div>Płatność przyjęta – zamówienie przekazaliśmy do realizacji.</div></div>` : ''}
      <p class="lead" style="margin:0 auto 24px">W sprawie zamówienia skontaktujemy się na adres <b>${esc(o.customer.email)}</b>. ${o.shipping.id === 'odbior' ? 'Damy znać SMS-em, gdy zamówienie będzie gotowe do odbioru.' : 'Numer przesyłki prześlemy, gdy paczka wyjedzie z magazynu.'}</p>
      ${o.payment === 'przelew' ? `<div class="card pad" style="text-align:left;margin-bottom:18px"><h3>Dane do przelewu</h3><div class="spec"><div>Odbiorca</div><div>${esc(s.shop.legal)}</div><div>Numer konta</div><div class="mono">${esc(s.shop.bank)}</div><div>Tytuł</div><div><b>${esc(o.no)}</b></div><div>Kwota</div><div><b>${u.money(o.totals.gross)}</b></div></div></div>` : ''}
      ${o.payment === 'termin' ? `<div class="notice ok mb" style="text-align:left">${I('invoice')}<div>Płatność z odroczonym terminem – faktura z terminem płatności <b>${u.date(o.due)}</b> będzie dostępna w panelu B2B.</div></div>` : ''}
      <div class="card" style="text-align:left"><div class="table-wrap"><table class="t">
        <thead><tr><th>Produkt</th><th class="r">Ilość</th><th class="r">Wartość netto</th></tr></thead>
        <tbody>${o.items.map(i => `<tr><td>${esc(i.name)} <span class="muted small">${esc(i.mat)}</span></td><td class="r">${u.num(i.qty)}</td><td class="r">${u.money(i.unitNet * i.qty)}</td></tr>`).join('')}
        <tr><td colspan="2">Dostawa: ${esc(o.shipping.name)}${o.shipping.point ? ' (' + esc(o.shipping.point) + ')' : ''}</td><td class="r">${o.shipping.cost ? u.money(o.shipping.cost) + ' brutto' : 'gratis'}</td></tr>
        <tr><td colspan="2">Płatność: ${esc(pay ? pay.name : o.payment)}</td><td class="r"><b>${u.money(o.totals.gross)} brutto</b></td></tr></tbody></table></div></div>
      <div class="row mt" style="justify-content:center">${DF.auth.company() ? '<a class="btn" href="#/b2b/zamowienia">Moje zamówienia</a>' : DF.auth.user() ? '<a class="btn" href="#/konto">Moje zamówienia</a>' : '<a class="btn" href="#/rejestracja">Załóż konto i śledź zamówienie</a>'}<a class="btn line" href="#/sklep">Wróć do sklepu</a></div>
    </div></div>`, 'Dziękujemy');
    const pn = document.querySelector('[data-paynow]');
    if (pn) pn.onclick = () => payModal(o);
  };
})();
