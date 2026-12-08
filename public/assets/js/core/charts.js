/* D-Forge · lekkie wykresy SVG bez zewnętrznych bibliotek.
   Zasady: cienkie znaczniki, zaokrąglone końce słupków, stonowana siatka, podpowiedź po najechaniu,
   legenda przy ≥ 2 seriach, stała kolejność kolorów serii (var(--s1) … var(--s6)). */
DF.chart = (function () {
  const u = DF.u;
  const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)'];
  const SEQ = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];

  function setup(el, h, draw) {
    el.classList.add('chart');
    el.style.position = 'relative';
    const run = () => {
      const w = Math.max(240, el.clientWidth);
      el.innerHTML = '';
      draw(w, h);
    };
    run();
    if (el._ro) el._ro.disconnect();
    let last = el.clientWidth;
    el._ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - last) > 4) { last = el.clientWidth; run(); } });
    el._ro.observe(el);
  }
  function tip(el) {
    let t = el.querySelector('.ctip');
    if (!t) { t = document.createElement('div'); t.className = 'ctip'; el.appendChild(t); }
    return {
      show(html, x, y) {
        t.innerHTML = html; t.style.display = 'block';
        const w = t.offsetWidth, W = el.clientWidth;
        t.style.left = Math.min(Math.max(0, x - w / 2), W - w) + 'px';
        t.style.top = Math.max(0, y - t.offsetHeight - 12) + 'px';
      },
      hide() { t.style.display = 'none'; }
    };
  }
  const niceMax = v => {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  };
  const short = v => v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' mln' : v >= 1e3 ? Math.round(v / 1e3) + ' tys.' : u.num(v);
  const svgEl = (w, h) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', w); s.setAttribute('height', h); return s; };
  function legend(el, items) {
    const d = document.createElement('div');
    d.className = 'clegend';
    d.innerHTML = items.map(i => `<span><i style="background:${i.color}"></i>${u.esc(i.name)}</span>`).join('');
    el.appendChild(d);
  }
  function grid(max, x0, x1, y0, y1, fmtAxis) {
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const y = y1 - (y1 - y0) * i / 4;
      g += `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="var(--line)" ${i ? 'stroke-dasharray="2 4"' : ''}/>`;
      g += `<text x="${x0 - 8}" y="${y + 4}" text-anchor="end" class="ax">${(fmtAxis || short)(max * i / 4)}</text>`;
    }
    return g;
  }

  /** Wykres liniowy / warstwowy z kursorem. series: [{name, values, color?}] */
  function line(el, o) {
    setup(el, o.height || 260, (W, H) => {
      const series = o.series.map((s, i) => Object.assign({ color: SERIES[i] }, s));
      const n = o.labels.length;
      const max = niceMax(Math.max(...series.flatMap(s => s.values)) * 1.05);
      const L = 52, R = 12, T = 12, B = 28;
      const x = i => L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1));
      const y = v => T + (H - T - B) * (1 - v / max);
      const s = svgEl(W, H);
      let h = grid(max, L, W - R, T, H - B, o.axisFmt);
      const step = Math.max(1, Math.ceil(n / Math.floor((W - L) / 70)));
      o.labels.forEach((lab, i) => { if (i % step === 0) h += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="ax">${u.esc(lab)}</text>`; });
      series.forEach((sr, si) => {
        const pts = sr.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
        if (o.area && si === 0) h += `<path d="M${x(0)},${y(0)} L${pts.join(' L')} L${x(n - 1)},${y(0)}Z" fill="${sr.color}" opacity=".10"/>`;
        h += `<polyline points="${pts.join(' ')}" fill="none" stroke="${sr.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${sr.dash ? 'stroke-dasharray="5 5"' : ''}/>`;
      });
      h += `<line class="xh" y1="${T}" y2="${H - B}" stroke="var(--mid)" stroke-width="1" opacity="0"/>`;
      series.forEach((sr, si) => { h += `<circle class="dt" data-s="${si}" r="4.5" fill="${sr.color}" stroke="#fff" stroke-width="2" opacity="0"/>`; });
      h += `<rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent" class="hit"/>`;
      s.innerHTML = h;
      el.appendChild(s);
      if (series.length > 1) legend(el, series);
      const t = tip(el);
      const hit = s.querySelector('.hit'), xh = s.querySelector('.xh');
      hit.addEventListener('mousemove', e => {
        const r = s.getBoundingClientRect();
        const px = (e.clientX - r.left) * W / r.width;
        const i = Math.max(0, Math.min(n - 1, Math.round((px - L) / (W - L - R) * (n - 1))));
        xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.setAttribute('opacity', '.35');
        s.querySelectorAll('.dt').forEach(c => { const sr = series[+c.dataset.s]; c.setAttribute('cx', x(i)); c.setAttribute('cy', y(sr.values[i])); c.setAttribute('opacity', 1); });
        t.show(`<b>${u.esc(o.tipLabels ? o.tipLabels[i] : o.labels[i])}</b>` + series.map(sr => `<div><i style="background:${sr.color}"></i>${u.esc(sr.name)}<b>${(o.fmt || u.num)(sr.values[i])}</b></div>`).join(''), x(i) * r.width / W, Math.min(...series.map(sr => y(sr.values[i]))) * r.height / H);
      });
      hit.addEventListener('mouseleave', () => { t.hide(); xh.setAttribute('opacity', 0); s.querySelectorAll('.dt').forEach(c => c.setAttribute('opacity', 0)); });
    });
  }

  /** Słupki pionowe. items: [{label, value, tip?}] */
  function bars(el, o) {
    setup(el, o.height || 240, (W, H) => {
      const items = o.items, n = items.length;
      const max = niceMax(Math.max(...items.map(i => i.value)) * 1.05);
      const L = 52, R = 8, T = 12, B = 28;
      const bw = (W - L - R) / n;
      const barW = Math.max(4, Math.min(42, bw * 0.62));
      const y = v => T + (H - T - B) * (1 - v / max);
      const s = svgEl(W, H);
      let h = grid(max, L, W - R, T, H - B, o.axisFmt);
      const step = Math.max(1, Math.ceil(n / Math.floor((W - L) / 56)));
      items.forEach((it, i) => {
        const cx = L + bw * i + bw / 2, top = y(it.value), base = H - B;
        const r = Math.min(4, barW / 2, base - top);
        h += `<path d="M${cx - barW / 2},${base} V${top + r} q0,-${r} ${r},-${r} H${cx + barW / 2 - r} q${r},0 ${r},${r} V${base}Z" fill="${it.color || o.color || 'var(--s1)'}" class="bar"/>`;
        h += `<rect x="${L + bw * i}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent" data-i="${i}" class="hit"/>`;
        if (i % step === 0) h += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax">${u.esc(it.label)}</text>`;
      });
      s.innerHTML = h;
      el.appendChild(s);
      const t = tip(el);
      s.querySelectorAll('.hit').forEach(r => {
        r.addEventListener('mousemove', () => {
          const it = items[+r.dataset.i]; const bb = s.getBoundingClientRect();
          s.querySelectorAll('.bar').forEach((b, j) => b.style.opacity = j === +r.dataset.i ? 1 : .55);
          t.show(`<b>${u.esc(it.tip || it.label)}</b><div>${(o.fmt || u.num)(it.value)}</div>`, (L + bw * +r.dataset.i + bw / 2) * bb.width / W, y(it.value) * bb.height / H);
        });
        r.addEventListener('mouseleave', () => { t.hide(); s.querySelectorAll('.bar').forEach(b => b.style.opacity = 1); });
      });
    });
  }

  /** Słupki poziome z etykietami (rankingi, lejki). items: [{label, value, sub?}] */
  function hbars(el, o) {
    el.classList.add('chart');
    const max = Math.max(...o.items.map(i => i.value)) || 1;
    el.innerHTML = `<div class="hbars">${o.items.map((it, i) => `<div class="hb" title="${u.esc(it.label)}: ${u.esc((o.fmt || u.num)(it.value))}">
      <div class="hb-l"><span>${u.esc(it.label)}</span><b>${(o.fmt || u.num)(it.value)}${it.sub ? ` <small>${u.esc(it.sub)}</small>` : ''}</b></div>
      <div class="hb-t"><i style="width:${Math.max(1.5, it.value / max * 100)}%;background:${o.ordinal ? SEQ[Math.min(SEQ.length - 1, 2 + Math.round(i * 4 / Math.max(1, o.items.length - 1)))] : (it.color || o.color || 'var(--s1)')}"></i></div></div>`).join('')}</div>`;
  }

  /** Pierścień udziałów z legendą. items: [{label, value, color?}] */
  function donut(el, o) {
    el.classList.add('chart');
    const items = o.items.map((it, i) => Object.assign({ color: SERIES[i] }, it));
    const tot = items.reduce((a, i) => a + i.value, 0) || 1;
    const R = 70, r = 48, C = 90;
    let a0 = -Math.PI / 2, paths = '';
    items.forEach((it, i) => {
      const a1 = a0 + it.value / tot * Math.PI * 2;
      const gap = items.length > 1 ? 0.02 : 0;
      const s0 = a0 + gap / 2, s1 = Math.max(s0, a1 - gap / 2);
      const large = s1 - s0 > Math.PI ? 1 : 0;
      const p = (rad, a) => `${C + rad * Math.cos(a)},${C + rad * Math.sin(a)}`;
      paths += `<path d="M${p(R, s0)} A${R},${R} 0 ${large} 1 ${p(R, s1)} L${p(r, s1)} A${r},${r} 0 ${large} 0 ${p(r, s0)}Z" fill="${it.color}" data-i="${i}" class="seg"/>`;
      a0 = a1;
    });
    el.innerHTML = `<div class="donut"><svg viewBox="0 0 180 180" width="180" height="180">${paths}<text x="90" y="86" text-anchor="middle" class="dc-v">${u.esc(o.center || u.num(tot))}</text><text x="90" y="106" text-anchor="middle" class="ax">${u.esc(o.centerLabel || 'razem')}</text></svg>
      <div class="dlegend">${items.map(it => `<div><i style="background:${it.color}"></i><span>${u.esc(it.label)}</span><b>${(o.fmt || u.num)(it.value)}</b><small>${u.pct(it.value / tot, 0)}</small></div>`).join('')}</div></div>`;
    const t = tip(el);
    el.querySelectorAll('.seg').forEach(sg => {
      sg.addEventListener('mousemove', e => { const it = items[+sg.dataset.i]; const r0 = el.getBoundingClientRect(); t.show(`<b>${u.esc(it.label)}</b><div>${(o.fmt || u.num)(it.value)} · ${u.pct(it.value / tot)}</div>`, e.clientX - r0.left, e.clientY - r0.top); });
      sg.addEventListener('mouseleave', () => t.hide());
    });
  }

  /** Mapa ciepła (np. dzień tygodnia × godzina). values[r][c] */
  function heat(el, o) {
    el.classList.add('chart');
    const max = Math.max(1, ...o.values.flat());
    el.innerHTML = `<div class="heat" style="grid-template-columns:44px repeat(${o.cols.length},1fr)">
      <span></span>${o.cols.map((c, i) => `<span class="hx">${i % 2 ? '' : u.esc(c)}</span>`).join('')}
      ${o.rows.map((r, ri) => `<span class="hy">${u.esc(r)}</span>${o.values[ri].map((v, ci) => `<i style="background:${v ? SEQ[Math.min(SEQ.length - 1, Math.floor(v / max * (SEQ.length - 0.01)))] : 'var(--chip)'}" data-t="${u.esc(r + ', ' + o.cols[ci] + ': ' + (o.fmt || u.num)(v))}"></i>`).join('')}`).join('')}
    </div><div class="heat-scale"><span>mniej</span>${SEQ.map(c => `<i style="background:${c}"></i>`).join('')}<span>więcej</span></div>`;
    const t = tip(el);
    el.querySelectorAll('.heat i').forEach(c => {
      c.addEventListener('mouseenter', () => { const r0 = el.getBoundingClientRect(), r1 = c.getBoundingClientRect(); t.show(u.esc(c.dataset.t), r1.left - r0.left + r1.width / 2, r1.top - r0.top); });
      c.addEventListener('mouseleave', () => t.hide());
    });
  }

  function spark(values, color) {
    const W = 110, H = 34, max = Math.max(...values) || 1, min = Math.min(...values);
    const pts = values.map((v, i) => `${(i / (values.length - 1) * W).toFixed(1)},${(H - 3 - (v - min) / (max - min || 1) * (H - 6)).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="spark" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color || 'var(--s1)'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }

  return { line, bars, hbars, donut, heat, spark, SERIES };
})();
