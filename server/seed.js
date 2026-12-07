/* D-Forge · dane startowe bazy (uruchamiane raz, gdy baza jest pusta).
   Zakłada: ustawienia sklepu, katalog produktów z cenami wyjściowymi i jeden kod rabatowy.
   Żadnych przykładowych klientów ani zamówień – sklep startuje „na czysto”. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DFSeed = factory();
})(this, function () {
  'use strict';
  const DAY = 864e5;

  function settings() {
    return {
      shop: {
        name: 'D-Forge', legal: 'D-Forge (pełna nazwa firmy – uzupełnij w Ustawieniach)', street: 'ul. Władysława Kijowskiego 2', city: '76-200 Słupsk',
        phone: '797 269 078', email: 'biuro@d-forge.com.pl', b2bEmail: 'biuro@d-forge.com.pl', hours: 'pon.–pt. 7:00–16:00', nip: '— uzupełnij —',
        bank: '— uzupełnij numer konta —'
      },
      vat: 0.23,
      freeShipping: 300,
      freeShippingB2B: 1000,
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
      groups: { A: { name: 'Partner', disc: 0.10 }, B: { name: 'Partner Plus', disc: 0.18 }, C: { name: 'Partner Kluczowy', disc: 0.26 } },
      tiers: [{ min: 1, d: 0 }, { min: 100, d: 0.04 }, { min: 500, d: 0.08 }, { min: 2000, d: 0.12 }]
    };
  }

  /** Uzupełnia pustą bazę. Zwraca true, jeśli coś zapisano. */
  function ensure(store, pricing) {
    let changed = false;
    if (!store.data.settings) { store.setSettings(settings()); changed = true; }
    if (!store.data.products.length) {
      const t = Date.now();
      // kolejność katalogu zachowana także po ponownym wczytaniu z bazy (sortowanie po createdAt)
      const list = pricing.buildCatalog();
      list.forEach((p, i) => { p.createdAt = t - i * 1000; });
      list.reverse().forEach(p => store.put('products', p));
      changed = true;
    }
    if (!store.data.coupons.length && !store.data.orders.length) {
      store.put('coupons', { id: 'k_witaj10', code: 'WITAJ10', type: 'pct', value: 10, min: 100, uses: 0, limit: 0, active: true, note: 'Pierwsze zakupy – rejestracja', expires: Date.now() + 365 * DAY });
      changed = true;
    }
    if (changed) store.addLog({ at: Date.now(), by: 'system', text: 'Utworzono bazę sklepu (ustawienia i katalog startowy)' });
    return changed;
  }

  return { ensure, settings };
});
