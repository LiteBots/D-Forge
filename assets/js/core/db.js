/* D-Forge · warstwa danych.
   WERSJA DEMO: cała „baza” żyje w localStorage przeglądarki, dzięki czemu sklep, panel B2B
   i panel administratora działają bez serwera i widzą te same dane (zamówienie złożone w sklepie
   od razu pojawia się w panelu admina). W wersji produkcyjnej ten plik zastępuje się klientem API
   (te same metody: list / find / insert / update / remove). */
DF.db = (function () {
  const KEY = 'dforge_db_v5';
  let S = null;

  const SETTINGS = {
    shop: {
      name: 'D-Forge', legal: 'D-Forge (dane rejestrowe do uzupełnienia)', street: 'ul. Władysława Kijowskiego 2', city: '76-200 Słupsk',
      phone: '797 269 078', email: 'biuro@d-forge.com.pl', b2bEmail: 'b2b@d-forge.com.pl', hours: 'pon.–pt. 7:00–16:00', nip: '— do uzupełnienia —',
      bank: '00 0000 0000 0000 0000 0000 0000 (do uzupełnienia)'
    },
    vat: 0.23,
    freeShipping: 300,        // brutto – klienci detaliczni
    freeShippingB2B: 1000,    // netto – klienci B2B
    cutoff: '14:00',
    shipping: [
      { id: 'inpost', name: 'Paczkomat InPost', price: 16.99, maxKg: 25, eta: '1–2 dni robocze', active: true },
      { id: 'kurier', name: 'Kurier DPD', price: 19.99, maxKg: 31.5, eta: '1 dzień roboczy', active: true },
      { id: 'paleta', name: 'Przesyłka paletowa', price: 149, maxKg: 1000, eta: '2–3 dni robocze', active: true },
      { id: 'odbior', name: 'Odbiór osobisty – Słupsk', price: 0, maxKg: 99999, eta: 'tego samego dnia', active: true }
    ],
    payments: [
      { id: 'p24', name: 'Szybki przelew / BLIK (Przelewy24)', fee: 0, active: true },
      { id: 'przelew', name: 'Przelew tradycyjny', fee: 0, active: true },
      { id: 'pobranie', name: 'Za pobraniem', fee: 5, active: true },
      { id: 'termin', name: 'Przelew z odroczonym terminem (B2B)', fee: 0, b2bOnly: true, active: true }
    ],
    groups: {
      A: { name: 'Partner', disc: 0.10 },
      B: { name: 'Partner Plus', disc: 0.18 },
      C: { name: 'Partner Kluczowy', disc: 0.26 }
    },
    tiers: [{ min: 1, d: 0 }, { min: 100, d: 0.04 }, { min: 500, d: 0.08 }, { min: 2000, d: 0.12 }]
  };

  const STATUSES = {
    nowe: { name: 'Nowe', cls: 'acc' },
    oplacone: { name: 'Opłacone', cls: 'acc' },
    w_realizacji: { name: 'W realizacji', cls: 'w' },
    wyslane: { name: 'Wysłane', cls: 'w' },
    dostarczone: { name: 'Dostarczone', cls: 'ok' },
    anulowane: { name: 'Anulowane', cls: 'r' },
    zwrot: { name: 'Zwrot', cls: 'r' }
  };

  /* ---------------- dane startowe ---------------- */
  function seed() {
    const u = DF.u, rnd = u.rng(7714);
    const pick = a => a[Math.floor(rnd() * a.length)];
    const now = Date.now();
    const day = 864e5;
    const products = DF.catalog.build();
    const allVars = [];
    products.forEach(p => p.variants.forEach(v => allVars.push({ p, v })));

    const staff = [
      { id: 'u_admin', role: 'admin', name: 'Administrator sklepu', email: 'admin@d-forge.com.pl', password: 'admin123', createdAt: now - 400 * day },
      { id: 'u_kw', role: 'sales', name: 'Katarzyna Wiśniewska', email: 'k.wisniewska@d-forge.com.pl', password: 'demo123', phone: '797 269 078', createdAt: now - 380 * day },
      { id: 'u_tz', role: 'sales', name: 'Tomasz Zieliński', email: 't.zielinski@d-forge.com.pl', password: 'demo123', phone: '797 269 078', createdAt: now - 300 * day },
      { id: 'u_mag', role: 'warehouse', name: 'Magazyn Słupsk', email: 'magazyn@d-forge.com.pl', password: 'demo123', createdAt: now - 300 * day }
    ];

    const companies = [
      { id: 'c1', name: 'Bud-Mont Pomorze Sp. z o.o.', nip: '8391234567', city: 'Słupsk', street: 'ul. Przemysłowa 12', zip: '76-200', group: 'B', limit: 30000, terms: 30, manager: 'u_kw', industry: 'Budownictwo' },
      { id: 'c2', name: 'SolarPro Instalacje s.c.', nip: '6692345678', city: 'Koszalin', street: 'ul. Słoneczna 4', zip: '75-001', group: 'C', limit: 50000, terms: 30, manager: 'u_kw', industry: 'Fotowoltaika' },
      { id: 'c3', name: 'Stal-Konstrukcje Ustka Sp. z o.o.', nip: '8393456789', city: 'Ustka', street: 'ul. Portowa 8', zip: '76-270', group: 'A', limit: 15000, terms: 14, manager: 'u_tz', industry: 'Konstrukcje stalowe' },
      { id: 'c4', name: 'Agro-Serwis Kowalczyk', nip: '8414567890', city: 'Lębork', street: 'ul. Polna 21', zip: '84-300', group: 'A', limit: 8000, terms: 14, manager: 'u_tz', industry: 'Rolnictwo' },
      { id: 'c5', name: 'Elektro-Dach Gdańsk Sp. j.', nip: '5835678901', city: 'Gdańsk', street: 'ul. Elektryków 3', zip: '80-001', group: 'B', limit: 20000, terms: 21, manager: 'u_kw', industry: 'Fotowoltaika' },
      { id: 'c6', name: 'MarineTech Gdynia Sp. z o.o.', nip: '5866789012', city: 'Gdynia', street: 'ul. Stoczniowa 15', zip: '81-001', group: 'C', limit: 60000, terms: 30, manager: 'u_tz', industry: 'Przemysł stoczniowy' },
      { id: 'c7', name: 'Meble-Pol Bytów', nip: '8427890123', city: 'Bytów', street: 'ul. Leśna 2', zip: '77-100', group: 'A', limit: 10000, terms: 14, manager: 'u_tz', industry: 'Produkcja mebli' }
    ].map((c, i) => Object.assign(c, {
      status: 'active', createdAt: now - (360 - i * 30) * day, special: {}, notes: '',
      addresses: [{ id: 'a1', label: 'Siedziba', street: c.street, zip: c.zip, city: c.city }]
    }));
    // ceny kontraktowe dla kilku pozycji
    const pv = products.find(p => p.slug === 'zestaw-montazowy-pv-a2');
    companies[1].special[pv.variants[2].sku] = Math.round(pv.variants[2].price * 0.68 * 100) / 100;
    companies[1].special[pv.variants[3].sku] = Math.round(pv.variants[3].price * 0.65 * 100) / 100;

    const applications = [
      { id: 'c8', name: 'Termo-Instal Człuchów', nip: '8438901234', city: 'Człuchów', street: 'ul. Kolejowa 9', zip: '77-300', industry: 'Instalacje sanitarne', status: 'pending', createdAt: now - 2 * day, contact: 'Adam Malinowski', email: 'zakupy@termo-instal.przyklad.pl', phone: '600 100 200', volume: '2–5 tys. zł / mies.', note: 'Szukamy stałego dostawcy prętów gwintowanych i kotew.' },
      { id: 'c9', name: 'Ogrody Kaszuby', nip: '5889012345', city: 'Kartuzy', street: 'ul. Zielona 1', zip: '83-300', industry: 'Usługi ogrodnicze', status: 'pending', createdAt: now - 5 * day, contact: 'Ewa Dąbrowska', email: 'biuro@ogrody-kaszuby.przyklad.pl', phone: '600 300 400', volume: 'do 2 tys. zł / mies.', note: '' }
    ].map(c => Object.assign(c, { group: 'A', limit: 0, terms: 14, manager: null, special: {}, notes: '', addresses: [{ id: 'a1', label: 'Siedziba', street: c.street, zip: c.zip, city: c.city }] }));

    const b2bUsers = [
      { id: 'u_b1', company: 'c1', name: 'Piotr Lewandowski', email: 'zakupy@budmont.przyklad.pl' },
      { id: 'u_b1b', company: 'c1', name: 'Anna Kamińska', email: 'a.kaminska@budmont.przyklad.pl' },
      { id: 'u_b2', company: 'c2', name: 'Michał Wójcik', email: 'biuro@solarpro.przyklad.pl' },
      { id: 'u_b3', company: 'c3', name: 'Krzysztof Mazur', email: 'zaopatrzenie@stal-ustka.przyklad.pl' },
      { id: 'u_b4', company: 'c4', name: 'Jan Kowalczyk', email: 'jan@agro-serwis.przyklad.pl' },
      { id: 'u_b5', company: 'c5', name: 'Marta Szymańska', email: 'zakupy@elektro-dach.przyklad.pl' },
      { id: 'u_b6', company: 'c6', name: 'Rafał Woźniak', email: 'procurement@marinetech.przyklad.pl' },
      { id: 'u_b7', company: 'c7', name: 'Beata Kozłowska', email: 'zakupy@meble-pol.przyklad.pl' }
    ].map((x, i) => Object.assign(x, { role: 'b2b', password: 'demo123', phone: '600 000 00' + i, companyRole: i === 1 ? 'buyer' : 'owner', createdAt: now - (350 - i * 30) * day }));

    const first = ['Jan', 'Anna', 'Piotr', 'Katarzyna', 'Marek', 'Agnieszka', 'Tomasz', 'Magdalena', 'Paweł', 'Joanna', 'Łukasz', 'Monika', 'Grzegorz', 'Ewa', 'Adam', 'Karolina', 'Michał', 'Natalia', 'Robert', 'Aleksandra'];
    const last = ['Nowak', 'Kowalski', 'Wiśniewski', 'Wójcik', 'Kowalczyk', 'Kamiński', 'Lewandowski', 'Zieliński', 'Szymański', 'Woźniak', 'Dąbrowski', 'Kozłowski', 'Jankowski', 'Mazur', 'Krawczyk', 'Piotrowski', 'Grabowski', 'Pawłowski', 'Michalski', 'Król'];
    const regions = [['pomorskie', 34], ['zachodniopomorskie', 14], ['kujawsko-pomorskie', 8], ['wielkopolskie', 9], ['mazowieckie', 10], ['warmińsko-mazurskie', 6], ['dolnośląskie', 5], ['śląskie', 6], ['łódzkie', 3], ['małopolskie', 5]];
    const wpick = arr => { const tot = arr.reduce((a, x) => a + x[1], 0); let r = rnd() * tot; for (const x of arr) { r -= x[1]; if (r <= 0) return x[0]; } return arr[0][0]; };
    const cities = { pomorskie: ['Słupsk', 'Gdańsk', 'Gdynia', 'Lębork', 'Ustka', 'Bytów'], zachodniopomorskie: ['Koszalin', 'Szczecin', 'Kołobrzeg'], 'kujawsko-pomorskie': ['Bydgoszcz', 'Toruń'], wielkopolskie: ['Poznań', 'Piła'], mazowieckie: ['Warszawa', 'Radom'], 'warmińsko-mazurskie': ['Olsztyn', 'Elbląg'], dolnośląskie: ['Wrocław'], śląskie: ['Katowice', 'Gliwice'], łódzkie: ['Łódź'], małopolskie: ['Kraków'] };

    const retail = [];
    for (let i = 0; i < 64; i++) {
      const fn = pick(first), ln = pick(last);
      const lnF = /a$/.test(fn) && /ski$|cki$/.test(ln) ? ln.replace(/i$/, 'a') : ln;
      const region = wpick(regions);
      retail.push({
        id: 'u_r' + i, role: 'customer', name: fn + ' ' + lnF, password: 'demo123',
        email: u.slug(fn) + '.' + u.slug(lnF) + (i > 18 ? i : '') + '@przyklad.pl', phone: '5' + String(10000000 + Math.floor(rnd() * 89999999)),
        region, city: pick(cities[region]), createdAt: now - Math.floor(rnd() * 360) * day, newsletter: rnd() < 0.4
      });
    }
    retail[0].email = 'jan.kowalski@przyklad.pl'; retail[0].name = 'Jan Kowalski'; retail[0].region = 'pomorskie'; retail[0].city = 'Słupsk';

    /* --- zamówienia z ostatnich 150 dni --- */
    const sources = [['google_ads', 30], ['organic', 34], ['direct', 18], ['facebook', 8], ['email', 6], ['referral', 4]];
    const shipW = [['inpost', 46], ['kurier', 34], ['odbior', 14], ['paleta', 6]];
    const orders = [];
    const settings = SETTINGS;
    const tierD = q => settings.tiers.reduce((d, t) => q >= t.min ? t.d : d, 0);
    let seq = 1;
    const popular = allVars.filter(x => x.p.tags.includes('bestseller'));
    const pvVars = allVars.filter(x => x.p.cat === 'fotowoltaika');
    for (let dd = 150; dd >= 0; dd--) {
      const ts0 = now - dd * day;
      const dow = new Date(ts0).getDay();
      const growth = 1 + (150 - dd) / 150 * 0.7; // sklep rośnie – efekt kampanii
      const base = (dow === 0 ? 1.2 : dow === 6 ? 2.4 : 5.2) * growth;
      const n = Math.max(0, Math.round(base + (rnd() - 0.5) * 3));
      for (let k = 0; k < n; k++) {
        const isB2B = rnd() < 0.22;
        const hour = dow === 0 || dow === 6 ? 9 + Math.floor(rnd() * 11) : 6 + Math.floor(Math.pow(rnd(), 0.9) * 15);
        const at = new Date(ts0); at.setHours(hour, Math.floor(rnd() * 60), 0, 0);
        if (at.getTime() > now) continue;
        const nLines = 1 + Math.floor(rnd() * (isB2B ? 6 : 3.5));
        const items = [];
        const comp = isB2B ? pick(companies) : null;
        for (let j = 0; j < nLines; j++) {
          let x = rnd() < 0.55 ? pick(popular) : pick(allVars);
          if (comp && comp.industry === 'Fotowoltaika' && rnd() < 0.5) x = pick(pvVars);
          if (items.some(it => it.sku === x.v.sku)) continue;
          const bigUnit = x.v.price > 20;
          let qty = bigUnit ? 1 + Math.floor(rnd() * (isB2B ? 4 : 2)) : Math.round((isB2B ? 50 + rnd() * 650 : 10 + rnd() * 190) / 10) * 10;
          const g = comp ? settings.groups[comp.group].disc : 0;
          const unitNet = Math.round((comp && comp.special[x.v.sku] ? comp.special[x.v.sku] : x.v.price * (1 - g) * (1 - tierD(qty))) * 10000) / 10000;
          items.push({ sku: x.v.sku, pid: x.p.id, name: x.p.name + ' ' + x.v.label, norm: x.p.norm, mat: x.p.matShort, qty, unitNet, cat: x.p.cat });
        }
        if (!items.length) continue;
        const net = items.reduce((a, it) => a + it.unitNet * it.qty, 0);
        const ship = wpick(shipW);
        const shipM = settings.shipping.find(s => s.id === ship);
        const gross0 = net * 1.23;
        const shipCost = (isB2B ? net >= settings.freeShippingB2B : gross0 >= settings.freeShipping) && ship !== 'paleta' ? 0 : shipM.price;
        const ageDays = dd;
        let status;
        const r = rnd();
        if (ageDays === 0) status = r < 0.6 ? 'nowe' : 'oplacone';
        else if (ageDays <= 1) status = r < 0.2 ? 'nowe' : r < 0.5 ? 'oplacone' : 'w_realizacji';
        else if (ageDays <= 3) status = r < 0.4 ? 'w_realizacji' : 'wyslane';
        else if (ageDays <= 6) status = r < 0.3 ? 'wyslane' : 'dostarczone';
        else status = r < 0.035 ? 'anulowane' : r < 0.05 ? 'zwrot' : 'dostarczone';
        const cust = isB2B ? b2bUsers.find(b => b.company === comp.id) : pick(retail);
        const region = isB2B ? 'pomorskie' : cust.region;
        const pay = isB2B ? (rnd() < 0.8 ? 'termin' : 'przelew') : (rnd() < 0.72 ? 'p24' : rnd() < 0.6 ? 'przelew' : 'pobranie');
        const no = 'DF/' + new Date(at).getFullYear() + '/' + String(seq).padStart(5, '0');
        const o = {
          id: 'o' + seq, no, createdAt: at.getTime(), channel: isB2B ? 'b2b' : 'b2c', status,
          userId: cust.id, companyId: comp ? comp.id : null,
          customer: { name: comp ? comp.name : cust.name, person: cust.name, email: cust.email, phone: cust.phone, nip: comp ? comp.nip : '', city: comp ? comp.city : cust.city, region },
          items, shipping: { id: ship, name: shipM.name, cost: shipCost }, payment: pay,
          totals: { net: round2(net), vat: round2(net * 0.23), gross: round2(net * 1.23 + shipCost) },
          source: isB2B ? (rnd() < 0.7 ? 'direct' : 'email') : wpick(sources),
          notes: '', history: [{ at: at.getTime(), status: 'nowe', by: 'system' }]
        };
        if (status !== 'nowe') o.history.push({ at: at.getTime() + 3600e3, status, by: 'system' });
        if (pay === 'termin') o.due = at.getTime() + comp.terms * day;
        o.paid = status === 'anulowane' ? false : pay === 'termin' ? (o.due < now - 2 * day ? rnd() > 0.06 : rnd() < 0.35) : status !== 'nowe' || pay === 'p24';
        orders.push(o);
        seq++;
      }
    }

    /* --- wyświetlenia produktów (proporcjonalne do sprzedaży) --- */
    const views = {};
    orders.forEach(o => o.items.forEach(i => { views[i.pid] = (views[i.pid] || 0) + 9 + Math.floor(rnd() * 14); }));

    /* --- ruch na stronie (analityka) --- */
    const traffic = {};
    for (let dd = 150; dd >= 0; dd--) {
      const ts = now - dd * day; const dow = new Date(ts).getDay();
      const growth = 1 + (150 - dd) / 150 * 0.9;
      const base = (dow === 0 ? 210 : dow === 6 ? 260 : 430) * growth;
      const src = {};
      sources.forEach(([s, w]) => { src[s] = Math.round(base * w / 100 * (0.85 + rnd() * 0.3)); });
      traffic[u.dayKey(ts)] = { sessions: Object.values(src).reduce((a, b) => a + b, 0), src, mobile: 0.52 + rnd() * 0.08, carts: 0 };
    }
    Object.keys(traffic).forEach(k => { traffic[k].carts = Math.round(traffic[k].sessions * (0.06 + rnd() * 0.02)); });

    /* --- wiadomości --- */
    const threads = [
      { id: 't1', type: 'b2b', companyId: 'c1', subject: 'Zapytanie o 5000 szt. śrub M12×80 8.8', status: 'nowa', createdAt: now - 3 * 3600e3,
        from: { name: 'Piotr Lewandowski', email: 'zakupy@budmont.przyklad.pl' },
        messages: [{ by: 'client', name: 'Piotr Lewandowski', at: now - 3 * 3600e3, text: 'Dzień dobry, potrzebujemy 5000 szt. śrub DIN 933 M12×80 kl. 8.8 ocynk z dostawą na budowę w Słupsku w przyszłym tygodniu. Proszę o cenę i termin.' }] },
      { id: 't2', type: 'b2b', companyId: 'c2', subject: 'Atesty 3.1 do zamówienia', status: 'w_toku', createdAt: now - 2 * day,
        from: { name: 'Michał Wójcik', email: 'biuro@solarpro.przyklad.pl' },
        messages: [
          { by: 'client', name: 'Michał Wójcik', at: now - 2 * day, text: 'Prosimy o atesty 3.1 do ostatniego zamówienia zestawów PV – inwestor wymaga ich do odbioru.' },
          { by: 'staff', name: 'Katarzyna Wiśniewska', at: now - 2 * day + 5400e3, text: 'Dzień dobry, atesty przygotowujemy – wyślę je dziś do 15:00 na ten adres.' }] },
      { id: 't3', type: 'wycena', subject: 'Wycena: śruby nierdzewne A4 na pomost', status: 'nowa', createdAt: now - 20 * 3600e3,
        from: { name: 'Grzegorz Michalski', email: 'g.michalski@przyklad.pl', phone: '601 222 333', company: 'Pomosty Bałtyk' },
        messages: [{ by: 'client', name: 'Grzegorz Michalski', at: now - 20 * 3600e3, text: 'Proszę o wycenę: śruby zamkowe A4 M10×120 – 800 szt., nakrętki A4 M10 – 800 szt., podkładki poszerzane A4 – 1600 szt. Dostawa do Ustki.' }],
        attachment: 'zestawienie-pomost.xlsx' },
      { id: 't4', type: 'kontakt', subject: 'Czy można odebrać zamówienie w sobotę?', status: 'zamknieta', createdAt: now - 6 * day,
        from: { name: 'Anna Nowak', email: 'anna.nowak@przyklad.pl' },
        messages: [
          { by: 'client', name: 'Anna Nowak', at: now - 6 * day, text: 'Czy mogę odebrać zamówienie osobiście w sobotę rano?' },
          { by: 'staff', name: 'Tomasz Zieliński', at: now - 6 * day + 7200e3, text: 'Dzień dobry, w soboty magazyn jest zamknięty – zapraszamy od poniedziałku od 7:00.' }] },
      { id: 't5', type: 'b2b', companyId: 'c6', subject: 'Reklamacja – uszkodzone opakowanie', status: 'w_toku', createdAt: now - 4 * day,
        from: { name: 'Rafał Woźniak', email: 'procurement@marinetech.przyklad.pl' },
        messages: [{ by: 'client', name: 'Rafał Woźniak', at: now - 4 * day, text: 'W dostawie z 2 grudnia jedno opakowanie nakrętek A4 M16 było rozerwane, brakuje ok. 20 szt.' }] }
    ];

    const coupons = [
      { id: 'k1', code: 'WITAJ10', type: 'pct', value: 10, min: 100, uses: 87, limit: 0, active: true, note: 'Pierwsze zakupy – newsletter', expires: now + 60 * day },
      { id: 'k2', code: 'PV2026', type: 'pct', value: 5, min: 500, uses: 23, limit: 200, active: true, note: 'Kampania fotowoltaika', expires: now + 30 * day, cat: 'fotowoltaika' },
      { id: 'k3', code: 'DARMOWADOSTAWA', type: 'ship', value: 0, min: 150, uses: 41, limit: 0, active: false, note: 'Black Week', expires: now - 5 * day }
    ];

    const lists = [{ id: 'l1', companyId: 'c1', name: 'Budowa – zestaw standardowy', items: [
      { sku: products[0].variants.find(v => v.label === 'M12×80').sku, qty: 500 },
      { sku: products[7].variants.find(v => v.label === 'M12').sku, qty: 500 },
      { sku: products[11].variants.find(v => v.label === 'M12').sku, qty: 1000 }] }];

    return {
      version: 5, createdAt: now, settings: SETTINGS, products, users: staff.concat(b2bUsers, retail),
      companies: companies.concat(applications), orders, threads, coupons, lists, traffic,
      views, log: [{ at: now, by: 'system', text: 'Utworzono dane demonstracyjne' }], seq
    };
  }
  function round2(n) { return Math.round(n * 100) / 100; }

  function load() {
    if (S) return S;
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
    if (!S || S.version !== 5) {
      Object.keys(localStorage).filter(k => /^dforge_db_v/.test(k) && k !== KEY).forEach(k => localStorage.removeItem(k)); // stare wersje danych
      S = seed(); save();
    }
    return S;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { console.warn('Nie udało się zapisać danych', e); }
  }
  // odświeżenie, gdy dane zmieniły się w innej karcie (np. admin zmienił status zamówienia)
  window.addEventListener('storage', e => { if (e.key === KEY) { S = null; load(); window.dispatchEvent(new Event('df:data')); } });

  const api = {
    STATUSES, round2,
    get state() { return load(); },
    get settings() { return load().settings; },
    list(col) { return load()[col]; },
    find(col, id) { return load()[col].find(x => x.id === id); },
    insert(col, obj) { load()[col].unshift(obj); save(); return obj; },
    update(col, id, patch) {
      const x = api.find(col, id); if (!x) return null;
      Object.assign(x, typeof patch === 'function' ? patch(x) || {} : patch); save(); return x;
    },
    remove(col, id) { const a = load()[col]; const i = a.findIndex(x => x.id === id); if (i >= 0) a.splice(i, 1); save(); },
    save,
    reset() { localStorage.removeItem(KEY); S = null; load(); },
    log(text, by) { load().log.unshift({ at: Date.now(), by: by || 'system', text }); if (S.log.length > 300) S.log.length = 300; save(); },
    nextOrderNo() { const n = load().seq++; save(); return { id: 'o' + n, no: 'DF/' + new Date().getFullYear() + '/' + String(n).padStart(5, '0') }; },

    /* skróty katalogowe */
    product(idOrSlug) { return load().products.find(p => p.id === idOrSlug || p.slug === idOrSlug); },
    variant(sku) {
      for (const p of load().products) { const v = p.variants.find(x => x.sku === sku); if (v) return { p, v }; }
      return null;
    },
    category(id) { return DF.catalog.categories.find(c => c.id === id); },
    minPrice(p) { return Math.min(...p.variants.map(v => v.price)); },
    stockOf(p) { return p.variants.reduce((a, v) => a + v.stock, 0); },
    trackView(pid) {
      const s = load(); const k = DF.u.dayKey(Date.now());
      s.views[pid] = (s.views[pid] || 0) + 1;
      if (s.traffic[k]) s.traffic[k].pv = (s.traffic[k].pv || 0) + 1;
      save();
    }
  };
  return api;
})();
