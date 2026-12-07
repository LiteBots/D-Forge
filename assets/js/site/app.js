/* D-Forge · start sklepu: rejestracja adresów (routing) i odświeżanie nagłówka. */
(function () {
  const P = DF.pages, R = DF.router;
  R.on('/', P.home)
    .on('/sklep', P.shop).on('/sklep/:cat', P.shop)
    .on('/produkt/:slug', P.product)
    .on('/koszyk', P.cart)
    .on('/zamowienie', P.checkout).on('/zamowienie/:id', P.thanks)
    .on('/logowanie', P.login).on('/rejestracja', P.register)
    .on('/konto', P.account).on('/konto/:tab', P.account)
    .on('/b2b', P.b2b)
    .on('/b2b/panel', P.b2bDash)
    .on('/b2b/szybkie-zamowienie', P.b2bQuick)
    .on('/b2b/cennik', P.b2bPrices)
    .on('/b2b/zamowienia', P.b2bOrders).on('/b2b/zamowienia/:id', P.b2bOrders)
    .on('/b2b/faktury', P.b2bInvoices)
    .on('/b2b/listy', P.b2bLists)
    .on('/b2b/wiadomosci', P.b2bMessages).on('/b2b/wiadomosci/:id', P.b2bMessages)
    .on('/b2b/firma', P.b2bCompany)
    .on('/o-firmie', P.about).on('/oferta', P.sectors).on('/fotowoltaika', P.pv)
    .on('/normy', P.norms).on('/faq', P.faq).on('/kontakt', P.contact).on('/wycena', P.quote)
    .on('/regulamin', () => P.doc('regulamin')).on('/prywatnosc', () => P.doc('prywatnosc'))
    .on('/dostawa', () => P.doc('dostawa')).on('/zwroty', () => P.doc('zwroty'))
    .notFound(P.notFound)
    .before(() => { DF.site.renderChrome(); });

  // nagłówek (koszyk, konto) odświeża się po każdej zmianie
  ['df:cart', 'df:auth'].forEach(ev => window.addEventListener(ev, () => DF.site.renderChrome()));
  window.addEventListener('df:data', () => R.resolve());

  // baner cookies (zgoda zapisywana lokalnie)
  if (!localStorage.getItem('dforge_cookies')) {
    const b = document.createElement('div');
    b.className = 'cookie';
    b.innerHTML = `<div><b>Używamy plików cookies</b><p class="small muted mb0">Niezbędne do działania sklepu oraz – za Twoją zgodą – analityczne i marketingowe (Google Analytics, Google Ads). <a class="link" href="#/prywatnosc">Więcej</a></p></div>
      <div class="row"><button class="btn line sm" data-c="necessary">Tylko niezbędne</button><button class="btn sm" data-c="all">Akceptuję wszystkie</button></div>`;
    document.body.appendChild(b);
    b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { localStorage.setItem('dforge_cookies', x.dataset.c); b.remove(); });
  }
  R.start();
})();
