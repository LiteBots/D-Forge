/* D-Forge · katalog produktów (dane startowe).
   Każdy produkt to „rodzina” (np. śruba DIN 933 kl. 8.8) z wariantami rozmiaru i długości.
   Ceny są PRZYKŁADOWE (netto za sztukę) – w wersji produkcyjnej przychodzą z systemu magazynowego / ERP. */
DF.catalog = (function () {
  const categories = [
    { id: 'sruby', name: 'Śruby', icon: 'i-bolt', lead: 'Sześciokątne, imbusowe, zamkowe. Klasy 8.8, 10.9, 12.9 oraz nierdzewne A2 i A4.' },
    { id: 'nakretki', name: 'Nakrętki', icon: 'i-nut', lead: 'Zwykłe, samokontrujące i kołnierzowe – w każdym rozmiarze od M4 do M24.' },
    { id: 'podkladki', name: 'Podkładki', icon: 'i-washer', lead: 'Płaskie, sprężyste i poszerzane. Do każdego połączenia śrubowego.' },
    { id: 'prety', name: 'Pręty gwintowane', icon: 'i-rod', lead: 'Pręty DIN 975 o długości 1 m – stal ocynkowana i nierdzewna.' },
    { id: 'wkrety', name: 'Wkręty', icon: 'i-screw', lead: 'Do drewna, samowiercące i farmerskie do blach i pokryć dachowych.' },
    { id: 'kotwy', name: 'Kotwy i kołki', icon: 'i-rod', lead: 'Kotwy opaskowe, pręty do kotew chemicznych i kołki rozporowe.' },
    { id: 'fotowoltaika', name: 'Fotowoltaika', icon: 'i-kit', lead: 'Zestawy montażowe PV, śruby młoteczkowe, dwugwintowe i klemy.' },
    { id: 'narzedzia', name: 'Wiertła i narzędzia', icon: 'i-drill', lead: 'Wiertła HSS do metalu i SDS-Plus do betonu.' },
    { id: 'osprzet', name: 'Łańcuchy i osprzęt', icon: 'i-chain', lead: 'Łańcuchy ogniwowe, szekle i osprzęt do podnoszenia.' }
  ];

  const MAT = {
    zn: { name: 'stal kl. 8.8 ocynk', short: '8.8 ocynk', k: 1 },
    zn48: { name: 'stal kl. 4.8 ocynk', short: '4.8 ocynk', k: 0.9 },
    zn8: { name: 'stal kl. 8 ocynk', short: 'kl. 8 ocynk', k: 1 },
    s109: { name: 'stal kl. 10.9 ocynk płatkowy', short: '10.9', k: 1.45 },
    s129: { name: 'stal kl. 12.9 czerniona', short: '12.9 czarna', k: 1.6 },
    a2: { name: 'stal nierdzewna A2 (304)', short: 'A2', k: 2.7 },
    a4: { name: 'stal nierdzewna A4 (316)', short: 'A4', k: 3.8 },
    znz: { name: 'stal ocynk żółty', short: 'ocynk żółty', k: 1 },
    pa: { name: 'poliamid PA6', short: 'nylon', k: 1 },
    alu: { name: 'aluminium EN AW-6063', short: 'aluminium', k: 1 },
    hss: { name: 'stal szybkotnąca HSS-G', short: 'HSS-G', k: 1 },
    wc: { name: 'węglik spiekany (ostrze)', short: 'węglik', k: 1 }
  };

  const L = [10, 12, 16, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200];
  const M = [4, 5, 6, 8, 10, 12, 14, 16, 20, 24];
  const between = (a, b) => L.filter(l => l >= a && l <= b);
  const steelBolt = (d, l) => 0.0018 * d * d + 0.01 + 0.09 * d * d * l / 1000;
  const nut = d => 0.0015 * d * d + 0.012;
  const wt = (d, l) => 7.85e-6 * Math.PI * (d / 2) * (d / 2) * (l + 0.7 * d); // kg / szt (przybliżenie)

  // Definicje rodzin produktów
  const F = [
    { slug: 'sruba-szesciokatna-din-933-8-8-ocynk', name: 'Śruba sześciokątna pełny gwint', norm: 'DIN 933 / ISO 4017', cat: 'sruby', mat: 'zn', icon: 'i-bolt', sizes: [5, 6, 8, 10, 12, 16, 20], len: d => between(2 * d, Math.min(8 * d, 120)), price: steelBolt, tags: ['bestseller'],
      desc: 'Najczęściej stosowana śruba konstrukcyjna. Gwint na całej długości trzpienia, łeb sześciokątny pod klucz płaski. Klasa wytrzymałości 8.8 i powłoka ocynku galwanicznego chronią przed korozją w pomieszczeniach i pod zadaszeniem.' },
    { slug: 'sruba-szesciokatna-din-933-a2', name: 'Śruba sześciokątna pełny gwint', norm: 'DIN 933 / ISO 4017', cat: 'sruby', mat: 'a2', icon: 'i-bolt', sizes: [5, 6, 8, 10, 12, 16], len: d => between(2 * d, Math.min(8 * d, 100)), price: steelBolt, tags: ['bestseller'],
      desc: 'Śruba nierdzewna A2 (AISI 304) do zastosowań zewnętrznych, w przemyśle spożywczym i w instalacjach fotowoltaicznych. Odporna na wilgoć i warunki atmosferyczne.' },
    { slug: 'sruba-szesciokatna-din-933-a4', name: 'Śruba sześciokątna pełny gwint', norm: 'DIN 933 / ISO 4017', cat: 'sruby', mat: 'a4', icon: 'i-bolt', sizes: [6, 8, 10, 12, 16], len: d => between(2 * d, Math.min(7 * d, 100)), price: steelBolt, tags: ['morska'],
      desc: 'Stal kwasoodporna A4 (AISI 316) z dodatkiem molibdenu – do środowiska morskiego, basenów, oczyszczalni i chemii. Polecana na wybrzeże.' },
    { slug: 'sruba-szesciokatna-din-931-8-8-ocynk', name: 'Śruba sześciokątna niepełny gwint', norm: 'DIN 931 / ISO 4014', cat: 'sruby', mat: 'zn', icon: 'i-bolt', sizes: [8, 10, 12, 16, 20], len: d => between(Math.max(5 * d, 50), 200), price: (d, l) => steelBolt(d, l) * 1.05,
      desc: 'Śruba z częściowym gwintem – gładka część trzpienia lepiej przenosi siły ścinające. Do konstrukcji stalowych i drewnianych.' },
    { slug: 'sruba-imbusowa-din-912-12-9', name: 'Śruba imbusowa z łbem walcowym', norm: 'DIN 912 / ISO 4762', cat: 'sruby', mat: 's129', icon: 'i-sock', sizes: [4, 5, 6, 8, 10, 12], len: d => between(2 * d, Math.min(8 * d, 80)), price: steelBolt, tags: ['nowosc'],
      desc: 'Śruba z gniazdem sześciokątnym w klasie 12.9 – najwyższa wytrzymałość dla budowy maszyn, form i oprzyrządowania.' },
    { slug: 'sruba-imbusowa-din-912-a2', name: 'Śruba imbusowa z łbem walcowym', norm: 'DIN 912 / ISO 4762', cat: 'sruby', mat: 'a2', icon: 'i-sock', sizes: [4, 5, 6, 8, 10], len: d => between(2 * d, Math.min(8 * d, 60)), price: steelBolt,
      desc: 'Nierdzewna śruba imbusowa A2 – estetyczne połączenia w balustradach, meblach i urządzeniach.' },
    { slug: 'sruba-zamkowa-din-603-ocynk', name: 'Śruba zamkowa z łbem grzybkowym', norm: 'DIN 603', cat: 'sruby', mat: 'zn48', icon: 'i-bolt', sizes: [6, 8, 10, 12], len: d => between(Math.max(4 * d, 30), 160), price: (d, l) => steelBolt(d, l) * 1.2,
      desc: 'Łeb grzybkowy z kwadratowym podłbiem blokuje obrót w drewnie. Do konstrukcji ciesielskich, pergoli, ogrodzeń i palet.' },

    { slug: 'nakretka-szesciokatna-din-934-ocynk', name: 'Nakrętka sześciokątna', norm: 'DIN 934 / ISO 4032', cat: 'nakretki', mat: 'zn8', icon: 'i-nut', sizes: M, price: d => nut(d), tags: ['bestseller'], desc: 'Standardowa nakrętka sześciokątna klasy 8 do śrub 8.8. Ocynk galwaniczny.' },
    { slug: 'nakretka-szesciokatna-din-934-a2', name: 'Nakrętka sześciokątna', norm: 'DIN 934 / ISO 4032', cat: 'nakretki', mat: 'a2', icon: 'i-nut', sizes: M.slice(0, 9), price: d => nut(d), desc: 'Nakrętka nierdzewna A2 do śrub A2 – połączenia zewnętrzne i PV.' },
    { slug: 'nakretka-samokontrujaca-din-985-ocynk', name: 'Nakrętka samokontrująca z pierścieniem', norm: 'DIN 985 / ISO 10511', cat: 'nakretki', mat: 'zn8', icon: 'i-nut', sizes: M.slice(1, 9), price: d => nut(d) * 1.6, desc: 'Pierścień poliamidowy zapobiega samoczynnemu odkręcaniu przy drganiach. Do maszyn, przyczep i konstrukcji pracujących dynamicznie.' },
    { slug: 'nakretka-kolnierzowa-din-6923-ocynk', name: 'Nakrętka kołnierzowa ząbkowana', norm: 'DIN 6923 / ISO 4161', cat: 'nakretki', mat: 'zn8', icon: 'i-nut', sizes: [5, 6, 8, 10, 12, 16], price: d => nut(d) * 1.4, desc: 'Kołnierz z ząbkami zastępuje podkładkę i zabezpiecza połączenie przed poluzowaniem.' },

    { slug: 'podkladka-plaska-din-125-ocynk', name: 'Podkładka płaska', norm: 'DIN 125 / ISO 7089', cat: 'podkladki', mat: 'zn', icon: 'i-washer', sizes: M, price: d => nut(d) * 0.4, tags: ['bestseller'], desc: 'Podkładka płaska rozkłada nacisk łba śruby lub nakrętki i chroni powierzchnię materiału.' },
    { slug: 'podkladka-plaska-din-125-a2', name: 'Podkładka płaska', norm: 'DIN 125 / ISO 7089', cat: 'podkladki', mat: 'a2', icon: 'i-washer', sizes: M.slice(0, 9), price: d => nut(d) * 0.4, desc: 'Nierdzewna podkładka płaska A2.' },
    { slug: 'podkladka-sprezysta-din-127-ocynk', name: 'Podkładka sprężysta', norm: 'DIN 127 B', cat: 'podkladki', mat: 'zn', icon: 'i-washer', sizes: M.slice(0, 9), price: d => nut(d) * 0.5, desc: 'Podkładka sprężysta (Grower) – podstawowe zabezpieczenie przed odkręceniem.' },
    { slug: 'podkladka-poszerzana-din-9021-ocynk', name: 'Podkładka poszerzana', norm: 'DIN 9021 / ISO 7093', cat: 'podkladki', mat: 'zn', icon: 'i-washer', sizes: M.slice(0, 9), price: d => nut(d) * 0.7, desc: 'Większa średnica zewnętrzna – do drewna, blach i materiałów miękkich.' },

    { slug: 'pret-gwintowany-din-975-4-8-ocynk-1m', name: 'Pręt gwintowany 1 m', norm: 'DIN 975', cat: 'prety', mat: 'zn48', icon: 'i-rod', sizes: [6, 8, 10, 12, 14, 16, 20, 24], fixedLen: 1000, price: d => 0.055 * d * d, tags: ['bestseller'], desc: 'Pręt gwintowany o długości 1000 mm. Do zawiesi instalacyjnych, kotew chemicznych i konstrukcji.' },
    { slug: 'pret-gwintowany-din-975-a2-1m', name: 'Pręt gwintowany 1 m', norm: 'DIN 975', cat: 'prety', mat: 'a2', icon: 'i-rod', sizes: [6, 8, 10, 12, 16], fixedLen: 1000, price: d => 0.055 * d * d, desc: 'Nierdzewny pręt gwintowany A2, długość 1000 mm.' },

    { slug: 'wkret-do-drewna-torx-ocynk-zolty', name: 'Wkręt do drewna z łbem stożkowym TX', norm: 'EN 14592', cat: 'wkrety', mat: 'znz', icon: 'i-screw', sizes: [3.5, 4, 4.5, 5, 6], len: d => between(Math.max(6 * d, 20), d * 25 > 200 ? 200 : d * 25), price: (d, l) => 0.01 + 0.00007 * d * d * l, tags: ['bestseller'], unitPrefix: '', desc: 'Wkręt konstrukcyjny z gniazdem Torx, frezami pod łbem i nacięciem na końcu – wkręca się bez nawiercania.' },
    { slug: 'wkret-samowiercacy-din-7504k', name: 'Wkręt samowiercący z łbem sześciokątnym', norm: 'DIN 7504 K', cat: 'wkrety', mat: 'zn', icon: 'i-screw', sizes: [4.2, 4.8, 5.5, 6.3], len: d => between(16, 100), price: (d, l) => 0.03 + 0.00012 * d * d * l, desc: 'Wierci, gwintuje i mocuje w jednym kroku. Do blach stalowych do 5 mm.' },
    { slug: 'wkret-farmerski-z-uszczelka-epdm', name: 'Wkręt farmerski z podkładką EPDM', norm: 'DIN 7504 K + EPDM', cat: 'wkrety', mat: 'zn', icon: 'i-screw', sizes: [4.8], len: () => [20, 25, 35, 45], price: (d, l) => 0.09 + 0.0008 * l, desc: 'Do mocowania blachodachówki i blachy trapezowej. Podkładka EPDM uszczelnia otwór.' },

    { slug: 'kotwa-opaskowa-ocynk', name: 'Kotwa opaskowa (kotwa stalowa)', norm: 'ETA opcja 7', cat: 'kotwy', mat: 'zn', icon: 'i-rod', sizes: [6, 8, 10, 12, 16], len: d => between(d * 6, d * 14).filter(l => l >= 50), price: (d, l) => 0.3 + 0.00025 * d * d * l, desc: 'Kotwa rozporowa do betonu niezarysowanego. Montaż przelotowy, natychmiastowe obciążenie.' },
    { slug: 'pret-do-kotwy-chemicznej-5-8', name: 'Pręt do kotwy chemicznej z nakrętką', norm: 'kl. 5.8', cat: 'kotwy', mat: 'zn', icon: 'i-rod', sizes: [8, 10, 12, 16], len: d => between(d * 9, 200), price: (d, l) => 0.4 + 0.00018 * d * d * l, desc: 'Pręt ze ściętym końcem, nakrętką i podkładką – do kotwienia chemicznego w betonie i murze.' },
    { slug: 'kolek-rozporowy-nylonowy', name: 'Kołek rozporowy uniwersalny', norm: '—', cat: 'kotwy', mat: 'pa', icon: 'i-rod', sizes: [6, 8, 10, 12], noM: true, len: d => [d * 5, d * 6, d * 8].filter(l => l <= 80), price: (d, l) => 0.03 + 0.00004 * d * d * l, desc: 'Kołek nylonowy do betonu, cegły pełnej i drążonej. Kołnierz zapobiega wpadaniu do otworu.' },

    { slug: 'zestaw-montazowy-pv-a2', name: 'Zestaw montażowy PV na dach skośny', norm: 'A2 · atest 3.1', cat: 'fotowoltaika', mat: 'a2', icon: 'i-kit', options: [['4 panele', 189], ['10 paneli', 429], ['20 paneli', 799], ['40 paneli', 1490]], tags: ['bestseller', 'pv'], unit: 'kpl.',
      desc: 'Komplet śrub, nakrętek, podkładek i klem do montażu paneli na dachu skośnym. Wszystko w stali nierdzewnej A2, z atestem 3.1. Liczba elementów dobrana do liczby paneli.' },
    { slug: 'sruba-mloteczkowa-28-15-a2', name: 'Śruba młoteczkowa 28/15', norm: 'do profili PV', cat: 'fotowoltaika', mat: 'a2', icon: 'i-bolt', sizes: [8, 10], len: () => [20, 25, 30, 40], price: (d, l) => 0.6 + 0.004 * l * d / 8, tags: ['pv'], desc: 'Śruba z łbem młoteczkowym do szyn montażowych 28/15 i 40/40.' },
    { slug: 'sruba-dwugwintowa-m10-a2', name: 'Śruba dwugwintowa z adapterem', norm: 'do dachówki', cat: 'fotowoltaika', mat: 'a2', icon: 'i-screw', sizes: [10], len: () => [200, 250, 300, 350], fixedLenList: true, price: (d, l) => 3.2 + 0.012 * l, tags: ['pv'], desc: 'Śruba dwugwintowa M10 z adapterem i uszczelką EPDM – do mocowania szyn na blachodachówce i dachówce.' },
    { slug: 'klema-srodkowa-koncowa-alu', name: 'Klema PV środkowa / końcowa', norm: 'wys. modułu 30–40 mm', cat: 'fotowoltaika', mat: 'alu', icon: 'i-washer', options: [['środkowa 30–40 mm', 3.9], ['końcowa 30 mm', 4.2], ['końcowa 35 mm', 4.2], ['końcowa 40 mm', 4.4]], tags: ['pv'], desc: 'Klemy aluminiowe z wkrętem imbusowym M8 A2. Pasują do większości paneli na rynku.' },

    { slug: 'wiertlo-do-metalu-hss-g-din-338', name: 'Wiertło do metalu HSS-G', norm: 'DIN 338', cat: 'narzedzia', mat: 'hss', icon: 'i-drill', mm: [2, 3, 3.5, 4, 5, 6, 6.5, 8, 8.5, 10, 10.5, 12, 13], price: d => 1.5 + 0.25 * Math.pow(d, 1.6), desc: 'Szlifowane wiertło z kątem wierzchołkowym 135° – do stali konstrukcyjnej, żeliwa i metali kolorowych.' },
    { slug: 'wiertlo-sds-plus-do-betonu', name: 'Wiertło SDS-Plus do betonu', norm: 'czteroostrzowe', cat: 'narzedzia', mat: 'wc', icon: 'i-drill', mm: [6, 8, 10, 12, 14, 16], lens: [160, 210], price: (d, l) => 6 + 0.8 * d + 0.02 * l, desc: 'Wiertło z ostrzem z węglika spiekanego do betonu i zbrojenia.' },

    { slug: 'lancuch-ogniwowy-din-5685-ocynk', name: 'Łańcuch ogniwowy krótki', norm: 'DIN 5685 A', cat: 'osprzet', mat: 'zn', icon: 'i-chain', mm: [4, 5, 6, 8, 10], price: d => 3 + 0.35 * d * d, unit: 'm', desc: 'Łańcuch ogniwowy sprzedawany na metry. Do zastosowań ogólnych – nie do podnoszenia ładunków.' },
    { slug: 'szekla-prosta-ocynk', name: 'Szekla prosta ze sworzniem', norm: 'DIN 82101 typ A', cat: 'osprzet', mat: 'zn', icon: 'i-chain', sizes: [6, 8, 10, 12, 16], price: d => 1.5 + 0.12 * d * d, desc: 'Szekla prosta z gwintowanym sworzniem do łączenia łańcuchów i lin.' },
    { slug: 'sruba-oczkowa-din-444-ocynk', name: 'Śruba oczkowa', norm: 'DIN 444', cat: 'osprzet', mat: 'zn48', icon: 'i-bolt', sizes: [6, 8, 10, 12], len: d => between(d * 5, 120), price: (d, l) => steelBolt(d, l) * 2.2, desc: 'Śruba z oczkiem do mocowania przegubowego, siłowników i zawiesi.' }
  ];

  const short = { sruby: 'SR', nakretki: 'NK', podkladki: 'PD', prety: 'PG', wkrety: 'WK', kotwy: 'KT', fotowoltaika: 'PV', narzedzia: 'NZ', osprzet: 'OS' };

  function build() {
    const rnd = DF.u.rng(20261201);
    const products = [];
    F.forEach((f, i) => {
      const mat = MAT[f.mat];
      const id = 'p' + String(i + 1).padStart(3, '0');
      const base = short[f.cat] + String(i + 1).padStart(2, '0');
      const vars = [];
      const push = (label, size, len, net, weight, pack) => {
        const r = rnd();
        vars.push({
          sku: 'DF-' + base + '-' + DF.u.slug(label).toUpperCase(),
          label, size, len,
          price: Math.max(0.02, Math.round(net * 10000) / 10000),
          stock: r < 0.03 ? 0 : r < 0.08 ? Math.floor(rnd() * 40) + 5 : Math.floor(rnd() * 4800) + 200,
          weight: Math.round(weight * 100000) / 100000,
          pack: pack || 1
        });
      };
      if (f.options) {
        f.options.forEach(([lab, p]) => push(lab, lab, null, p / 1.23, f.cat === 'fotowoltaika' && lab.includes('panel') ? 0.04 * parseInt(lab) : 0.03, 1));
      } else if (f.mm) {
        f.mm.forEach(d => (f.lens || [null]).forEach(l => push(l ? `${String(d).replace('.', ',')}×${l} mm` : `Ø ${String(d).replace('.', ',')} mm`, 'Ø' + d, l, f.price(d, l), 0.02 * d / 6, f.unit === 'm' ? 1 : 10)));
      } else {
        f.sizes.forEach(d => {
          const sz = f.noM ? 'Ø' + d : f.cat === 'wkrety' ? String(d).replace('.', ',') : 'M' + d;
          const lens = f.fixedLen ? [f.fixedLen] : f.len ? f.len(d) : [null];
          lens.forEach(l => {
            const p = f.price(d, l || 0) * mat.k;
            const pack = d <= 6 ? 200 : d <= 10 ? 100 : d <= 16 ? 50 : 25;
            const label = l ? (f.cat === 'wkrety' ? `${sz}×${l}` : f.fixedLen ? `${sz} × 1000 mm` : `${sz}×${l}`) : sz;
            push(label, sz, l, p, wt(d, l || d * 0.8), f.fixedLen ? 1 : pack);
          });
        });
      }
      products.push({
        id, slug: f.slug, name: f.name, norm: f.norm, cat: f.cat, material: mat.name, matShort: mat.short,
        icon: f.icon, desc: f.desc, tags: f.tags || [], unit: f.unit || 'szt.', active: true,
        createdAt: Date.now() - Math.floor(rnd() * 400) * 864e5,
        variants: vars
      });
    });
    return products;
  }

  return { categories, build, MAT };
})();
