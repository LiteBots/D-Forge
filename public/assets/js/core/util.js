/* D-Forge · narzędzia wspólne dla sklepu, panelu B2B i panelu administratora */
window.DF = window.DF || {};

DF.u = (function () {
  const nf2 = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
  const df = new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const dtf = new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const u = {
    /** Escapowanie tekstu do HTML – używaj zawsze dla danych od użytkownika. */
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    money(n) { return nf2.format(Math.round((+n || 0) * 100) / 100).replace(/ /g, ' ') + ' zł'; },
    num(n) { return nf0.format(+n || 0).replace(/ /g, ' '); },
    /** 0.153 → "15,3%" */
    pct(n, d = 1) { return ((+n || 0) * 100).toFixed(d).replace('.', ',') + '%'; },
    date(ts) { return ts ? df.format(new Date(ts)) : '—'; },
    dateTime(ts) { return ts ? dtf.format(new Date(ts)) : '—'; },
    dayKey(ts) { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    ago(ts) {
      const s = (Date.now() - ts) / 1000;
      if (s < 60) return 'przed chwilą';
      if (s < 3600) return Math.floor(s / 60) + ' min temu';
      if (s < 86400) return Math.floor(s / 3600) + ' godz. temu';
      const d = Math.floor(s / 86400);
      return d === 1 ? 'wczoraj' : d + ' dni temu';
    },
    /** Deterministyczny generator liczb losowych (dane demonstracyjne są zawsze takie same). */
    rng(seed) {
      let a = seed >>> 0;
      return function () {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    },
    uid(prefix) { return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },
    slug(s) {
      return String(s).toLowerCase()
        .replace(/[ąćęłńóśźż]/g, c => 'acelnoszz'['ąćęłńóśźż'.indexOf(c)])
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    },
    debounce(fn, ms) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; },
    icon(name, cls) { return `<svg class="ic ${cls || ''}" aria-hidden="true"><use href="#ic-${name}"/></svg>`; },
    render(name, cls) { return `<svg class="${cls || ''}" aria-hidden="true"><use href="#${name}"/></svg>`; },
    /** Prosta walidacja NIP (suma kontrolna). */
    nipOk(nip) {
      const d = String(nip).replace(/\D/g, '');
      if (d.length !== 10) return false;
      const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
      const s = w.reduce((a, x, i) => a + x * +d[i], 0) % 11;
      return s === +d[9];
    },
    emailOk(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim()); },
    formData(form) {
      const o = {};
      new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; });
      form.querySelectorAll('input[type=checkbox]').forEach(c => { o[c.name] = c.checked; });
      return o;
    },
    csv(rows) {
      return '﻿' + rows.map(r => r.map(c => {
        const s = String(c == null ? '' : c);
        return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(';')).join('\n');
    },
    download(name, text, type) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/csv;charset=utf-8' }));
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
    toast(msg, type) {
      let box = document.querySelector('.toasts');
      if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
      const t = document.createElement('div');
      t.className = 'toast ' + (type || 'ok');
      t.innerHTML = u.icon(type === 'err' ? 'alert' : type === 'info' ? 'info' : 'check') + '<span>' + u.esc(msg) + '</span>';
      box.appendChild(t);
      setTimeout(() => t.classList.add('out'), 3200);
      setTimeout(() => t.remove(), 3600);
    },
    /** Okno modalne. body może być HTML-em; onOpen(el) pozwala podpiąć zdarzenia. */
    modal({ title, body, actions, wide, onOpen }) {
      const wrap = document.createElement('div');
      wrap.className = 'modal-bg';
      wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${u.esc(title)}">
        <div class="modal-h"><h3>${u.esc(title)}</h3><button class="icon-btn" data-close aria-label="Zamknij">${u.icon('x')}</button></div>
        <div class="modal-b">${body}</div>
        ${actions ? `<div class="modal-f">${actions}</div>` : ''}
      </div>`;
      const close = () => { wrap.remove(); document.removeEventListener('keydown', esc); };
      const esc = e => { if (e.key === 'Escape') close(); };
      wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
      document.addEventListener('keydown', esc);
      document.body.appendChild(wrap);
      const first = wrap.querySelector('input,select,textarea,button:not([data-close])');
      if (first) first.focus();
      if (onOpen) onOpen(wrap.querySelector('.modal'), close);
      return close;
    },
    confirm(text, onYes, yesLabel) {
      u.modal({
        title: 'Potwierdź', body: `<p>${u.esc(text)}</p>`,
        actions: `<button class="btn line" data-close>Anuluj</button><button class="btn danger" data-yes>${u.esc(yesLabel || 'Tak, wykonaj')}</button>`,
        onOpen(el, close) { el.querySelector('[data-yes]').onclick = () => { close(); onYes(); }; }
      });
    },
    /** Proste stronicowanie list. */
    paginate(list, page, per) {
      const pages = Math.max(1, Math.ceil(list.length / per));
      const p = Math.min(Math.max(1, page || 1), pages);
      return { items: list.slice((p - 1) * per, p * per), page: p, pages, total: list.length };
    },
    pager(pg, hrefFn) {
      if (pg.pages <= 1) return '';
      let h = '<nav class="pager" aria-label="Strony">';
      const show = new Set([1, pg.pages, pg.page - 1, pg.page, pg.page + 1]);
      let last = 0;
      for (let i = 1; i <= pg.pages; i++) {
        if (!show.has(i)) continue;
        if (i - last > 1) h += '<span>…</span>';
        h += `<a href="${hrefFn(i)}" class="${i === pg.page ? 'on' : ''}">${i}</a>`;
        last = i;
      }
      return h + '</nav>';
    },
    plural(n, one, few, many) {
      const a = Math.abs(n) % 100, b = a % 10;
      if (n === 1) return one;
      if (b >= 2 && b <= 4 && (a < 12 || a > 14)) return few;
      return many;
    }
  };
  return u;
})();
