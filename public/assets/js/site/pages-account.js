/* D-Forge · logowanie, rejestracja, konto klienta detalicznego, strona „Dla firm” z wnioskiem B2B. */
DF.pages = DF.pages || {};
(function () {
  const u = DF.u, esc = u.esc, I = u.icon, S = DF.site;

  function afterLogin(user, next) {
    if (user.role === 'admin') { location.href = '/admin'; return; }
    DF.router.go(next || (user.role === 'b2b' ? '/b2b/panel' : '/konto'));
  }
  const busy = (btn, on) => { if (btn) { btn.disabled = on; btn.classList.toggle('loading', on); } };

  DF.pages.login = function (params, q) {
    const cur = DF.auth.user();
    if (cur) return afterLogin(cur, q.next);
    S.mount(`<div class="wrap"><div class="login-box">
      <form class="card pad-lg" data-login novalidate>
        <div class="eyebrow">${I('lock')}Logowanie</div><h1 class="h2">Witaj ponownie</h1>
        <p class="muted">Jedno konto do sklepu i panelu B2B. Firmy po zalogowaniu widzą swoje ceny netto.</p>
        <div class="stack mt">
          ${S.field('E-mail', 'email', { required: true, type: 'email', auto: 'username', err: 'Podaj poprawny adres e-mail.' })}
          <label class="field" for="f_password">Hasło *<input type="password" name="password" id="f_password" required autocomplete="current-password"><span class="err">Podaj hasło.</span></label>
          <div class="row between small"><span></span><a class="link" href="#/kontakt" data-reset>Nie pamiętasz hasła?</a></div>
          <div class="small red" data-err></div>
          <button class="btn lg block">Zaloguj się</button>
          <p class="center small muted">Nie masz konta? <a class="link" href="#/rejestracja">Załóż konto</a> · Firma? <a class="link" href="#/b2b">Wniosek B2B</a></p>
        </div>
      </form>
      <div class="card pad-lg">
        <div class="eyebrow">${I('building')}Konto firmowe B2B</div>
        <h2 class="h3">Kupujesz dla firmy?</h2>
        <p class="muted">Po weryfikacji firmy zobaczysz swoje ceny netto, zamówisz z odroczonym terminem płatności i napiszesz bezpośrednio do opiekuna handlowego.</p>
        <div class="stack mt">${[['coins', 'Rabat grupowy do −26% i ceny kontraktowe'], ['invoice', 'Przelew 14–30 dni w ramach limitu kupieckiego'], ['bolt', 'Szybkie zamówienie z listy kodów lub pliku CSV'], ['msg', 'Kontakt z opiekunem przez panel']].map(([ic, t]) => `<div class="row" style="gap:10px">${I(ic)}<span>${t}</span></div>`).join('')}</div>
        <a class="btn line mt" href="#/b2b">Złóż wniosek B2B</a>
      </div>
    </div></div>`, 'Logowanie');
    const f = document.querySelector('[data-login]');
    const go = async (email, pw) => {
      const btn = f.querySelector('button.btn'); busy(btn, true);
      const r = await DF.auth.login(email, pw);
      busy(btn, false);
      if (r.error) { f.querySelector('[data-err]').textContent = r.error; return; }
      u.toast('Zalogowano: ' + r.user.name);
      afterLogin(r.user, q.next);
    };
    f.onsubmit = e => { e.preventDefault(); if (!S.validate(f)) return; go(f.email.value, f.password.value); };
    f.querySelector('[data-reset]').onclick = e => { e.preventDefault(); const sh = DF.db.settings.shop; u.modal({ title: 'Nie pamiętasz hasła?', body: `<p>Napisz lub zadzwoń do nas – po potwierdzeniu, że to Twoje konto, ustawimy nowe hasło.</p><div class="stack"><a class="link" href="mailto:${esc(sh.email)}?subject=${encodeURIComponent('Reset hasła do konta')}">${I('mail')} ${esc(sh.email)}</a><a class="link" href="tel:+48${esc(sh.phone.replace(/\s/g, ''))}">${I('phone')} ${esc(sh.phone)}</a></div>`, actions: '<button class="btn" data-close>OK</button>' }); };
  };

  DF.pages.register = function () {
    S.mount(`<div class="wrap" style="max-width:640px"><form class="card pad-lg" style="margin:30px auto" data-reg novalidate>
      <div class="eyebrow">${I('user')}Nowe konto</div><h1 class="h2">Załóż konto</h1>
      <p class="muted">Historia zamówień i szybsze zakupy. Kupujesz dla firmy? <a class="link" href="#/b2b">Złóż wniosek B2B</a>.</p>
      <div class="form-grid mt">
        ${S.field('Imię i nazwisko', 'name', { required: true, full: true, auto: 'name' })}
        ${S.field('E-mail', 'email', { required: true, type: 'email', auto: 'email', err: 'Podaj poprawny adres e-mail.' })}
        ${S.field('Telefon', 'phone', { type: 'tel', auto: 'tel' })}
        <label class="field full" for="f_password">Hasło *<input type="password" name="password" id="f_password" required minlength="8" autocomplete="new-password"><span class="hint">Minimum 8 znaków</span><span class="err">Hasło musi mieć min. 8 znaków.</span></label>
      </div>
      <label class="check mt"><input type="checkbox" name="terms" required>Akceptuję regulamin i politykę prywatności. *</label>
      <label class="check mt"><input type="checkbox" name="newsletter">Chcę dostawać newsletter (opcjonalnie)</label>
      <div class="small red mt" data-err></div>
      <button class="btn lg block mt">Załóż konto</button>
    </form></div>`, 'Rejestracja');
    const f = document.querySelector('[data-reg]');
    f.onsubmit = async e => {
      e.preventDefault();
      if (!S.validate(f)) return;
      const btn = f.querySelector('button.btn'); busy(btn, true);
      const r = await DF.auth.register(u.formData(f));
      busy(btn, false);
      if (r.error) { f.querySelector('[data-err]').textContent = r.error; return; }
      u.toast('Konto założone. Witamy!');
      DF.router.go('/konto');
    };
  };

  /* ---------------- konto klienta detalicznego ---------------- */
  DF.pages.account = function (params) {
    const user = DF.auth.user();
    if (!user) return DF.router.go('/logowanie?next=/konto');
    if (user.role === 'b2b') return DF.router.go('/b2b/panel');
    const tab = params.tab || 'zamowienia';
    const orders = DF.db.list('orders').filter(o => o.userId === user.id).sort((a, b) => b.createdAt - a.createdAt);
    const side = `<aside class="side"><div class="who"><div class="avatar">${esc(user.name.split(' ').map(x => x[0]).join(''))}</div><b style="margin-top:10px">${esc(user.name)}</b><span class="small muted">${esc(user.email)}</span></div>
      ${[['zamowienia', 'box', 'Zamówienia'], ['dane', 'user', 'Moje dane'], ['bezpieczenstwo', 'lock', 'Hasło']].map(([k, ic, t]) => `<a href="#/konto/${k}" class="${tab === k ? 'on' : ''}">${I(ic)}${t}</a>`).join('')}
      <a href="#/b2b">${I('building')}Konto firmowe B2B</a><a href="#/" data-logout>${I('logout')}Wyloguj</a></aside>`;
    let body = '';
    if (tab === 'zamowienia') {
      body = `<h1 class="h2">Moje zamówienia</h1>${orders.length ? `<div class="card"><div class="table-wrap"><table class="t">
        <thead><tr><th>Numer</th><th>Data</th><th>Status</th><th>Produkty</th><th class="r">Kwota</th><th></th></tr></thead>
        <tbody>${orders.map(o => `<tr><td><b>${esc(o.no)}</b></td><td>${u.date(o.createdAt)}</td><td><span class="tag ${DF.db.STATUSES[o.status].cls}">${DF.db.STATUSES[o.status].name}</span></td><td class="small">${o.items.length} poz.</td><td class="r"><b>${u.money(o.totals.gross)}</b></td><td class="r"><button class="btn sm line" data-again="${o.id}">${I('refresh')}Kup ponownie</button></td></tr>`).join('')}</tbody></table></div></div>`
        : `<div class="card empty">${I('box')}<h3>Nie masz jeszcze zamówień</h3><a href="#/sklep" class="btn">Przejdź do sklepu</a></div>`}`;
    } else if (tab === 'dane') {
      body = `<h1 class="h2">Moje dane</h1><form class="card pad-lg" data-me novalidate><div class="form-grid">
        ${S.field('Imię i nazwisko', 'name', { required: true, value: user.name })}${S.field('Telefon', 'phone', { value: user.phone })}
        ${S.field('E-mail', 'email', { required: true, type: 'email', value: user.email, full: true })}${S.field('Miejscowość', 'city', { value: user.city })}
        </div><label class="check mt"><input type="checkbox" name="newsletter" ${user.newsletter ? 'checked' : ''}>Newsletter</label><button class="btn mt">Zapisz zmiany</button></form>`;
    } else {
      body = `<h1 class="h2">Zmiana hasła</h1><form class="card pad-lg" data-pw novalidate><div class="stack" style="max-width:420px">
        <label class="field">Obecne hasło<input type="password" name="old" required><span class="err">Podaj obecne hasło.</span></label>
        <label class="field">Nowe hasło<input type="password" name="pw" required minlength="8"><span class="err">Min. 8 znaków.</span></label>
        <button class="btn">Zmień hasło</button></div></form>`;
    }
    S.mount(`<div class="wrap">${S.crumbs([['Moje konto']])}<div class="acc-layout">${side}<div>${body}</div></div></div>`, 'Moje konto');
    const m = document.getElementById('main');
    m.querySelector('[data-logout]').onclick = async e => { e.preventDefault(); await DF.auth.logout(); u.toast('Wylogowano'); DF.router.go('/'); };
    m.querySelectorAll('[data-again]').forEach(b => b.onclick = () => {
      const o = DF.db.find('orders', b.dataset.again);
      let n = 0;
      o.items.forEach(i => { if (DF.db.variant(i.sku)) { DF.cart.add(i.sku, i.qty); n++; } });
      u.toast('Dodano do koszyka: ' + n + ' poz.'); DF.router.go('/koszyk');
    });
    const me = m.querySelector('[data-me]');
    if (me) me.onsubmit = e => { e.preventDefault(); if (!S.validate(me)) return; DF.db.update('users', user.id, u.formData(me)); u.toast('Zapisano'); window.dispatchEvent(new Event('df:auth')); };
    const pw = m.querySelector('[data-pw]');
    if (pw) pw.onsubmit = e => {
      e.preventDefault(); if (!S.validate(pw)) return;
      DF.db.http('POST', '/api/account/password', { old: pw.old.value, password: pw.pw.value })
        .then(() => { pw.reset(); u.toast('Hasło zmienione'); }).catch(err => u.toast(err.message, 'err'));
    };
  };

  /* ---------------- dla firm (B2B) – strona i wniosek ---------------- */
  DF.pages.b2b = function () {
    const g = DF.db.settings.groups;
    const company = DF.auth.company();
    S.mount(`<div class="wrap">${S.crumbs([['Dla firm']])}
      <div class="band dark" style="margin-bottom:28px">
        <div><div class="eyebrow" style="color:#9db0ff">${I('building')}Program B2B</div>
          <h1 class="h1">Hurtowe ceny, odroczony termin i własny opiekun</h1>
          <p class="lead">Konto firmowe w D-Forge to panel zakupowy, w którym widzisz swoje ceny netto, limit kupiecki, faktury i historię zamówień – oraz piszesz bezpośrednio do opiekuna handlowego.</p>
          <div class="row wrap">${company ? '<a class="btn lg" href="#/b2b/panel">Przejdź do panelu</a>' : '<a class="btn lg" href="#wniosek" data-scroll>Złóż wniosek</a><a class="btn lg light" href="#/logowanie">Mam już konto</a>'}</div></div>
        <div class="mini-panel"><b>Grupy rabatowe</b><div class="stack mt">${Object.keys(g).map(k => `<div class="row between"><span><b>${g[k].name}</b><br><span class="small muted">${k === 'A' ? 'od pierwszego zamówienia' : k === 'B' ? 'obroty od 3 tys. zł / mies.' : 'obroty od 10 tys. zł / mies.'}</span></span><span class="tag ok" style="font-size:15px">−${Math.round(g[k].disc * 100)}%</span></div>`).join('')}</div>
          <p class="small muted mt0" style="margin-top:14px">Rabat grupowy łączy się z rabatem ilościowym. Dla stałych pozycji ustalamy ceny kontraktowe.</p></div>
      </div>
      <div class="grid g4">${[['coins', 'Twoje ceny', 'Rabat grupowy i ceny kontraktowe widoczne od razu po zalogowaniu.'], ['invoice', 'Odroczony termin', 'Przelew 14, 21 lub 30 dni w ramach limitu kupieckiego.'], ['bolt', 'Szybkie zamówienie', 'Wklej listę kodów z ilościami lub wgraj plik CSV.'], ['msg', 'Opiekun handlowy', 'Bezpośredni kontakt przez panel, telefon i e-mail.']].map(([ic, t, d]) => `<div class="card pad"><div class="feature" style="flex-direction:column"><div class="fi">${I(ic)}</div><div><h3>${t}</h3><p>${d}</p></div></div></div>`).join('')}</div>
      ${company ? '' : `<section class="section tight" id="wniosek"><div class="grid g2" style="gap:28px;align-items:start;grid-template-columns:1fr 1.3fr">
        <div><div class="eyebrow">Wniosek</div><h2 class="h2">Załóż konto firmowe</h2><p class="lead">Wypełnij formularz – zweryfikujemy firmę w ciągu 1 dnia roboczego i prześlemy dane logowania.</p>
          <div class="steps-h" style="grid-template-columns:1fr;gap:10px">
            <div class="step-h"><h3>Wypełnij wniosek</h3><p>Dane firmy, osoba kontaktowa i szacowane obroty.</p></div>
            <div class="step-h"><h3>Weryfikacja (1 dzień)</h3><p>Sprawdzamy firmę i przypisujemy grupę rabatową oraz opiekuna.</p></div>
            <div class="step-h"><h3>Kupujesz taniej</h3><p>Logujesz się i od razu widzisz swoje ceny.</p></div></div></div>
        <form class="card pad-lg" data-apply novalidate><div class="form-grid">
          ${S.field('Nazwa firmy', 'name', { required: true, full: true })}
          ${S.field('NIP', 'nip', { required: true, nip: true, err: 'Podaj poprawny NIP (10 cyfr).' })}
          ${S.field('Branża', 'industry', { select: ['Budownictwo', 'Fotowoltaika', 'Konstrukcje stalowe', 'Produkcja', 'Stolarka i meble', 'Rolnictwo', 'Instalacje', 'Handel', 'Inna'] })}
          ${S.field('Ulica i numer', 'street', { required: true, full: true })}
          ${S.field('Kod pocztowy', 'zip', { required: true, zip: true, ph: '00-000', err: 'Format: 00-000' })}
          ${S.field('Miejscowość', 'city', { required: true })}
          ${S.field('Osoba kontaktowa', 'contact', { required: true })}
          ${S.field('Telefon', 'phone', { required: true, type: 'tel' })}
          ${S.field('E-mail (login)', 'email', { required: true, type: 'email', err: 'Podaj poprawny adres e-mail.' })}
          <label class="field" for="f_apw">Hasło do panelu *<input type="password" name="password" id="f_apw" required minlength="8" autocomplete="new-password"><span class="hint">Min. 8 znaków – zalogujesz się nim po akceptacji wniosku</span><span class="err">Hasło musi mieć min. 8 znaków.</span></label>
          ${S.field('Szacowane zakupy', 'volume', { select: ['do 2 tys. zł / mies.', '2–5 tys. zł / mies.', '5–10 tys. zł / mies.', 'powyżej 10 tys. zł / mies.'] })}
          ${S.field('Czego najczęściej potrzebujecie?', 'note', { area: true, full: true, ph: 'np. pręty gwintowane M10–M16, kotwy, zestawy PV' })}
        </div>
        <label class="check mt"><input type="checkbox" name="termin">Wnioskuję o płatność z odroczonym terminem</label>
        <label class="check mt"><input type="checkbox" name="rodo" required>Akceptuję regulamin B2B i politykę prywatności. *</label>
        <button class="btn lg mt">${I('send')}Wyślij wniosek</button></form>
      </div></section>`}
    </div>`, 'Dla firm – B2B');
    const sc = document.querySelector('[data-scroll]');
    if (sc) sc.onclick = e => { e.preventDefault(); document.getElementById('wniosek').scrollIntoView({ behavior: 'smooth' }); };
    const f = document.querySelector('[data-apply]');
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      if (!S.validate(f)) return;
      const d = u.formData(f);
      const btn = f.querySelector('button.btn'); busy(btn, true);
      try { await DF.db.http('POST', '/api/b2b/apply', d); }
      catch (err) { busy(btn, false); u.toast(err.message, 'err'); return; }
      f.innerHTML = `<div class="thanks" style="margin:10px auto"><div class="big-ic">${I('check')}</div><h2 class="h3">Wniosek wysłany</h2><p class="muted">Zweryfikujemy firmę <b>${esc(d.name)}</b> w ciągu 1 dnia roboczego i zadzwonimy lub napiszemy na ${esc(d.email)}.</p><p class="small muted">Po akceptacji zalogujesz się tym e-mailem i hasłem podanym we wniosku.</p></div>`;
    };
  };
})();
