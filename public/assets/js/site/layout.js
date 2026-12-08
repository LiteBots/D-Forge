/* D-Forge · układ strony: nagłówek, menu, wyszukiwarka, stopka i wspólne elementy (karta produktu). */
DF.site = (function () {
  const u = DF.u, esc = u.esc, I = u.icon;
  const cats = DF.catalog.categories;

  function header() {
    const s = DF.db.settings.shop;
    const user = DF.auth.user();
    const company = DF.auth.company();
    const sum = DF.cart.summary(company);
    const accHref = company ? '#/b2b/panel' : user && DF.auth.isStaff() ? '/admin' : user ? '#/konto' : '#/logowanie';
    const accLbl = company ? esc(company.name) : user ? esc(user.name.split(' ')[0]) : 'Zaloguj się';
    const accSub = company ? 'Panel B2B · ' + DF.db.settings.groups[company.group].name : user ? 'Moje konto' : 'lub załóż konto';
    return `
    <div class="topbar"><div class="wrap">
      <span class="row">${I('phone')}<a href="tel:+48${s.phone.replace(/\s/g, '')}"><b>${esc(s.phone)}</b></a></span>
      <span class="row hide-m">${I('mail')}<a href="mailto:${esc(s.email)}">${esc(s.email)}</a></span>
      <span class="row hide-m">${I('truck')}Zamówienia do ${esc(DF.db.settings.cutoff)} wysyłamy tego samego dnia</span>
      <span class="sp"><a href="#/b2b" class="hide-m">Strefa B2B</a><a href="#/kontakt" class="hide-m">Kontakt</a></span>
    </div></div>
    <header class="site"><div class="wrap">
      <div class="hd">
        <button class="icon-btn burger" aria-label="Menu" data-burger>${I('menu')}</button>
        <a href="#/" class="logo" aria-label="D-Forge – strona główna"><svg><use href="#i-logo"/></svg><span>D-Forge<small>elementy złączne · Słupsk</small></span></a>
        <div class="search" role="search">
          <form data-search><input name="q" placeholder="Szukaj: DIN 933 M10, nakrętka A2, kotwa…" autocomplete="off" aria-label="Szukaj produktów" value="${esc(DF.router.current.query.q || '')}"><button class="btn sm dark">${I('search')}<span>Szukaj</span></button></form>
          <div class="suggest" data-suggest></div>
        </div>
        <div class="hr">
          <a class="acc-btn" href="${accHref}"><span class="icon-btn">${I(company ? 'building' : 'user')}</span><span>${accLbl}<small>${accSub}</small></span></a>
          <a class="cart-btn" href="#/koszyk" aria-label="Koszyk"><span class="icon-btn">${I('cart')}${sum.lines.length ? `<span class="bd">${sum.lines.length}</span>` : ''}</span><span class="lbl">${sum.lines.length ? (company ? u.money(sum.netAfter) : u.money(sum.goodsGross)) : 'Koszyk'}</span></a>
        </div>
      </div>
      <nav class="nav" data-nav aria-label="Menu główne">
        <div class="mm"><button aria-haspopup="true">${I('grid')}Wszystkie produkty</button>
          <div class="mega">${cats.map(c => `<a href="#/sklep/${c.id}"><span class="studio">${u.render(c.icon)}</span><span><b>${c.name}</b><small>${esc(c.lead)}</small></span></a>`).join('')}</div>
        </div>
        <a href="#/sklep/sruby">Śruby</a><a href="#/sklep/nakretki">Nakrętki</a><a href="#/sklep/kotwy">Kotwy</a>
        <a href="#/fotowoltaika" class="hot">${I('sun')}Fotowoltaika</a>
        <a href="#/normy">Tabele norm</a><a href="#/o-firmie">O firmie</a><a href="#/wycena">Wycena</a>
        <a href="#/b2b" class="sp b2b-link">${I('building')}Dla firm</a>
      </nav>
    </div></header>`;
  }

  function footer() {
    const s = DF.db.settings.shop;
    return `<footer class="site"><div class="wrap">
      <div class="cols">
        <div>
          <a href="#/" class="logo"><svg><use href="#i-logo"/></svg>D-Forge</a>
          <p>Śruby, nakrętki, kotwy i systemy montażowe dla firm i klientów indywidualnych. Magazyn i odbiór osobisty w Słupsku, wysyłka w całej Polsce.</p>
          <p class="row">${I('pin')}${esc(s.street)}, ${esc(s.city)}</p>
          <p class="row">${I('clock')}${esc(s.hours)}</p>
        </div>
        <div><h4>Sklep</h4>${cats.slice(0, 7).map(c => `<a href="#/sklep/${c.id}">${c.name}</a>`).join('')}</div>
        <div><h4>Dla klienta</h4><a href="#/dostawa">Dostawa i płatności</a><a href="#/zwroty">Zwroty i reklamacje</a><a href="#/faq">Najczęstsze pytania</a><a href="#/normy">Tabele norm</a><a href="#/wycena">Zapytanie ofertowe</a><a href="#/konto">Moje konto</a></div>
        <div><h4>Firma</h4><a href="#/o-firmie">O nas</a><a href="#/oferta">Branże i usługi</a><a href="#/b2b">Współpraca B2B</a><a href="#/fotowoltaika">Fotowoltaika</a><a href="#/kontakt">Kontakt</a><a href="#/regulamin">Regulamin</a><a href="#/prywatnosc">Polityka prywatności</a></div>
        <div><h4>Kontakt</h4>
          <a href="tel:+48${s.phone.replace(/\s/g, '')}" class="row">${I('phone')}${esc(s.phone)}</a>
          <a href="mailto:${esc(s.email)}" class="row">${I('mail')}${esc(s.email)}</a>
          <h4 style="margin-top:18px">Newsletter</h4>
          <p class="small">Nowości, promocje i porady montażowe. Raz w miesiącu.</p>
          <form class="newsletter" data-newsletter><input type="email" name="email" placeholder="Twój e-mail" required aria-label="E-mail do newslettera"><button class="btn sm">Zapisz</button></form>
          <div class="pay-logos"><span>BLIK</span><span>Przelewy24</span><span>Visa</span><span>Mastercard</span><span>InPost</span><span>DPD</span></div>
        </div>
      </div>
      <div class="bottom"><span>© ${new Date().getFullYear()} D-Forge · ${esc(s.street)}, ${esc(s.city)}</span><span><a href="#/regulamin" style="display:inline">Regulamin</a> · <a href="#/prywatnosc" style="display:inline">Polityka prywatności</a></span></div>
    </div></footer>`;
  }

  /* --- wyszukiwarka z podpowiedziami --- */
  function search(q, limit) {
    q = q.toLowerCase().trim();
    if (!q) return [];
    const words = q.split(/\s+/);
    const out = [];
    for (const p of DF.db.list('products')) {
      if (!p.active) continue;
      const hay = (p.name + ' ' + p.norm + ' ' + p.matShort + ' ' + p.material + ' ' + DF.db.category(p.cat).name).toLowerCase();
      const vHits = p.variants.filter(v => words.some(w => v.label.toLowerCase().replace('×', 'x').includes(w.replace('×', 'x')) || v.sku.toLowerCase().includes(w)));
      const score = words.reduce((a, w) => a + (hay.includes(w) ? 2 : 0) + (vHits.length ? 1 : 0), 0);
      const ok = words.every(w => hay.includes(w) || p.variants.some(v => v.label.toLowerCase().replace('×', 'x').includes(w.replace('×', 'x')) || v.sku.toLowerCase().includes(w)));
      if (ok) out.push({ p, score, v: vHits[0] });
    }
    out.sort((a, b) => b.score - a.score);
    return limit ? out.slice(0, limit) : out;
  }

  function bindHeader(root) {
    const form = root.querySelector('[data-search]');
    const box = root.querySelector('[data-suggest]');
    const input = form.querySelector('input');
    let hl = -1;
    const show = u.debounce(() => {
      const q = input.value;
      const res = search(q, 7);
      const cRes = cats.filter(c => q.length > 1 && c.name.toLowerCase().includes(q.toLowerCase()));
      if (!res.length && !cRes.length) { box.classList.remove('open'); return; }
      const company = DF.auth.company();
      box.innerHTML = (cRes.length ? '<div class="t">Kategorie</div>' + cRes.map(c => `<a href="#/sklep/${c.id}"><span class="studio">${u.render(c.icon)}</span><b>${c.name}</b></a>`).join('') : '') +
        (res.length ? '<div class="t">Produkty</div>' + res.map(r => {
          const pr = DF.price.unit(r.v || r.p.variants[0], 1, company);
          return `<a href="#/produkt/${r.p.slug}${r.v ? '?v=' + encodeURIComponent(r.v.sku) : ''}"><span class="studio">${u.render(r.p.icon)}</span><span class="grow"><b>${esc(r.p.name)}${r.v ? ' ' + esc(r.v.label) : ''}</b><br><span class="small muted">${esc(r.p.norm)} · ${esc(r.p.matShort)}</span></span><b class="small nowrap">${r.v ? '' : 'od '}${u.money(company ? pr.net : pr.gross)}</b></a>`;
        }).join('') + `<a href="#/sklep?q=${encodeURIComponent(q)}" class="link small" style="justify-content:center">Pokaż wszystkie wyniki (${search(q).length}) ${I('arrow')}</a>` : '');
      hl = -1;
      box.classList.add('open');
    }, 120);
    input.addEventListener('input', show);
    input.addEventListener('focus', show);
    input.addEventListener('keydown', e => {
      const links = [...box.querySelectorAll('a')];
      if (!links.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
        links.forEach((a, i) => a.classList.toggle('hl', i === hl));
      } else if (e.key === 'Enter' && hl >= 0) { e.preventDefault(); location.hash = links[hl].getAttribute('href'); box.classList.remove('open'); }
      else if (e.key === 'Escape') box.classList.remove('open');
    });
    document.addEventListener('click', e => { if (!e.target.closest('.search')) box.classList.remove('open'); });
    form.addEventListener('submit', e => { e.preventDefault(); box.classList.remove('open'); DF.router.go('/sklep?q=' + encodeURIComponent(input.value.trim())); });
    root.querySelector('[data-burger]').onclick = () => root.querySelector('[data-nav]').classList.toggle('open');
  }

  function renderChrome() {
    const h = document.getElementById('hdr');
    h.innerHTML = header();
    bindHeader(h);
    const f = document.getElementById('ftr');
    f.innerHTML = footer();
    f.querySelector('[data-newsletter]').onsubmit = e => {
      e.preventDefault();
      const email = e.target.email.value.trim();
      if (!u.emailOk(email)) { u.toast('Podaj poprawny adres e-mail.', 'err'); return; }
      DF.db.http('POST', '/api/newsletter', { email }).then(() => { e.target.reset(); u.toast('Dziękujemy! Zapisaliśmy Cię do newslettera.'); }).catch(err => u.toast(err.message, 'err'));
    };
  }

  /** Wstawia treść strony, ustawia tytuł i przewija na górę. */
  function mount(html, title, keepScroll) {
    const m = document.getElementById('main');
    m.innerHTML = html;
    document.title = (title ? title + ' – ' : '') + 'D-Forge · elementy złączne';
    if (!keepScroll) window.scrollTo(0, 0);
    document.querySelectorAll('[data-nav].open').forEach(n => n.classList.remove('open'));
    return m;
  }

  function crumbs(list) {
    return `<nav class="crumb" aria-label="Ścieżka"><a href="#/">Strona główna</a>${list.map(([t, h]) => `<span>${h ? `<a href="${h}">${esc(t)}</a>` : esc(t)}</span>`).join('')}</nav>`;
  }

  function stockLabel(n) {
    if (n <= 0) return `<span class="stock warn"><span class="dot"></span>Na zamówienie · 3–5 dni</span>`;
    if (n < 50) return `<span class="stock warn"><span class="dot"></span>Ostatnie sztuki</span>`;
    return `<span class="stock ok"><span class="dot"></span>W magazynie · wysyłka 24 h</span>`;
  }

  function badges(p) {
    const b = [];
    if (p.tags.includes('bestseller')) b.push('<span class="tag dark">Bestseller</span>');
    if (p.tags.includes('nowosc')) b.push('<span class="tag acc">Nowość</span>');
    if (p.matShort === 'A4') b.push('<span class="tag ok">Odporna na sól</span>');
    return b.join('');
  }

  function productCard(p, company) {
    const v0 = p.variants.reduce((a, v) => v.price < a.price ? v : a, p.variants[0]);
    const pr = DF.price.unit(v0, 1, company);
    const stock = DF.db.stockOf(p);
    return `<article class="pcard">
      <div class="badges">${badges(p)}</div>
      <a href="#/produkt/${p.slug}" class="studio" aria-hidden="true" tabindex="-1">${u.render(p.icon)}</a>
      <div class="body">
        <span class="norm">${esc(p.norm)}</span>
        <h3><a href="#/produkt/${p.slug}">${esc(p.name)} ${esc(p.matShort)}</a></h3>
        <div class="meta"><span class="tag">${p.variants.length} ${u.plural(p.variants.length, 'wariant', 'warianty', 'wariantów')}</span><span class="tag">${esc(p.matShort)}</span></div>
        <div class="foot">
          <div><div class="price"><span class="from">${p.variants.length > 1 ? 'od' : 'cena'}</span>${u.money(company ? pr.net : pr.gross)} <small>/ ${esc(p.unit)} ${company ? 'netto' : 'brutto'}</small></div>${stockLabel(stock)}</div>
          <a href="#/produkt/${p.slug}" class="btn sm dark">Wybierz</a>
        </div>
      </div>
    </article>`;
  }

  function sectionHead(eyebrow, title, text, link) {
    return `<div class="sec-head"><div>${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}<h2 class="h2">${title}</h2>${text ? `<p>${text}</p>` : ''}</div>${link || ''}</div>`;
  }

  /** Walidacja formularza: pola z [required], [type=email], [data-nip]. Zwraca true, gdy wszystko jest OK. */
  function validate(form) {
    let ok = true;
    form.querySelectorAll('.field').forEach(f => f.classList.remove('invalid'));
    form.querySelectorAll('input,select,textarea').forEach(el => {
      const f = el.closest('.field');
      if (!f || el.disabled || el.closest('[hidden]')) return;
      const v = el.value.trim();
      let bad = el.required && !v;
      if (!bad && v && el.type === 'email' && !u.emailOk(v)) bad = true;
      if (!bad && v && el.dataset.nip !== undefined && !u.nipOk(v)) bad = true;
      if (!bad && v && el.dataset.zip !== undefined && !/^\d{2}-\d{3}$/.test(v)) bad = true;
      if (!bad && el.minLength > 0 && v.length < el.minLength) bad = true;
      if (bad) { f.classList.add('invalid'); ok = false; }
    });
    form.querySelectorAll('input[type=checkbox][required]').forEach(c => { if (!c.checked) { ok = false; c.closest('.check').classList.add('red'); } else c.closest('.check').classList.remove('red'); });
    if (!ok) { const first = form.querySelector('.invalid input, .invalid select, .invalid textarea'); if (first) first.focus(); u.toast('Uzupełnij zaznaczone pola.', 'err'); }
    return ok;
  }

  function field(label, name, opts) {
    opts = opts || {};
    const attrs = `name="${name}" id="f_${name}" ${opts.required ? 'required' : ''} ${opts.type ? `type="${opts.type}"` : ''} ${opts.ph ? `placeholder="${esc(opts.ph)}"` : ''} ${opts.nip ? 'data-nip' : ''} ${opts.zip ? 'data-zip' : ''} ${opts.min ? `minlength="${opts.min}"` : ''} ${opts.auto ? `autocomplete="${opts.auto}"` : ''}`;
    let ctl;
    if (opts.select) ctl = `<select ${attrs}>${opts.select.map(o => `<option ${o === opts.value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    else if (opts.area) ctl = `<textarea ${attrs}>${esc(opts.value || '')}</textarea>`;
    else ctl = `<input ${attrs} value="${esc(opts.value || '')}">`;
    return `<label class="field ${opts.full ? 'full' : ''}" for="f_${name}">${esc(label)}${opts.required ? ' *' : ''}${ctl}${opts.hint ? `<span class="hint">${esc(opts.hint)}</span>` : ''}<span class="err">${esc(opts.err || 'To pole jest wymagane.')}</span></label>`;
  }

  return { renderChrome, mount, crumbs, productCard, stockLabel, badges, sectionHead, search, validate, field };
})();
