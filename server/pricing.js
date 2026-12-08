/* D-Forge · wycena po stronie serwera.
   Ładuje te same pliki co przeglądarka (util.js, catalog.js, commerce.js) w izolowanym kontekście
   i liczy koszyk dokładnie tą samą funkcją DF.cart.summary – ceny w sklepie i na zamówieniu
   nie mogą się rozjechać, a klient nie może ich podmienić. */
'use strict';
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'public', 'assets', 'js', 'core');

function createPricing(store) {
  const mem = {};
  const ctx = {
    console, URLSearchParams,
    localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } },
    Event: function (type) { this.type = type; }
  };
  ctx.window = ctx;
  ctx.addEventListener = ctx.removeEventListener = ctx.dispatchEvent = () => {};
  vm.createContext(ctx);
  ['util.js', 'catalog.js', 'commerce.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
  const DF = ctx.DF;

  // fasada bazy dla commerce.js – czyta aktualne dane serwera
  DF.db = {
    get settings() { return store.data.settings; },
    round2: n => Math.round(n * 100) / 100,
    variant(sku) {
      for (const p of store.data.products) {
        if (p.active === false) continue;
        const v = p.variants.find(x => x.sku === sku);
        if (v) return { p, v };
      }
      return null;
    },
    list(col) { return col === 'coupons' ? store.data.coupons : []; }
  };

  return {
    buildCatalog() { return JSON.parse(JSON.stringify(DF.catalog.build())); },
    /** Podsumowanie koszyka liczone na serwerze. Linie wskazują na obiekty produktów z bazy. */
    summary({ items, coupon, company, shipping, payment }) {
      mem.dforge_cart = JSON.stringify(items);
      mem.dforge_cart_coupon = coupon || '';
      return DF.cart.summary(company, { shipping, payment, coupon: coupon || '' });
    }
  };
}

module.exports = { createPricing };
