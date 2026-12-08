/* D-Forge · faktury (podgląd do druku / PDF) – wspólne dla panelu B2B i admina.
   W wersji produkcyjnej faktury wystawia system księgowy (np. Fakturownia, wFirma, Subiekt) przez API. */
DF.invoice = (function () {
  const u = DF.u, esc = u.esc;
  const DAY = 864e5;

  /** Faktura wynikająca z zamówienia (anulowane nie mają faktury). */
  function of(o) {
    if (o.status === 'anulowane') return null;
    const d = new Date(o.createdAt);
    const no = 'FV/' + d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + o.no.split('/').pop();
    const due = o.due || o.createdAt + 7 * DAY;
    const state = o.paid ? 'paid' : due < Date.now() ? 'overdue' : 'open';
    return { no, order: o, issued: o.createdAt, due, state, amount: o.totals.gross };
  }
  const STATE = { paid: ['Zapłacona', 'ok'], open: ['Do zapłaty', 'w'], overdue: ['Po terminie', 'r'] };

  function print(o) {
    const inv = of(o);
    if (!inv) return;
    const s = DF.db.settings.shop;
    const shipNet = o.shipping.cost / 1.23;
    const rows = o.items.map((i, k) => `<tr><td>${k + 1}</td><td>${esc(i.name)}<br><small>${esc(i.sku)}</small></td><td class="r">${u.num(i.qty)}</td><td class="r">${i.unitNet.toFixed(4).replace('.', ',')}</td><td class="r">23%</td><td class="r">${u.money(i.unitNet * i.qty)}</td></tr>`).join('') +
      (o.shipping.cost ? `<tr><td>${o.items.length + 1}</td><td>Transport: ${esc(o.shipping.name)}</td><td class="r">1</td><td class="r">${shipNet.toFixed(2).replace('.', ',')}</td><td class="r">23%</td><td class="r">${u.money(shipNet)}</td></tr>` : '');
    const net = o.items.reduce((a, i) => a + i.unitNet * i.qty, 0) - (o.discount || 0) + shipNet;
    const w = window.open('', '_blank');
    if (!w) { u.toast('Przeglądarka zablokowała nowe okno.', 'err'); return; }
    w.document.write(`<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(inv.no)}</title><style>
      body{font:13px/1.5 Manrope,system-ui,sans-serif;color:#0d1117;max-width:820px;margin:30px auto;padding:0 24px}
      h1{font-size:24px;margin:0} .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0d1117;padding-bottom:16px}
      .cols{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:20px 0} h3{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#5d6673;margin:0 0 6px}
      table{width:100%;border-collapse:collapse;margin-top:10px} th,td{padding:8px;border-bottom:1px solid #e6e8ec;text-align:left;vertical-align:top} th{font-size:11px;color:#5d6673}
      .r{text-align:right;white-space:nowrap} small{color:#5d6673} .tot{margin-left:auto;width:320px;margin-top:16px} .tot div{display:flex;justify-content:space-between;padding:4px 0}
      .tot .g{font-size:18px;font-weight:800;border-top:2px solid #0d1117;margin-top:6px;padding-top:8px} .demo{background:#fff4de;padding:8px 12px;border-radius:8px;font-size:12px;margin-bottom:16px}
      @media print{.demo,.btn{display:none}} .btn{background:#2346ff;color:#fff;border:0;border-radius:99px;padding:10px 18px;font-weight:700;cursor:pointer}
    </style></head><body>
      <div class="demo">Podgląd faktury wygenerowany w wersji demonstracyjnej – nie jest dokumentem księgowym.</div>
      <div class="top"><div><h1>Faktura VAT ${esc(inv.no)}</h1><div>Data wystawienia: ${u.date(inv.issued)} · Data sprzedaży: ${u.date(inv.issued)}</div><div>Termin płatności: <b>${u.date(inv.due)}</b> · Zamówienie: ${esc(o.no)}${o.poNumber ? ' · PO: ' + esc(o.poNumber) : ''}</div></div><button class="btn" onclick="print()">Drukuj / PDF</button></div>
      <div class="cols"><div><h3>Sprzedawca</h3><b>${esc(s.legal)}</b><br>${esc(s.street)}<br>${esc(s.city)}<br>NIP: ${esc(s.nip)}<br>Konto: ${esc(s.bank)}</div>
      <div><h3>Nabywca</h3><b>${esc(o.customer.name)}</b><br>${esc(o.customer.street || '')} ${esc(o.customer.zip || '')} ${esc(o.customer.city || '')}<br>${o.customer.nip ? 'NIP: ' + esc(o.customer.nip) : ''}</div></div>
      <table><thead><tr><th>Lp.</th><th>Nazwa</th><th class="r">Ilość</th><th class="r">Cena netto</th><th class="r">VAT</th><th class="r">Wartość netto</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="tot">${o.discount ? `<div><span>Rabat</span><span>−${u.money(o.discount)}</span></div>` : ''}<div><span>Razem netto</span><b>${u.money(net)}</b></div><div><span>VAT 23%</span><span>${u.money(net * 0.23)}</span></div><div class="g"><span>Do zapłaty</span><span>${u.money(o.totals.gross)}</span></div></div>
    </body></html>`);
    w.document.close();
  }
  return { of, print, STATE };
})();
