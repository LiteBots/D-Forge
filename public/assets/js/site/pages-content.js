/* D-Forge · strony treściowe: strona główna, o firmie, branże, fotowoltaika, normy, FAQ, kontakt, wycena, dokumenty. */
DF.pages = DF.pages || {};
(function () {
  const u = DF.u, esc = u.esc, I = u.icon, S = DF.site;
  const cats = DF.catalog.categories;

  const FAQ = [
    ['Jak szybko wysyłacie zamówienia?', 'Zamówienia opłacone do 14:00 w dni robocze wysyłamy tego samego dnia. Paczkomaty i kurier DPD dostarczają zwykle następnego dnia roboczego. Odbiór osobisty w Słupsku jest możliwy od razu po potwierdzeniu kompletacji.'],
    ['Czy wystawiacie faktury VAT?', 'Tak. Fakturę VAT wystawiamy do każdego zamówienia – wystarczy zaznaczyć „Chcę fakturę” i podać NIP. Firmy z kontem B2B dostają faktury automatycznie i mogą je pobrać w panelu.'],
    ['Jak założyć konto firmowe B2B?', 'Wypełnij krótki formularz w zakładce „Dla firm”. Weryfikujemy firmę w ciągu 1 dnia roboczego, przypisujemy grupę rabatową, opiekuna handlowego i – jeśli to potrzebne – limit kupiecki z odroczonym terminem płatności.'],
    ['Czy mogę kupić mniej niż całe opakowanie?', 'Tak. Większość pozycji sprzedajemy na sztuki. Przy większych ilościach cena za sztukę automatycznie spada – progi rabatowe widać na karcie każdego produktu.'],
    ['Czy wydajecie atesty i certyfikaty?', 'Na życzenie dołączamy atest 3.1 wg EN 10204 oraz deklaracje zgodności. Zaznacz to w uwagach do zamówienia lub napisz do opiekuna B2B.'],
    ['Jak dobrać śrubę do mojego zastosowania?', 'Skorzystaj z tabel norm lub zadzwoń – doradzimy klasę wytrzymałości, materiał i powłokę. Do konstrukcji na zewnątrz polecamy stal nierdzewną A2, nad morzem i w basenach – A4.'],
    ['Jakie są koszty dostawy?', 'Paczkomat od 16,99 zł, kurier DPD od 19,99 zł, przesyłka paletowa od 149 zł. Przy zamówieniach od 300 zł brutto dostawa paczkowa jest gratis (dla firm B2B – od 1000 zł netto).'],
    ['Czy mogę zwrócić towar?', 'Klienci indywidualni mogą odstąpić od umowy w ciągu 14 dni bez podania przyczyny. Towar musi być nieużywany, w oryginalnym opakowaniu. Szczegóły w zakładce „Zwroty i reklamacje”.']
  ];

  /* ---------------- strona główna ---------------- */
  DF.pages.home = function () {
    const company = DF.auth.company();
    const products = DF.db.list('products').filter(p => p.active);
    const nVar = products.reduce((a, p) => a + p.variants.length, 0);
    const best = products.filter(p => p.tags.includes('bestseller')).slice(0, 8);
    const maxDisc = Math.max(...Object.values(DF.db.settings.groups).map(g => g.disc));
    const sample = DF.db.product('sruba-szesciokatna-din-933-8-8-ocynk');
    const sv = sample.variants.find(v => v.label === 'M10×50') || sample.variants[0];
    const g = DF.db.settings.groups;

    S.mount(`
    <section class="hero"><div class="wrap">
      <div class="hero-grid">
        <div class="hero-main">
          <div class="eyebrow">${I('bolt')}Hurtownia elementów złącznych · Słupsk</div>
          <h1 class="h1">Śruby, kotwy i systemy montażowe. <span class="grad">Wysyłka w 24 godziny.</span></h1>
          <p class="lead">Ponad ${u.num(Math.floor(nVar / 100) * 100)} pozycji z magazynu w Słupsku: od pojedynczej nakrętki po palety dla firm budowlanych, instalatorów PV i zakładów produkcyjnych.</p>
          <div class="row wrap">
            <a href="#/sklep" class="btn lg">Przejdź do sklepu ${I('arrow')}</a>
            <a href="#/b2b" class="btn lg line">Konto dla firm</a>
          </div>
          <div class="hero-pts"><span>${I('check')}Faktura VAT</span><span>${I('check')}Atesty 3.1 na życzenie</span><span>${I('check')}Odbiór osobisty w Słupsku</span></div>
        </div>
        <div class="hero-visual" aria-hidden="true">
          <svg class="r1" viewBox="0 0 420 170"><use href="#i-bolt"/></svg>
          <svg class="r2" viewBox="0 0 200 170"><use href="#i-nut"/></svg>
          <svg class="r3" viewBox="0 0 200 150"><use href="#i-washer"/></svg>
          <div class="float-card" style="left:24px;top:24px"><span class="muted">Zamów do ${esc(DF.db.settings.cutoff)}</span><b>wyślemy jeszcze dziś</b></div>
          <div class="float-card" style="right:24px;top:46%"><span class="muted">Ceny dla firm</span><b class="accent">do −${Math.round(maxDisc * 100)}%</b></div>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><b>${u.num(nVar)}</b><span>wariantów produktów w sklepie</span></div>
        <div class="stat"><b>24 h</b><span>wysyłka zamówień z magazynu</span></div>
        <div class="stat"><b>A2 · A4</b><span>pełna oferta stali nierdzewnej</span></div>
        <div class="stat"><b>−${Math.round(maxDisc * 100)}%</b><span>maksymalny rabat w programie B2B</span></div>
      </div>
    </div></section>

    <section class="section tight"><div class="wrap">
      ${S.sectionHead('Kategorie', 'Wszystko, czym łączy się stal', 'Dziewięć kategorii, setki rozmiarów. Każdy produkt z normą, materiałem i aktualnym stanem magazynowym.', '<a href="#/sklep" class="btn line">Cały asortyment ' + I('arrow') + '</a>')}
      <div class="bento">
        ${cats.map((c, i) => `<a href="#/sklep/${c.id}" class="cat-card ${i === 0 ? 'big' : ''}">
          <div class="studio">${u.render(c.icon)}</div>
          <h3>${c.name}</h3><p>${esc(c.lead)}</p>
          <span class="more">${products.filter(p => p.cat === c.id).reduce((a, p) => a + p.variants.length, 0)} pozycji ${I('arrow')}</span></a>`).join('')}
      </div>
    </div></section>

    <section class="section tight"><div class="wrap">
      ${S.sectionHead('Najczęściej kupowane', 'Bestsellery', 'Produkty, które klienci zamawiają najczęściej – zawsze dostępne od ręki.', '<a href="#/sklep?sort=pop" class="btn line">Zobacz więcej ' + I('arrow') + '</a>')}
      <div class="pgrid four">${best.map(p => S.productCard(p, company)).join('')}</div>
    </div></section>

    <section class="section white"><div class="wrap">
      ${S.sectionHead('Dlaczego D-Forge', 'Zamawiasz raz. Dostajesz dokładnie to, czego potrzebujesz.', '')}
      <div class="grid g3" style="gap:36px 32px">
        ${[
          ['truck', 'Wysyłka tego samego dnia', 'Zamówienia opłacone do 14:00 wysyłamy jeszcze dziś. Paczkomat, kurier, paleta albo odbiór osobisty w Słupsku.'],
          ['layers', 'Normy DIN i ISO', 'Każdy produkt ma podaną normę, klasę wytrzymałości i materiał. Na życzenie wydajemy atest 3.1 wg EN 10204.'],
          ['coins', 'Ceny hurtowe od pierwszej sztuki', 'Progi ilościowe obniżają cenę automatycznie. Firmy z kontem B2B dostają stały rabat i ceny kontraktowe.'],
          ['users', 'Doradztwo techniczne', 'Nie wiesz, jaką śrubę wybrać? Zadzwoń – pomożemy dobrać średnicę, klasę i powłokę do konkretnego zastosowania.'],
          ['invoice', 'Faktura i odroczony termin', 'Faktura VAT do każdego zamówienia. Dla stałych klientów – płatność przelewem z terminem 14, 21 lub 30 dni.'],
          ['shield', 'Bezpieczne zakupy', 'Szybkie płatności BLIK i Przelewy24, 14 dni na zwrot dla klientów indywidualnych i prosta procedura reklamacji.']
        ].map(([ic, t, d]) => `<div class="feature"><div class="fi">${I(ic)}</div><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}
      </div>
    </div></section>

    <section class="section"><div class="wrap">
      ${S.sectionHead('Branże', 'Zaopatrujemy firmy z całego Pomorza', 'Znamy specyfikę pracy na budowie, na dachu i na hali produkcyjnej. Dobieramy asortyment do branży.', '<a href="#/oferta" class="btn line">Branże i usługi ' + I('arrow') + '</a>')}
      <div class="grid g3">
        ${SECTORS.slice(0, 6).map(s => `<div class="sector"><div class="fi">${I(s.ic)}</div><h3>${s.name}</h3><p>${s.text}</p><ul>${s.items.slice(0, 3).map(x => `<li>${I('check')}${x}</li>`).join('')}</ul></div>`).join('')}
      </div>
    </div></section>

    <section class="section tight"><div class="wrap">
      <div class="band dark">
        <div>
          <div class="eyebrow" style="color:#9db0ff">${I('building')}Program B2B</div>
          <h2 class="h2">Konto firmowe: Twoje ceny, Twój opiekun, Twój termin płatności</h2>
          <p class="lead">Załóż konto B2B i kupuj taniej od pierwszego zamówienia. Weryfikacja trwa 1 dzień roboczy.</p>
          <ul class="checks">
            <li>${I('check')}Rabat do ${Math.round(maxDisc * 100)}% i indywidualne ceny kontraktowe</li>
            <li>${I('check')}Płatność przelewem z terminem do 30 dni i limit kupiecki</li>
            <li>${I('check')}Szybkie zamawianie po kodach i import listy z pliku CSV</li>
            <li>${I('check')}Faktury, historia zamówień i bezpośredni kontakt z opiekunem</li>
          </ul>
          <div class="row wrap"><a href="#/b2b" class="btn lg">Załóż konto firmowe</a><a href="#/logowanie" class="btn lg light">Zaloguj się</a></div>
        </div>
        <div class="mini-panel">
          <div class="row between"><b>Przykład: ${esc(sample.name)} ${esc(sv.label)}</b><span class="tag acc">${esc(sample.matShort)}</span></div>
          <table class="t mt" style="margin-top:14px">
            <thead><tr><th>Klient</th><th class="r">Cena netto / szt.</th><th class="r">Za 1000 szt.</th></tr></thead>
            <tbody>
              <tr><td>Klient detaliczny</td><td class="r">${u.money(sv.price)}</td><td class="r">${u.money(sv.price * 1000 * (1 - DF.price.tierDisc(1000)))}</td></tr>
              ${Object.keys(g).map(k => `<tr><td><b>${g[k].name}</b> <span class="tag ok">−${Math.round(g[k].disc * 100)}%</span></td><td class="r"><b>${u.money(sv.price * (1 - g[k].disc))}</b></td><td class="r"><b>${u.money(sv.price * (1 - g[k].disc) * 1000 * (1 - DF.price.tierDisc(1000)))}</b></td></tr>`).join('')}
            </tbody>
          </table>
          <p class="small muted mt0" style="margin-top:12px">Cena za 1000 szt. uwzględnia rabat ilościowy ${Math.round(DF.price.tierDisc(1000) * 100)}%. Ceny przykładowe.</p>
        </div>
      </div>
    </div></section>

    <section class="section tight"><div class="wrap">
      <div class="band blue">
        <div class="mini-panel" style="padding:10px"><div class="studio" style="height:300px">${u.render('i-kit')}</div></div>
        <div>
          <div class="eyebrow" style="color:#fff">${I('sun')}Fotowoltaika</div>
          <h2 class="h2">Gotowe zestawy montażowe PV ze stali nierdzewnej A2</h2>
          <p class="lead">Kompletne zestawy na 4, 10, 20 i 40 paneli. Śruby młoteczkowe, dwugwintowe i klemy – z atestem, gotowe do wysyłki.</p>
          <ul class="checks"><li>${I('check')}Liczba elementów dobrana do liczby paneli</li><li>${I('check')}Atest 3.1 do każdego zestawu</li><li>${I('check')}Ceny hurtowe dla instalatorów</li></ul>
          <div class="row wrap"><a href="#/fotowoltaika" class="btn lg light">Zobacz zestawy</a></div>
        </div>
      </div>
    </div></section>

    <section class="section tight"><div class="wrap">
      ${S.sectionHead('Jak to działa', 'Zamówienie w 4 krokach', '')}
      <div class="steps-h">
        <div class="step-h"><h3>Wybierz produkt</h3><p>Filtruj po normie, rozmiarze i materiale albo wpisz kod w wyszukiwarkę.</p></div>
        <div class="step-h"><h3>Podaj ilość</h3><p>Cena za sztukę spada automatycznie przy większych ilościach.</p></div>
        <div class="step-h"><h3>Zapłać wygodnie</h3><p>BLIK, Przelewy24, przelew, pobranie lub – dla firm – przelew z terminem.</p></div>
        <div class="step-h"><h3>Odbierz w 24 h</h3><p>Paczkomat, kurier, paleta albo odbiór osobisty w Słupsku.</p></div>
      </div>
    </div></section>

    <section class="section tight"><div class="wrap grid g2" style="gap:28px;align-items:start">
      <div>
        ${S.sectionHead('Pytania', 'Najczęstsze pytania', '')}
        <div class="faq">${FAQ.slice(0, 5).map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
        <a href="#/faq" class="link">Wszystkie pytania →</a>
      </div>
      <div class="card pad-lg">
        <div class="eyebrow">${I('doc')}Wiedza techniczna</div>
        <h2 class="h3">Tabele norm, momenty dokręcania, klasy wytrzymałości</h2>
        <p class="muted">Wymiary śrub i nakrętek wg DIN i ISO, średnice otworów pod gwint, momenty dokręcania dla klasy 8.8 i porównanie stali A2 z A4 – wszystko w jednym miejscu.</p>
        <a href="#/normy" class="btn dark">Otwórz tabele norm</a>
        <hr style="border:0;border-top:1px solid var(--line);margin:28px 0">
        <div class="eyebrow">${I('file')}Zapytanie ofertowe</div>
        <h2 class="h3">Masz listę materiałów? Wycenimy ją w 24 h</h2>
        <p class="muted">Wyślij zestawienie z projektu albo arkusz – przygotujemy ofertę z cenami i terminem dostawy.</p>
        <a href="#/wycena" class="btn">Wyślij zapytanie</a>
      </div>
    </div></section>

    ${contactBlock()}
    `, '');
  };

  const SECTORS = [
    { ic: 'building', name: 'Budownictwo', text: 'Kotwy, pręty gwintowane i śruby konstrukcyjne dla generalnych wykonawców i ekip montażowych.', items: ['Kotwy opaskowe i chemiczne', 'Pręty DIN 975 od ręki', 'Dostawa paletowa na budowę', 'Rozliczenie na fakturę z terminem'] },
    { ic: 'sun', name: 'Fotowoltaika', text: 'Kompletne zestawy montażowe i elementy nierdzewne dla firm instalacyjnych.', items: ['Zestawy PV A2 z atestem', 'Śruby młoteczkowe i dwugwintowe', 'Klemy środkowe i końcowe', 'Ceny dla instalatorów'] },
    { ic: 'anchor', name: 'Przemysł stoczniowy i morski', text: 'Stal kwasoodporna A4 do pracy w środowisku morskim, w portach i na jednostkach pływających.', items: ['Pełna gama A4 (AISI 316)', 'Atesty 3.1 wg EN 10204', 'Partie produkcyjne na zamówienie', 'Stały opiekun handlowy'] },
    { ic: 'factory', name: 'Produkcja i utrzymanie ruchu', text: 'Śruby 10.9 i 12.9, nakrętki samokontrujące i osprzęt dla zakładów produkcyjnych.', items: ['Klasy 10.9 i 12.9', 'Zaopatrzenie magazynów przyzakładowych', 'Szybkie zamówienia po kodach', 'Raporty zakupów'] },
    { ic: 'hammer', name: 'Stolarka i meble', text: 'Wkręty konstrukcyjne, śruby zamkowe i imbusowe dla stolarni i producentów mebli.', items: ['Wkręty TX do drewna', 'Śruby zamkowe DIN 603', 'Imbusy A2 do mebli', 'Duże opakowania w niższej cenie'] },
    { ic: 'box', name: 'Rolnictwo i serwis maszyn', text: 'Elementy złączne do maszyn rolniczych, przyczep i konstrukcji gospodarczych.', items: ['Śruby i nakrętki 8.8 / 10.9', 'Wkręty farmerskie z EPDM', 'Łańcuchy i szekle', 'Wysyłka do gospodarstwa'] }
  ];

  function contactBlock() {
    const s = DF.db.settings.shop;
    return `<section class="section tight"><div class="wrap">
      <div class="grid g2" style="gap:24px;align-items:stretch">
        <div class="card pad-lg">
          <div class="eyebrow">${I('pin')}Magazyn i biuro</div>
          <h2 class="h2">Zapraszamy do Słupska</h2>
          <p class="lead" style="font-size:16px">Odbierz zamówienie osobiście albo przyjedź po poradę. Na miejscu dobierzemy elementy do Twojego projektu.</p>
          <div class="grid g2 mt" style="gap:14px">
            <div class="feature"><div class="fi">${I('pin')}</div><div><b>Adres</b><p>${esc(s.street)}<br>${esc(s.city)}</p></div></div>
            <div class="feature"><div class="fi">${I('clock')}</div><div><b>Godziny otwarcia</b><p>${esc(s.hours)}</p></div></div>
            <div class="feature"><div class="fi">${I('phone')}</div><div><b>Telefon</b><p><a href="tel:+48${s.phone.replace(/\s/g, '')}">${esc(s.phone)}</a></p></div></div>
            <div class="feature"><div class="fi">${I('mail')}</div><div><b>E-mail</b><p><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p></div></div>
          </div>
        </div>
        <div class="map" role="img" aria-label="Mapa dojazdu – Słupsk">${mapSvg()}<div class="pin">D-Forge · ${esc(s.street)}</div></div>
      </div>
    </div></section>`;
  }
  function mapSvg() {
    // stylizowana mapa (w wersji produkcyjnej: osadzona mapa Google / OpenStreetMap)
    let l = '';
    for (let i = 0; i < 14; i++) l += `<path d="M${i * 70 - 100} 0 L${i * 70 + 60} 600" stroke="#cfd6de" stroke-width="${i % 4 ? 2 : 7}"/>`;
    for (let i = 0; i < 10; i++) l += `<path d="M0 ${i * 70 - 40} L1000 ${i * 70 + 40}" stroke="#cfd6de" stroke-width="${i % 3 ? 2 : 9}"/>`;
    return `<svg class="grid-bg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice"><rect width="800" height="500" fill="#e4e8ed"/><path d="M0 380 Q 200 330 420 400 T 800 360 V500 H0Z" fill="#cfe0ef"/><rect x="520" y="60" width="160" height="110" rx="10" fill="#d6e5d3"/>${l}</svg>`;
  }

  /* ---------------- o firmie ---------------- */
  DF.pages.about = function () {
    S.mount(`<div class="wrap">${S.crumbs([['O firmie']])}
      <div class="cat-hero"><div><div class="eyebrow">O firmie</div><h1 class="h1">Hurtownia z Pomorza, która zna się na łączeniu</h1>
      <p class="lead">D-Forge to dostawca elementów złącznych ze Słupska. Zaopatrujemy firmy budowlane, instalatorów fotowoltaiki, zakłady produkcyjne i klientów indywidualnych – z własnego magazynu, z wysyłką w 24 godziny.</p></div>
      <div class="studio" style="height:220px">${u.render('i-bolt')}</div></div>
      <div class="grid g3">
        <div class="card pad"><h3>Nasza misja</h3><p class="muted">Dostarczać właściwy element we właściwej ilości – szybko i bez zbędnych formalności. Bo przestój na budowie czy na linii produkcyjnej kosztuje więcej niż śruba.</p></div>
        <div class="card pad"><h3>Magazyn w Słupsku</h3><p class="muted">Utrzymujemy stany setek rozmiarów śrub, nakrętek, podkładek i kotew. Większość zamówień kompletujemy i wysyłamy tego samego dnia.</p></div>
        <div class="card pad"><h3>Partner dla firm</h3><p class="muted">Każda firma z kontem B2B ma swojego opiekuna, indywidualne ceny i możliwość płatności z odroczonym terminem.</p></div>
      </div>
      <section class="section tight">${S.sectionHead('Wartości', 'Na czym opieramy współpracę', '')}
        <div class="grid g2" style="gap:28px 36px">
          ${[['check', 'Dostępność', 'Najpopularniejsze pozycje zawsze na stanie. Gdy czegoś brakuje – mówimy wprost, kiedy będzie.'], ['shield', 'Jakość potwierdzona dokumentami', 'Produkty zgodne z normami DIN/ISO/EN, atesty 3.1 i deklaracje zgodności na życzenie.'], ['users', 'Ludzie, nie infolinia', 'Dzwonisz – rozmawiasz z osobą, która zna asortyment i Twoje wcześniejsze zamówienia.'], ['coins', 'Uczciwe ceny', 'Jasny cennik, progi ilościowe widoczne przy każdym produkcie i stałe rabaty dla firm.']].map(([ic, t, d]) => `<div class="feature"><div class="fi">${I(ic)}</div><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}
        </div>
      </section>
      <div class="notice">${I('info')}<div><b>Do uzupełnienia przez klienta:</b> historia firmy, rok założenia, zdjęcia magazynu i zespołu, certyfikaty, logotypy partnerów.</div></div>
    </div>${contactBlock()}`, 'O firmie');
  };

  /* ---------------- branże i usługi ---------------- */
  DF.pages.sectors = function () {
    S.mount(`<div class="wrap">${S.crumbs([['Branże i usługi']])}
      <div class="eyebrow">Branże i usługi</div><h1 class="h1">Elementy złączne dobrane do Twojej branży</h1>
      <p class="lead mb">Od pojedynczej ekipy montażowej po zakład produkcyjny – dopasowujemy asortyment, ceny i logistykę do sposobu, w jaki pracujesz.</p>
      <div class="grid g3">${SECTORS.map(s => `<div class="sector"><div class="fi">${I(s.ic)}</div><h3>${s.name}</h3><p>${s.text}</p><ul>${s.items.map(x => `<li>${I('check')}${x}</li>`).join('')}</ul></div>`).join('')}</div>
      <section class="section tight">${S.sectionHead('Usługi', 'Więcej niż sklep', '')}
        <div class="grid g4">
          ${[['file', 'Wyceny projektowe', 'Wycenimy zestawienie materiałów z projektu w 24 h.', '#/wycena'], ['truck', 'Dostawy na budowę', 'Przesyłki paletowe i dostawy własnym transportem na Pomorzu.', '#/dostawa'], ['doc', 'Atesty i dokumentacja', 'Atest 3.1, deklaracje zgodności, karty techniczne.', '#/normy'], ['building', 'Obsługa B2B', 'Opiekun, limity kupieckie, ceny kontraktowe, faktury zbiorcze.', '#/b2b']].map(([ic, t, d, h]) => `<a class="card pad" href="${h}"><div class="feature" style="flex-direction:column"><div class="fi">${I(ic)}</div><div><h3>${t}</h3><p>${d}</p></div></div></a>`).join('')}
        </div>
      </section></div>`, 'Branże i usługi');
  };

  /* ---------------- fotowoltaika ---------------- */
  DF.pages.pv = function () {
    const company = DF.auth.company();
    const list = DF.db.list('products').filter(p => p.cat === 'fotowoltaika' && p.active);
    const kit = DF.db.product('zestaw-montazowy-pv-a2');
    S.mount(`<div class="wrap">${S.crumbs([['Fotowoltaika']])}
      <div class="band blue" style="margin-bottom:28px">
        <div><div class="eyebrow" style="color:#fff">${I('sun')}Dla instalatorów PV</div><h1 class="h1">Montaż paneli bez szukania drobnicy</h1>
          <p class="lead">Zestawy ze stali nierdzewnej A2 z atestem 3.1 – wszystkie śruby, nakrętki, podkładki i klemy w jednym kartonie, dobrane do liczby paneli.</p>
          <div class="row wrap"><a href="#/produkt/${kit.slug}" class="btn lg light">Wybierz zestaw</a><a href="#/b2b" class="btn lg dark">Ceny dla instalatorów</a></div></div>
        <div class="mini-panel" style="padding:10px"><div class="studio" style="height:280px">${u.render('i-kit')}</div></div>
      </div>
      <h2 class="h2">Co jest w zestawie na 10 paneli?</h2>
      <div class="card"><div class="table-wrap"><table class="t">
        <thead><tr><th>Element</th><th>Norma / typ</th><th>Materiał</th><th class="r">Ilość</th></tr></thead>
        <tbody>
          <tr><td>Śruba dwugwintowa M10×200 z adapterem</td><td>do dachówki / blachodachówki</td><td>A2</td><td class="r">12 szt.</td></tr>
          <tr><td>Śruba młoteczkowa M8×25</td><td>do szyn 28/15</td><td>A2</td><td class="r">12 szt.</td></tr>
          <tr><td>Klema środkowa 30–40 mm</td><td>z wkrętem M8</td><td>aluminium + A2</td><td class="r">18 szt.</td></tr>
          <tr><td>Klema końcowa</td><td>z wkrętem M8</td><td>aluminium + A2</td><td class="r">4 szt.</td></tr>
          <tr><td>Nakrętka kołnierzowa M8 / M10</td><td>DIN 6923</td><td>A2</td><td class="r">24 szt.</td></tr>
          <tr><td>Podkładka EPDM</td><td>uszczelniająca</td><td>EPDM</td><td class="r">12 szt.</td></tr>
        </tbody></table></div></div>
      <p class="small muted" style="margin-top:10px">Skład zestawu przykładowy – do potwierdzenia z ofertą producenta systemu.</p>
      <section class="section tight">${S.sectionHead('Produkty', 'Elementy do fotowoltaiki', '')}
      <div class="pgrid four">${list.map(p => S.productCard(p, company)).join('')}</div></section>
    </div>`, 'Fotowoltaika');
  };

  /* ---------------- tabele norm ---------------- */
  DF.pages.norms = function () {
    const rows = [
      ['M5', '0,8', 8, 8, '3,5', '4,2', '5,5', '—'], ['M6', '1,0', 10, 10, '4,0', '5,0', '6,6', '10'], ['M8', '1,25', 13, 13, '5,3', '6,8', '9,0', '25'],
      ['M10', '1,5', 16, 17, '6,4', '8,5', '11,0', '49'], ['M12', '1,75', 18, 19, '7,5', '10,2', '13,5', '86'], ['M16', '2,0', 24, 24, '10,0', '14,0', '17,5', '210'],
      ['M20', '2,5', 30, 30, '12,5', '17,5', '22,0', '410'], ['M24', '3,0', 36, 36, '15,0', '21,0', '26,0', '710']
    ];
    S.mount(`<div class="wrap">${S.crumbs([['Tabele norm']])}
      <div class="eyebrow">Wiedza techniczna</div><h1 class="h1">Tabele norm i dane techniczne</h1>
      <p class="lead mb">Najważniejsze wymiary i parametry elementów złącznych w jednym miejscu. Wartości orientacyjne – w projektach konstrukcyjnych zawsze sprawdzaj aktualną normę.</p>
      <div class="tabs mb" role="tablist">${['Śruby sześciokątne', 'Klasy wytrzymałości', 'Stal nierdzewna'].map((t, i) => `<button class="${i ? '' : 'on'}" data-tab="${i}">${t}</button>`).join('')}</div>
      <div data-pane="0" class="card"><div class="card-h"><h3>Śruby sześciokątne DIN 933 / ISO 4017 – wymiary i momenty</h3></div><div class="card-b table-wrap">
        <table class="t norm-table"><thead><tr><th>Gwint</th><th>Skok [mm]</th><th>Klucz ISO [mm]</th><th>Klucz DIN [mm]</th><th>Wys. łba k [mm]</th><th>Otwór pod gwint [mm]</th><th>Otwór przelotowy [mm]</th><th>Moment 8.8 [Nm]</th></tr></thead>
        <tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<td><b>${c}</b></td>`).join('')}</tr>`).join('')}</tbody></table>
        <p class="small muted" style="margin-top:12px">Moment dokręcania dla współczynnika tarcia μ ≈ 0,14 (ocynk, bez smarowania). Otwór przelotowy – szereg średni wg ISO 273.</p></div></div>
      <div data-pane="1" class="card" hidden><div class="card-h"><h3>Klasy wytrzymałości śrub stalowych (ISO 898-1)</h3></div><div class="card-b table-wrap">
        <table class="t norm-table"><thead><tr><th>Klasa</th><th>Rm min [MPa]</th><th>Re / Rp0,2 min [MPa]</th><th>Typowe zastosowanie</th></tr></thead><tbody>
        ${[['4.8', 420, 340, 'Pręty gwintowane, połączenia mało obciążone'], ['5.8', 520, 420, 'Pręty do kotew chemicznych'], ['8.8', 800, 640, 'Konstrukcje stalowe, maszyny – standard'], ['10.9', 1040, 940, 'Połączenia wysoko obciążone, motoryzacja'], ['12.9', 1220, 1100, 'Budowa maszyn, formy, oprzyrządowanie']].map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td style="text-align:left!important">${r[3]}</td></tr>`).join('')}
        </tbody></table><p class="small muted" style="margin-top:12px">Pierwsza cyfra × 100 = wytrzymałość na rozciąganie; iloczyn obu cyfr × 10 = granica plastyczności.</p></div></div>
      <div data-pane="2" class="card" hidden><div class="card-h"><h3>Stal nierdzewna: A2 czy A4?</h3></div><div class="card-b table-wrap">
        <table class="t"><thead><tr><th>Cecha</th><th>A2 (AISI 304)</th><th>A4 (AISI 316)</th></tr></thead><tbody>
        <tr><td>Skład</td><td>Cr 18%, Ni 8%</td><td>Cr 17%, Ni 10%, Mo 2–3%</td></tr>
        <tr><td>Odporność na chlorki (sól, woda morska)</td><td>Ograniczona</td><td><b>Wysoka</b></td></tr>
        <tr><td>Zastosowanie</td><td>Zewnątrz, fotowoltaika, przemysł spożywczy</td><td>Wybrzeże, porty, baseny, oczyszczalnie, chemia</td></tr>
        <tr><td>Klasa wytrzymałości (typowo)</td><td>A2-70</td><td>A4-70 / A4-80</td></tr>
        <tr><td>Cena względna</td><td>×2,7 wobec ocynku</td><td>×3,8 wobec ocynku</td></tr></tbody></table></div></div>
    </div>`, 'Tabele norm');
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
      document.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab; });
    });
  };

  /* ---------------- FAQ ---------------- */
  DF.pages.faq = function () {
    S.mount(`<div class="wrap" style="max-width:900px">${S.crumbs([['Najczęstsze pytania']])}
      <h1 class="h1">Najczęstsze pytania</h1><p class="lead mb">Nie ma tu odpowiedzi? Zadzwoń: <b>${esc(DF.db.settings.shop.phone)}</b> albo <a class="link" href="#/kontakt">napisz do nas</a>.</p>
      <div class="faq">${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>`, 'FAQ');
  };

  /* ---------------- kontakt ---------------- */
  DF.pages.contact = function () {
    const user = DF.auth.user();
    S.mount(`<div class="wrap">${S.crumbs([['Kontakt']])}
      <div class="grid g2" style="gap:28px;align-items:start">
        <div><div class="eyebrow">Kontakt</div><h1 class="h1">Porozmawiajmy o Twoim zamówieniu</h1>
          <p class="lead">Odpowiadamy w godzinach pracy zwykle w ciągu godziny. Firmy z kontem B2B mogą pisać bezpośrednio do opiekuna z poziomu panelu.</p>
          <div class="grid g2 mt">
            <div class="card pad"><div class="feature" style="flex-direction:column"><div class="fi">${I('phone')}</div><div><h3>Telefon</h3><p><a href="tel:+48${DF.db.settings.shop.phone.replace(/\s/g, '')}">${esc(DF.db.settings.shop.phone)}</a><br>${esc(DF.db.settings.shop.hours)}</p></div></div></div>
            <div class="card pad"><div class="feature" style="flex-direction:column"><div class="fi">${I('mail')}</div><div><h3>E-mail</h3><p><a href="mailto:${esc(DF.db.settings.shop.email)}">${esc(DF.db.settings.shop.email)}</a><br>Dział B2B: ${esc(DF.db.settings.shop.b2bEmail)}</p></div></div></div>
          </div>
        </div>
        <form class="card pad-lg" data-contact novalidate>
          <h2 class="h3">Napisz wiadomość</h2>
          <div class="form-grid mt">
            ${S.field('Imię i nazwisko', 'name', { required: true, value: user ? user.name : '', auto: 'name' })}
            ${S.field('E-mail', 'email', { required: true, type: 'email', value: user ? user.email : '', err: 'Podaj poprawny adres e-mail.', auto: 'email' })}
            ${S.field('Telefon', 'phone', { type: 'tel', value: user ? user.phone : '', auto: 'tel' })}
            ${S.field('Temat', 'topic', { select: ['Pytanie o produkt', 'Status zamówienia', 'Współpraca B2B', 'Zwrot lub reklamacja', 'Inne'] })}
            ${S.field('Wiadomość', 'message', { required: true, area: true, full: true, min: 10, err: 'Napisz kilka słów (min. 10 znaków).' })}
          </div>
          <label class="check mt"><input type="checkbox" name="rodo" required> Wyrażam zgodę na przetwarzanie danych w celu odpowiedzi na wiadomość (<a class="link" href="#/prywatnosc">polityka prywatności</a>).</label>
          <button class="btn lg mt">${I('send')}Wyślij wiadomość</button>
        </form>
      </div></div>${contactBlock()}`, 'Kontakt');
    const f = document.querySelector('[data-contact]');
    f.onsubmit = async e => {
      e.preventDefault();
      if (!S.validate(f)) return;
      const d = u.formData(f);
      const btn = f.querySelector('button.btn'); btn.disabled = true;
      try { await DF.db.create('threads', { id: u.uid('t'), type: 'kontakt', subject: d.topic, from: { name: d.name, email: d.email, phone: d.phone }, messages: [{ by: 'client', name: d.name, text: d.message }] }); }
      catch (err) { btn.disabled = false; u.toast(err.message, 'err'); return; }
      f.innerHTML = `<div class="thanks" style="margin:20px auto"><div class="big-ic">${I('check')}</div><h2 class="h3">Dziękujemy, wiadomość wysłana</h2><p class="muted">Odpowiemy na adres ${esc(d.email)} – zwykle w ciągu godziny w dni robocze.</p></div>`;
    };
  };

  /* ---------------- zapytanie ofertowe ---------------- */
  DF.pages.quote = function (params, q) {
    const user = DF.auth.user(), company = DF.auth.company();
    const pre = q && q.produkt ? 'Proszę o wycenę: ' + q.produkt + (q.ilosc ? ' – ' + q.ilosc + ' szt.' : '') : '';
    S.mount(`<div class="wrap">${S.crumbs([['Zapytanie ofertowe']])}
      <div class="grid g2" style="gap:28px;align-items:start;grid-template-columns:1fr 1.2fr">
        <div><div class="eyebrow">Wycena w 24 h</div><h1 class="h1">Wyślij listę – resztą zajmiemy się my</h1>
          <p class="lead">Przy większych ilościach, nietypowych rozmiarach lub dostawach na budowę przygotujemy indywidualną ofertę.</p>
          <div class="stack mt">${[['upload', 'Załącz zestawienie', 'Arkusz Excel, PDF z projektu albo zdjęcie listy.'], ['clock', 'Odpowiedź w 24 h', 'W dni robocze zwykle tego samego dnia.'], ['coins', 'Ceny hurtowe', 'Uwzględniamy ilość, termin i miejsce dostawy.']].map(([ic, t, d]) => `<div class="feature"><div class="fi">${I(ic)}</div><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}</div>
        </div>
        <form class="card pad-lg" data-quote novalidate>
          <div class="form-grid">
            ${S.field('Imię i nazwisko', 'name', { required: true, value: user ? user.name : '' })}
            ${S.field('Firma', 'company', { value: company ? company.name : '' })}
            ${S.field('E-mail', 'email', { required: true, type: 'email', value: user ? user.email : '', err: 'Podaj poprawny adres e-mail.' })}
            ${S.field('Telefon', 'phone', { required: true, type: 'tel', value: user ? user.phone : '' })}
            ${S.field('Miejsce dostawy', 'place', { ph: 'np. Słupsk, budowa ul. …' })}
            ${S.field('Termin', 'when', { select: ['Jak najszybciej', 'Do tygodnia', 'Do 2 tygodni', 'Do miesiąca', 'Elastycznie'] })}
            ${S.field('Czego potrzebujesz?', 'message', { required: true, area: true, full: true, value: pre, ph: 'np. Śruba DIN 933 M12×60 8.8 ocynk – 2000 szt.', min: 10, err: 'Opisz zapotrzebowanie (min. 10 znaków).' })}
            <label class="field full">Załącznik (opcjonalnie)<input type="file" name="file" accept=".xlsx,.xls,.csv,.pdf,.jpg,.jpeg,.png,.doc,.docx,.dwg,.dxf,.zip"><span class="hint">Excel, CSV, PDF, rysunek lub zdjęcie – do 5 MB</span></label>
          </div>
          <label class="check mt"><input type="checkbox" name="rodo" required> Wyrażam zgodę na przetwarzanie danych w celu przygotowania oferty.</label>
          <button class="btn lg mt">${I('send')}Wyślij zapytanie</button>
        </form>
      </div></div>`, 'Zapytanie ofertowe');
    const f = document.querySelector('[data-quote]');
    f.onsubmit = async e => {
      e.preventDefault();
      if (!S.validate(f)) return;
      const d = u.formData(f);
      const file = f.file.files[0];
      const btn = f.querySelector('button.btn'); btn.disabled = true;
      try {
        const att = file ? await DF.db.upload(file) : null;
        await DF.db.create('threads', { id: u.uid('t'), type: 'wycena', subject: 'Wycena: ' + d.message.slice(0, 60), from: { name: d.name, email: d.email, phone: d.phone, company: d.company }, attachment: att, meta: { place: d.place, when: d.when }, messages: [{ by: 'client', name: d.name, text: d.message }] });
      } catch (err) { btn.disabled = false; u.toast(err.message, 'err'); return; }
      f.innerHTML = `<div class="thanks" style="margin:20px auto"><div class="big-ic">${I('check')}</div><h2 class="h3">Zapytanie przyjęte</h2><p class="muted">Ofertę wyślemy na ${esc(d.email)} w ciągu 24 godzin roboczych.</p><a href="#/sklep" class="btn line">Wróć do sklepu</a></div>`;
    };
  };

  /* ---------------- dokumenty ---------------- */
  // treści liczone przy wyświetleniu – ustawienia sklepu przychodzą z serwera
  const DOCS = () => ({
    regulamin: ['Regulamin sklepu', ['Postanowienia ogólne', 'Sklep internetowy D-Forge prowadzi sprzedaż elementów złącznych na rzecz konsumentów i przedsiębiorców.'], ['Składanie zamówień', 'Zamówienia przyjmujemy 24 godziny na dobę przez stronę internetową. Umowa zostaje zawarta z chwilą potwierdzenia zamówienia e-mailem.'], ['Ceny i płatności', 'Ceny dla konsumentów podajemy w złotych brutto. Ceny dla firm z kontem B2B podajemy netto.'], ['Dostawa', 'Szczegóły w zakładce „Dostawa i płatności”.'], ['Odstąpienie od umowy', 'Konsument może odstąpić od umowy w ciągu 14 dni bez podania przyczyny.']],
    prywatnosc: ['Polityka prywatności', ['Administrator danych', 'Administratorem danych osobowych jest D-Forge, ul. Władysława Kijowskiego 2, 76-200 Słupsk.'], ['Cele przetwarzania', 'Realizacja zamówień, obsługa konta, odpowiedzi na zapytania, a za zgodą – newsletter i analityka.'], ['Pliki cookies', 'Używamy plików cookies niezbędnych do działania sklepu, a za zgodą – analitycznych i marketingowych.'], ['Twoje prawa', 'Masz prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania i przenoszenia.']],
    dostawa: ['Dostawa i płatności', ['Wysyłka tego samego dnia', 'Zamówienia opłacone do 14:00 w dni robocze wysyłamy tego samego dnia.'], ['Metody dostawy', DF.db.settings.shipping.map(s => s.name + ' – ' + (s.price ? u.money(s.price) : 'bezpłatnie') + ' (' + s.eta + ')').join('; ') + '.'], ['Darmowa dostawa', 'Od ' + u.money(DF.db.settings.freeShipping) + ' brutto dla klientów indywidualnych i od ' + u.money(DF.db.settings.freeShippingB2B) + ' netto dla firm B2B (nie dotyczy palet).'], ['Płatności', 'BLIK i szybkie przelewy (Przelewy24), przelew tradycyjny, płatność za pobraniem (+5 zł), dla firm B2B – przelew z odroczonym terminem.']],
    zwroty: ['Zwroty i reklamacje', ['Zwrot w 14 dni', 'Klient indywidualny może zwrócić nieużywany towar w oryginalnym opakowaniu w ciągu 14 dni od odbioru.'], ['Jak zgłosić zwrot', 'Napisz na ' + DF.db.settings.shop.email + ' z numerem zamówienia. Prześlemy adres i instrukcję.'], ['Reklamacje', 'Reklamacje rozpatrujemy w ciągu 14 dni. Firmy z kontem B2B zgłaszają reklamacje przez panel – trafiają bezpośrednio do opiekuna.']]
  });
  DF.pages.doc = function (key) {
    const d = DOCS()[key];
    S.mount(`<div class="wrap">${S.crumbs([[d[0]]])}<div class="card pad-lg prose"><h1 class="h2">${d[0]}</h1>
      ${d.slice(1).map(([h, p]) => `<h2>${h}</h2><p>${esc(p)}</p>`).join('')}
      <div class="notice warn mt">${I('alert')}<div>Treść poglądowa. Pełny dokument musi przygotować lub zweryfikować prawnik.</div></div></div></div>`, d[0]);
  };

  DF.pages.notFound = function () {
    S.mount(`<div class="wrap"><div class="thanks"><div class="big-ic" style="background:var(--chip);color:var(--mid)">${I('search')}</div><h1 class="h2">Nie znaleźliśmy tej strony</h1><p class="muted">Adres mógł się zmienić. Spróbuj wyszukiwarki albo wróć do sklepu.</p><div class="row" style="justify-content:center"><a class="btn" href="#/sklep">Przejdź do sklepu</a><a class="btn line" href="#/">Strona główna</a></div></div></div>`, 'Nie znaleziono');
  };
})();
