/* D-Forge · warstwa UX 2.0 (sklep)
   Ładowana po layout.js, przed app.js. Rozszerza DF.site.renderChrome i DF.site.mount o:
   – kompaktowy nagłówek przy przewijaniu (na telefonie chowa się w dół, wraca w górę),
   – szufladę menu mobilnego i dolny pasek nawigacji,
   – filtry sklepu jako panel wysuwany od dołu,
   – przyklejony pasek „Do koszyka” na karcie produktu (telefon),
   – animacje wejścia, licznik statystyk, przycisk „do góry”, skrót „/” do wyszukiwarki. */
(function () {
  const u = DF.u, esc = u.esc, I = u.icon, S = DF.site;
  const mqMobile = matchMedia('(max-width: 900px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const path = () => (DF.router.current && DF.router.current.path) || '/';
  let lastCount = null;

  /* ---------- pomocnicze ---------- */
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function cartCount() { try { return DF.cart.summary(DF.auth.company()).lines.length; } catch (e) { return 0; } }
  function lock(on) { document.body.classList.toggle('lock', on); }

  /* ---------- tło (scrim) wspólne dla szuflady i filtrów ---------- */
  const scrim = el('div', 'scrim');
  scrim.addEventListener('click', closeAll);
  function closeAll() {
    drawer.classList.remove('open');
    document.body.classList.remove('filters-open');
    scrim.classList.remove('on');
    lock(false);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

  /* ---------- szuflada menu ---------- */
  const drawer = el('aside', 'drawer');
  drawer.setAttribute('aria-label', 'Menu');
  drawer.setAttribute('aria-hidden', 'true');
  function renderDrawer() {
    const s = DF.db.settings.shop;
    const user = DF.auth.user(), company = DF.auth.company();
    const accHref = company ? '#/b2b/panel' : user && DF.auth.isStaff() ? '/admin' : user ? '#/konto' : '#/logowanie';
    const accLbl = company ? esc(company.name) : user ? esc(user.name) : 'Zaloguj się';
    const accSub = company ? 'Panel B2B' : user ? 'Moje konto' : 'lub załóż konto w 30 sekund';
    const p = '#' + path();
    const link = (h, ic, t) => `<a href="${h}" class="${p === h ? 'on' : ''}">${I(ic)}${t}${I('chev')}</a>`;
    drawer.innerHTML = `
      <div class="drawer-h"><a href="#/" class="logo"><svg><use href="#i-logo"/></svg>D-Forge</a><button class="icon-btn" data-close aria-label="Zamknij menu">${I('x')}</button></div>
      <div class="drawer-b">
        <a class="acc-card" href="${accHref}"><span class="icon-btn">${I(company ? 'building' : 'user')}</span><span><b>${accLbl}</b><small>${accSub}</small></span>${I('chev')}</a>
        <div class="grp">Kategorie</div>
        <div class="cats">${DF.catalog.categories.map(c => `<a href="#/sklep/${c.id}"><span class="studio">${u.render(c.icon)}</span>${esc(c.name)}</a>`).join('')}</div>
        <div class="grp">Na skróty</div>
        <div class="links">
          ${link('#/sklep', 'grid', 'Wszystkie produkty')}
          ${link('#/fotowoltaika', 'sun', 'Fotowoltaika')}
          ${link('#/b2b', 'building', 'Dla firm (B2B)')}
          ${link('#/wycena', 'file', 'Zapytanie ofertowe')}
          ${link('#/normy', 'layers', 'Tabele norm')}
          ${link('#/o-firmie', 'info', 'O firmie')}
          ${link('#/faq', 'msg', 'Najczęstsze pytania')}
          ${link('#/kontakt', 'phone', 'Kontakt')}
        </div>
        <div class="contact">
          <a href="tel:+48${s.phone.replace(/\s/g, '')}">${I('phone')}${esc(s.phone)}</a>
          <a href="mailto:${esc(s.email)}">${I('mail')}${esc(s.email)}</a>
          <span class="small">${esc(s.hours)} · zamówienia do ${esc(DF.db.settings.cutoff)} wysyłamy tego samego dnia</span>
        </div>
      </div>`;
    drawer.querySelector('[data-close]').onclick = closeAll;
    drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeAll));
  }
  function openDrawer() {
    renderDrawer();
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    scrim.classList.add('on');
    lock(true);
    setTimeout(() => { const b = drawer.querySelector('[data-close]'); if (b) b.focus(); }, 50);
  }

  /* ---------- dolny pasek (telefon) ---------- */
  const tabbar = el('nav', 'tabbar');
  tabbar.setAttribute('aria-label', 'Nawigacja dolna');
  function renderTabbar() {
    const p = path(), n = cartCount();
    const user = DF.auth.user(), company = DF.auth.company();
    const accHref = company ? '#/b2b/panel' : user ? '#/konto' : '#/logowanie';
    const on = test => test ? 'on' : '';
    tabbar.innerHTML = `
      <a href="#/" class="${on(p === '/')}">${I('home')}Start</a>
      <a href="#/sklep" class="${on(/^\/(sklep|produkt)/.test(p))}">${I('grid')}Sklep</a>
      <button type="button" data-tsearch>${I('search')}Szukaj</button>
      <a href="#/koszyk" class="${on(/^\/(koszyk|zamowienie)/.test(p))}">${I('cart')}${n ? `<span class="bd">${n}</span>` : ''}Koszyk</a>
      <a href="${accHref}" class="${on(/^\/(konto|logowanie|rejestracja|b2b\/)/.test(p))}">${I(company ? 'building' : 'user')}Konto</a>`;
    tabbar.querySelector('[data-tsearch]').onclick = () => {
      document.body.classList.remove('hdr-hide');
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      const i = document.querySelector('.search input');
      if (i) setTimeout(() => i.focus(), 60);
    };
  }

  /* ---------- przycisk „do góry” ---------- */
  const toTop = el('button', 'to-top', I('arrow'));
  toTop.setAttribute('aria-label', 'Przewiń do góry');
  toTop.onclick = () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });

  /* ---------- przewijanie: cień, chowanie nagłówka, „do góry” ---------- */
  let lastY = window.scrollY, ticking = false;
  function onScroll() {
    const y = window.scrollY, b = document.body;
    b.classList.toggle('scrolled', y > 10);
    toTop.classList.toggle('show', y > 900);
    if (mqMobile.matches && !b.classList.contains('lock')) {
      const focusInSearch = document.activeElement && document.activeElement.closest && document.activeElement.closest('.search');
      if (y > lastY + 6 && y > 140 && !focusInSearch) b.classList.add('hdr-hide');
      else if (y < lastY - 6 || y < 80) b.classList.remove('hdr-hide');
    } else b.classList.remove('hdr-hide');
    lastY = y; ticking = false;
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  function measureHeader() {
    const h = document.querySelector('header.site');
    if (h) document.documentElement.style.setProperty('--hdr-h', h.offsetHeight + 'px');
  }
  window.addEventListener('resize', u.debounce(measureHeader, 100));

  /* ---------- rozszerzenie nagłówka ---------- */
  const origChrome = S.renderChrome;
  S.renderChrome = function () {
    origChrome.apply(this, arguments);
    if (!scrim.isConnected) document.body.append(scrim, drawer, tabbar, toTop);
    // burger → szuflada
    const burger = document.querySelector('#hdr [data-burger]');
    if (burger) { burger.onclick = openDrawer; burger.setAttribute('aria-expanded', 'false'); }
    // podpowiedź skrótu klawiszowego
    const form = document.querySelector('#hdr [data-search]');
    if (form && !form.querySelector('.kbd-hint')) form.querySelector('button').insertAdjacentHTML('beforebegin', '<span class="kbd-hint" aria-hidden="true">/</span>');
    // aktywna pozycja menu
    const p = '#' + path();
    document.querySelectorAll('#hdr .nav > a').forEach(a => a.classList.toggle('on', p.startsWith(a.getAttribute('href'))));
    // stopka: sekcje rozwijane na telefonie
    document.querySelectorAll('#ftr .cols > div:not(:first-child)').forEach(d => {
      const h = d.querySelector('h4');
      if (!h || h.querySelector('.ic')) return;
      d.classList.add('fold');
      h.insertAdjacentHTML('beforeend', I('chevd'));
      h.setAttribute('role', 'button'); h.tabIndex = 0;
      const t = () => { d.classList.toggle('open'); h.setAttribute('aria-expanded', d.classList.contains('open')); };
      h.onclick = t; h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } };
    });
    // licznik koszyka – animacja przy dodaniu
    const n = cartCount();
    renderTabbar();
    if (lastCount !== null && n > lastCount) document.querySelectorAll('.cart-btn .bd, .tabbar .bd').forEach(b => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    lastCount = n;
    measureHeader();
    onScroll();
  };

  /* ---------- rozszerzenie montowania strony ---------- */
  const origMount = S.mount;
  S.mount = function (html, title, keepScroll) {
    closeAll();
    // okno modalne nie powinno „przeżyć” przejścia na inną stronę
    document.querySelectorAll('.modal-bg [data-close]').forEach(b => b.click());
    const m = origMount.apply(this, arguments);
    if (!keepScroll && !reduced) { m.classList.remove('page-in'); void m.offsetWidth; m.classList.add('page-in'); }
    requestAnimationFrame(() => enhance(m, keepScroll));
    return m;
  };

  /* animacje pojawiania się */
  const io = !reduced && 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }) : null;
  function reveal(root, keepScroll) {
    if (!io || keepScroll) return;
    const groups = new Map();
    root.querySelectorAll('.stat, .cat-card, .pcard, .feature, .sector, .step-h, .band, .faq details, .kpi, .co-block, .cat-hero, .mini-panel').forEach(e => {
      if (e.closest('.rv') ) return;
      const parent = e.parentElement;
      const i = groups.get(parent) || 0; groups.set(parent, i + 1);
      e.style.setProperty('--d', Math.min(i, 6) * 0.06 + 's');
      e.classList.add('rv');
      io.observe(e);
    });
  }

  /* licznik liczb w statystykach strony głównej */
  function countUp(root) {
    if (reduced) return;
    root.querySelectorAll('.stat b').forEach(b => {
      const txt = b.textContent, m = txt.match(/^([−-]?)([\d\s ]+)(.*)$/);
      if (!m) return;
      const target = parseInt(m[2].replace(/\D/g, ''), 10);
      if (!target || target < 5) return;
      const fmt = n => m[1] + u.num(n) + m[3];
      b.textContent = fmt(0);
      const run = () => {
        const t0 = performance.now(), dur = 1100;
        const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); b.textContent = fmt(Math.round(target * e)); if (k < 1) requestAnimationFrame(step); else b.textContent = txt; };
        requestAnimationFrame(step);
      };
      if (io) { const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { run(); o.disconnect(); } }); o.observe(b); } else run();
    });
  }

  /* sklep: przycisk filtrów na telefonie */
  function shopFilters(root) {
    const f = root.querySelector('.filters'), tb = root.querySelector('.toolbar');
    if (!f || !tb) return;
    const active = f.querySelectorAll('input:checked, .chip.on').length;
    if (!f.querySelector('.filters-h')) f.insertAdjacentHTML('afterbegin', `<div class="filters-h"><b>Filtry</b><button class="icon-btn" data-fclose aria-label="Zamknij filtry">${I('x')}</button></div>`);
    f.querySelector('[data-fclose]').onclick = closeAll;
    const btn = el('button', 'btn line sm filter-toggle', `${I('filter')}Filtry${active ? ` <span class="tag acc">${active}</span>` : ''}`);
    btn.type = 'button';
    btn.onclick = () => { document.body.classList.add('filters-open'); scrim.classList.add('on'); lock(true); };
    tb.querySelector('.row:last-child').prepend(btn);
  }

  /* produkt: przyklejony pasek zakupu */
  let mbuy = null, mbuyIO = null;
  function mobileBuy(root) {
    if (mbuy) { mbuy.remove(); mbuy = null; }
    if (mbuyIO) { mbuyIO.disconnect(); mbuyIO = null; }
    document.body.classList.remove('has-mbuy');
    const buy = root.querySelector('[data-buy]');
    if (!buy) return;
    mbuy = el('div', 'mbuy');
    mbuy.setAttribute('aria-hidden', 'true');
    document.body.appendChild(mbuy);
    const sync = () => {
      const big = buy.querySelector('.price-box .big'), h = buy.querySelector('h1'), add = buy.querySelector('[data-add]');
      if (!big || !add) return;
      const price = (big.childNodes[0] && big.childNodes[0].textContent || '').trim();
      mbuy.innerHTML = `<div class="p"><small>${esc(h ? h.textContent : '')}</small><b>${esc(price)}</b></div><button class="btn" type="button" tabindex="-1">${I('cart')}Do koszyka</button>`;
      mbuy.querySelector('button').onclick = () => add.click();
      if (mbuyIO) mbuyIO.disconnect();
      mbuyIO = new IntersectionObserver(es => {
        const show = !es[0].isIntersecting && es[0].boundingClientRect.top > 0;
        mbuy.classList.toggle('show', show);
        document.body.classList.toggle('has-mbuy', show);
      });
      mbuyIO.observe(add);
    };
    sync();
    new MutationObserver(sync).observe(buy, { childList: true });
  }

  /* tabele bez przewijania poziomego */
  function wrapTables(root) {
    root.querySelectorAll('table.t').forEach(t => {
      if (t.closest('.table-wrap, .mini-panel')) return;
      const w = el('div', 'table-wrap'); t.parentNode.insertBefore(w, t); w.appendChild(t);
    });
  }

  /* przyciski formularzy: stan „wysyłanie” */
  function busyForms(root) {
    root.querySelectorAll('form').forEach(f => f.addEventListener('submit', () => {
      const b = f.querySelector('button[type=submit], button:not([type])');
      if (!b || b.classList.contains('loading')) return;
      setTimeout(() => { if (document.querySelector('.field.invalid')) return; b.classList.add('loading'); setTimeout(() => b.classList.remove('loading'), 2500); }, 0);
    }));
  }

  function enhance(m, keepScroll) {
    reveal(m, keepScroll);
    countUp(m);
    shopFilters(m);
    mobileBuy(m);
    wrapTables(m);
    busyForms(m);
  }

  /* ---------- skrót „/” – wyszukiwarka ---------- */
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const i = document.querySelector('.search input');
    if (i) { e.preventDefault(); document.body.classList.remove('hdr-hide'); i.focus(); i.select(); }
  });

  mqMobile.addEventListener && mqMobile.addEventListener('change', () => { closeAll(); measureHeader(); onScroll(); });
})();
