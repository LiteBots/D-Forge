/* D-Forge · warstwa danych przeglądarki.
   Dane pochodzą z serwera (GET /api/state) – każdy widzi tylko to, do czego ma prawo:
   gość katalog i ustawienia, klient swoje zamówienia, firma B2B swoje ceny i rozmowy, administrator wszystko.
   Zmiany (insert / update / remove / save) wysyłane są do serwera jako różnice (POST /api/sync),
   a serwer sprawdza uprawnienia i zwraca zapisany dokument. */
DF.db = (function () {
  let S = null;            // aktualny stan
  let shadow = null;       // ostatnio zsynchronizowana wersja (do wykrywania zmian)
  let lastFetch = 0;
  let chain = Promise.resolve();

  const COLS = ['products', 'users', 'companies', 'orders', 'threads', 'coupons', 'lists', 'subscribers'];
  // które kolekcje dana rola może zmieniać (resztę serwer i tak odrzuci)
  const WRITABLE = {
    admin: COLS,
    b2b: ['users', 'companies', 'threads', 'lists'],
    customer: ['users', 'threads'],
    guest: ['threads']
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
  function round2(n) { return Math.round(n * 100) / 100; }

  async function http(method, url, body) {
    let r;
    try {
      r = await fetch(url, {
        method, credentials: 'same-origin', cache: 'no-store',
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
    } catch (e) { throw new Error('Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.'); }
    let j = null;
    try { j = await r.json(); } catch (e) { /* brak treści */ }
    if (!r.ok) { const err = new Error((j && j.error) || 'Błąd serwera (' + r.status + ').'); err.status = r.status; throw err; }
    return j || {};
  }

  function takeShadow() {
    shadow = { settings: JSON.stringify(S.settings) };
    COLS.forEach(c => { shadow[c] = new Map(S[c].map(d => [d.id, JSON.stringify(d)])); });
  }
  function setState(st) {
    S = st || {};
    COLS.concat('log').forEach(c => { if (!Array.isArray(S[c])) S[c] = []; });
    S.traffic = S.traffic || {}; S.views = S.views || {};
    S.role = S.role || 'guest';
    takeShadow();
    lastFetch = Date.now();
  }
  async function fetchState() {
    let code = '';
    try { code = localStorage.getItem('dforge_cart_coupon') || ''; } catch (e) { /* tryb prywatny */ }
    const j = await http('GET', '/api/state' + (code ? '?coupon=' + encodeURIComponent(code) : ''));
    setState(j.state);
    return S;
  }

  /** Zmiany od ostatniej synchronizacji. */
  function diff() {
    const allowed = WRITABLE[S.role] || [];
    const changes = [];
    COLS.forEach(c => {
      const prev = shadow[c], seen = new Set();
      S[c].forEach(d => {
        if (!d || !d.id) return;
        seen.add(d.id);
        const js = JSON.stringify(d);
        if (prev.get(d.id) !== js) { prev.set(d.id, js); if (allowed.includes(c)) changes.push({ col: c, id: d.id, doc: d }); }
      });
      Array.from(prev.keys()).forEach(id => { if (!seen.has(id)) { prev.delete(id); if (allowed.includes(c)) changes.push({ col: c, id, doc: null }); } });
    });
    const st = JSON.stringify(S.settings);
    if (st !== shadow.settings) { shadow.settings = st; if (S.role === 'admin') changes.push({ col: 'settings', id: 'settings', doc: S.settings }); }
    return changes;
  }

  /** Podmiana lokalnych dokumentów na wersje zapisane przez serwer. */
  function apply(res) {
    (res.docs || []).forEach(r => {
      if (r.col === 'settings') { S.settings = r.doc; shadow.settings = JSON.stringify(r.doc); return; }
      const a = S[r.col]; if (!a) return;
      const i = a.findIndex(x => x.id === r.id);
      if (r.doc === null) { if (i >= 0) a.splice(i, 1); shadow[r.col].delete(r.id); return; }
      let cur;
      if (i >= 0) { cur = a[i]; Object.keys(cur).forEach(k => { delete cur[k]; }); Object.assign(cur, r.doc); }
      else { cur = r.doc; a.unshift(cur); }
      shadow[r.col].set(r.id, JSON.stringify(cur));
    });
  }

  function refresh() {
    chain = chain.then(fetchState).then(() => { window.dispatchEvent(new Event('df:data')); }).catch(e => console.warn(e));
    return chain;
  }

  function save() {
    if (!S) return chain;
    const changes = diff();
    if (!changes.length) return chain;
    chain = chain.then(() => http('POST', '/api/sync', { changes }))
      .then(res => {
        apply(res);
        if (res.errors && res.errors.length) { DF.u.toast(res.errors[0].error, 'err'); return refresh(); }
      })
      .catch(e => { DF.u.toast(e.message || 'Nie udało się zapisać zmian.', 'err'); return refresh(); });
    return chain;
  }

  function track(data) {
    try {
      fetch('/api/track', { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).catch(() => {});
    } catch (e) { /* bez znaczenia */ }
  }

  /** Wysyła plik (załącznik) na serwer. Zwraca { id, name, size }. */
  function upload(file) {
    return new Promise((resolve, reject) => {
      if (file.size > 5 * 1024 * 1024) return reject(new Error('Plik może mieć maksymalnie 5 MB.'));
      const r = new FileReader();
      r.onerror = () => reject(new Error('Nie udało się odczytać pliku.'));
      r.onload = () => {
        const data = String(r.result).split(',')[1] || '';
        http('POST', '/api/files', { name: file.name, type: file.type, data }).then(j => resolve(j.file), reject);
      };
      r.readAsDataURL(file);
    });
  }

  const api = {
    STATUSES, round2, http, track, upload,
    fileUrl: id => '/api/files/' + encodeURIComponent(id),
    /** Pierwsze wczytanie danych (przed startem strony). */
    boot: fetchState,
    /** Ponowne pobranie danych z serwera i przerysowanie widoku. */
    refresh,
    /** Pobiera świeże dane, jeśli ostatnie są starsze niż maxAge (domyślnie 20 s). */
    fresh(maxAge) {
      if (S && Date.now() - lastFetch < (maxAge == null ? 20000 : maxAge)) return chain;
      chain = chain.then(fetchState).catch(e => console.warn(e));
      return chain;
    },
    setState,
    get state() { return S; },
    get settings() { return S.settings; },
    get role() { return S ? S.role : 'guest'; },
    list(col) { return S[col]; },
    find(col, id) { return (S[col] || []).find(x => x.id === id); },
    insert(col, obj) { S[col].unshift(obj); save(); return obj; },
    update(col, id, patch) {
      const x = api.find(col, id); if (!x) return null;
      Object.assign(x, typeof patch === 'function' ? patch(x) || {} : patch); save(); return x;
    },
    remove(col, id) { const a = S[col]; const i = a.findIndex(x => x.id === id); if (i >= 0) a.splice(i, 1); save(); },
    save,
    /** Zapis jednego nowego dokumentu z czekaniem na odpowiedź serwera (formularze). Rzuca błąd, gdy serwer odrzuci. */
    async create(col, doc) {
      await chain;
      const res = await http('POST', '/api/sync', { changes: [{ col, id: doc.id, doc }] });
      if (res.errors && res.errors.length) throw new Error(res.errors[0].error);
      apply(res);
      return api.find(col, doc.id) || doc;
    },
    log(text) {
      if (!S || S.role !== 'admin') return;
      S.log.unshift({ at: Date.now(), by: 'Administrator', text });
      http('POST', '/api/log', { text }).catch(() => {});
    },

    /* skróty katalogowe */
    product(idOrSlug) { return S.products.find(p => p.id === idOrSlug || p.slug === idOrSlug); },
    variant(sku) {
      for (const p of S.products) { const v = p.variants.find(x => x.sku === sku); if (v) return { p, v }; }
      return null;
    },
    category(id) { return DF.catalog.categories.find(c => c.id === id); },
    minPrice(p) { return Math.min(...p.variants.map(v => v.price)); },
    stockOf(p) { return p.variants.reduce((a, v) => a + v.stock, 0); },
    trackView(pid) {
      if (S && S.role === 'admin') return;
      track({ t: 'view', pid });
    }
  };
  return api;
})();
