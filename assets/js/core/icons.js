/* D-Forge · ikony i rendery produktów (SVG).
   Rendery 3D: i-bolt, i-sock, i-rod, i-screw, i-drill, i-chain, i-nut, i-washer, i-kit, i-logo.
   Ikony interfejsu: u-* (rysowane linią 1.8 px, kolor = currentColor). */
(function () {
const thread=(x0,x1,y0,y1,step=7)=>{let s='';for(let x=x0-12;x<x1;x+=step)s+=`<path d="M${x} ${y0} L${x+11} ${y1}" stroke="#5a636d" stroke-width="2.3" opacity=".5"/><path d="M${x+3} ${y0} L${x+14} ${y1}" stroke="#fff" stroke-width="1.3" opacity=".8"/>`;return s};
const teeth=(x0,x1,y,dir,step=7)=>{let d=`M${x0} ${y}`;for(let x=x0;x<x1;x+=step)d+=` L${x+step/2} ${y+dir*3.2} L${x+step} ${y}`;return d};
const D=`<defs>
<linearGradient id="cyl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#848d98"/><stop offset=".1" stop-color="#dfe4e9"/><stop offset=".28" stop-color="#ffffff"/><stop offset=".45" stop-color="#cfd5dc"/><stop offset=".7" stop-color="#7c8590"/><stop offset=".86" stop-color="#a7afb8"/><stop offset="1" stop-color="#58616b"/></linearGradient>
<linearGradient id="cylD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3038"/><stop offset=".3" stop-color="#6b737d"/><stop offset=".5" stop-color="#2f363e"/><stop offset="1" stop-color="#14181d"/></linearGradient>
<linearGradient id="hT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#b9c1c9"/></linearGradient>
<linearGradient id="hM" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9d0d7"/><stop offset=".35" stop-color="#ffffff"/><stop offset=".7" stop-color="#dde2e7"/><stop offset="1" stop-color="#a3acb5"/></linearGradient>
<linearGradient id="hB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a939d"/><stop offset="1" stop-color="#535c66"/></linearGradient>
<radialGradient id="cap" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#e9edf1"/><stop offset="1" stop-color="#7f8892"/></radialGradient>
<linearGradient id="nT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#dde2e7"/><stop offset="1" stop-color="#b3bbc4"/></linearGradient>
<linearGradient id="nL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f98a2"/><stop offset="1" stop-color="#b9c0c8"/></linearGradient>
<linearGradient id="nF" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dfe3e8"/><stop offset=".4" stop-color="#f7f9fa"/><stop offset="1" stop-color="#9ca5ae"/></linearGradient>
<linearGradient id="nR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a838d"/><stop offset="1" stop-color="#4d5660"/></linearGradient>
<linearGradient id="hole" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b434c"/><stop offset=".55" stop-color="#6c747e"/><stop offset="1" stop-color="#6c747e" stop-opacity="0"/></linearGradient>
<radialGradient id="wT" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#d3d9df"/><stop offset="1" stop-color="#8e97a1"/></radialGradient>
<filter id="blur"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<symbol id="i-bolt" viewBox="0 0 420 170"><ellipse cx="215" cy="150" rx="190" ry="9" fill="#0d1117" opacity=".16" filter="url(#blur)"/>
 <path d="M26 22 H86 L94 31 V48 H18 V31Z" fill="url(#hT)"/><rect x="18" y="48" width="76" height="64" fill="url(#hM)"/><path d="M18 112 H94 V129 L86 138 H26 L18 129Z" fill="url(#hB)"/>
 <path d="M18 48 H94 M18 112 H94" stroke="#fff" stroke-width="1.2" opacity=".7"/>
 <rect x="94" y="38" width="9" height="84" rx="3" fill="url(#cyl)"/>
 <rect x="103" y="58" width="290" height="44" fill="url(#cyl)"/>
 <clipPath id="cb"><rect x="190" y="58" width="203" height="44"/></clipPath><g clip-path="url(#cb)">${thread(190,393,58,102)}</g>
 <path d="${teeth(190,392,58,-1)}" fill="none" stroke="#c6ccd3" stroke-width="1.6"/><path d="${teeth(190,392,102,1)}" fill="none" stroke="#6e7782" stroke-width="1.6"/>
 <ellipse cx="393" cy="80" rx="7" ry="21" fill="url(#cap)"/></symbol>
<symbol id="i-sock" viewBox="0 0 420 170"><ellipse cx="215" cy="150" rx="190" ry="9" fill="#0d1117" opacity=".16" filter="url(#blur)"/>
 <rect x="30" y="30" width="72" height="100" rx="12" fill="url(#cyl)"/><ellipse cx="30" cy="80" rx="12" ry="50" fill="url(#cap)"/><path d="M24 70 l8-6 l8 6 v20 l-8 6 l-8-6z" fill="#3b434c" opacity=".75"/>
 <rect x="102" y="60" width="291" height="40" fill="url(#cyl)"/><clipPath id="cs"><rect x="200" y="60" width="193" height="40"/></clipPath><g clip-path="url(#cs)">${thread(200,393,60,100)}</g>
 <path d="${teeth(200,392,60,-1)}" fill="none" stroke="#c6ccd3" stroke-width="1.6"/><path d="${teeth(200,392,100,1)}" fill="none" stroke="#6e7782" stroke-width="1.6"/><ellipse cx="393" cy="80" rx="6" ry="19" fill="url(#cap)"/></symbol>
<symbol id="i-rod" viewBox="0 0 420 170"><ellipse cx="210" cy="132" rx="200" ry="8" fill="#0d1117" opacity=".16" filter="url(#blur)"/>
 <rect x="18" y="60" width="384" height="40" fill="url(#cyl)"/><clipPath id="cr"><rect x="18" y="60" width="384" height="40"/></clipPath><g clip-path="url(#cr)">${thread(18,402,60,100)}</g>
 <path d="${teeth(18,402,60,-1)}" fill="none" stroke="#c6ccd3" stroke-width="1.6"/><path d="${teeth(18,402,100,1)}" fill="none" stroke="#6e7782" stroke-width="1.6"/><ellipse cx="402" cy="80" rx="6" ry="20" fill="url(#cap)"/><ellipse cx="18" cy="80" rx="6" ry="20" fill="url(#cap)"/></symbol>
<symbol id="i-screw" viewBox="0 0 420 170"><ellipse cx="215" cy="146" rx="185" ry="8" fill="#0d1117" opacity=".16" filter="url(#blur)"/>
 <path d="M28 30 H40 L86 64 V96 L40 130 H28Z" fill="url(#cyl)"/><ellipse cx="28" cy="80" rx="10" ry="50" fill="url(#cap)"/><path d="M22 66 l6 8 l6-8 l0 10 l6 4 l-6 4 l0 10 l-6-8 l-6 8 l0-10 l-6-4 l6-4z" fill="#3b434c" opacity=".7"/>
 <path d="M86 64 H340 L404 80 L340 96 H86Z" fill="url(#cyl)"/>
 <path d="${(()=>{let d='M150 64';for(let x=150;x<390;x+=14){const t=Math.max(0,(x-340)/64);d+=` L${x+7} ${56+t*16} L${x+14} ${64+t*15}`}return d})()}" fill="#cfd5dc" stroke="#8c95a0" stroke-width="1.2"/>
 <path d="${(()=>{let d='M150 96';for(let x=150;x<390;x+=14){const t=Math.max(0,(x-340)/64);d+=` L${x+7} ${104-t*16} L${x+14} ${96-t*15}`}return d})()}" fill="#7a838e" stroke="#5c656f" stroke-width="1.2"/>
 <clipPath id="cw"><path d="M150 64 H340 L404 80 L340 96 H150Z"/></clipPath><g clip-path="url(#cw)">${thread(150,404,64,96,14)}</g></symbol>
<symbol id="i-drill" viewBox="0 0 420 170"><ellipse cx="210" cy="132" rx="195" ry="8" fill="#0d1117" opacity=".16" filter="url(#blur)"/>
 <rect x="18" y="62" width="160" height="36" fill="url(#cyl)"/><ellipse cx="18" cy="80" rx="6" ry="18" fill="url(#cap)"/>
 <path d="M178 62 H370 L404 80 L370 98 H178Z" fill="url(#cylD)"/><clipPath id="cd"><path d="M178 62 H370 L404 80 L370 98 H178Z"/></clipPath><g clip-path="url(#cd)">${Array.from({length:9},(_,i)=>`<path d="M${170+i*28} 62 q14 18 30 36" stroke="#9aa3ad" stroke-width="7" fill="none" opacity=".55"/>`).join('')}</g></symbol>
<symbol id="i-chain" viewBox="0 0 420 170"><ellipse cx="210" cy="140" rx="190" ry="8" fill="#0d1117" opacity=".16" filter="url(#blur)"/>
 <rect x="20" y="42" width="140" height="76" rx="38" fill="none" stroke="url(#cyl)" stroke-width="16"/><rect x="140" y="72" width="140" height="16" rx="8" fill="url(#cyl)"/><rect x="260" y="42" width="140" height="76" rx="38" fill="none" stroke="url(#cyl)" stroke-width="16"/></symbol>
<symbol id="i-nut" viewBox="0 0 200 170"><ellipse cx="100" cy="146" rx="84" ry="10" fill="#0d1117" opacity=".18" filter="url(#blur)"/>
 <path d="M182 62 L141 98.9 V138.9 L182 102Z" fill="url(#nR)"/><path d="M141 98.9 H59 V138.9 H141Z" fill="url(#nF)"/><path d="M59 98.9 L18 62 V102 L59 138.9Z" fill="url(#nL)"/>
 <path d="M182 62 L141 98.9 H59 L18 62 L59 25.1 H141Z" fill="url(#nT)"/><ellipse cx="100" cy="62" rx="74" ry="38" fill="#fff" opacity=".35"/>
 <ellipse cx="100" cy="62" rx="36" ry="19" fill="url(#hole)"/><path d="M64 62 a36 19 0 0 1 72 0" fill="none" stroke="#2c333b" stroke-width="2" stroke-dasharray="3 3" opacity=".6"/>
 <path d="M18 62 L59 98.9 H141 L182 62" fill="none" stroke="#fff" stroke-width="1.4" opacity=".8"/></symbol>
<symbol id="i-washer" viewBox="0 0 200 150"><ellipse cx="100" cy="128" rx="84" ry="9" fill="#0d1117" opacity=".16" filter="url(#blur)"/>
 <path d="M12 66 v10 a88 44 0 0 0 176 0 v-10" fill="#7d8691"/><ellipse cx="100" cy="66" rx="88" ry="44" fill="url(#wT)"/><ellipse cx="100" cy="66" rx="88" ry="44" fill="none" stroke="#fff" stroke-width="1.2" opacity=".7"/>
 <ellipse cx="100" cy="66" rx="34" ry="17" fill="url(#hole)"/><ellipse cx="100" cy="66" rx="34" ry="17" fill="none" stroke="#8e97a1" stroke-width="1.2"/></symbol>
<symbol id="i-kit" viewBox="0 0 420 260"><ellipse cx="210" cy="238" rx="180" ry="12" fill="#0d1117" opacity=".16" filter="url(#blur)"/>
 <rect x="40" y="20" width="340" height="210" rx="22" fill="#ffffff" fill-opacity=".55" stroke="#cfd5dc" stroke-width="2"/><rect x="40" y="20" width="340" height="22" rx="11" fill="#2346ff" opacity=".9"/><text x="58" y="36" font-family="Manrope" font-weight="800" font-size="12" fill="#fff">ZESTAW PV · A2 · ATEST 3.1</text>
 <use href="#i-bolt" x="56" y="48" width="230" height="93"/><use href="#i-bolt" x="56" y="112" width="230" height="93"/><use href="#i-nut" x="282" y="52" width="86" height="73"/><use href="#i-washer" x="282" y="136" width="86" height="64"/></symbol>
<symbol id="i-logo" viewBox="0 0 40 40"><path d="M20 2 l16 9 v18 l-16 9 l-16 -9 v-18z" fill="var(--lg1,#0d1117)"/><path d="M14 12 h6.5 q8.5 0 8.5 8 q0 8 -8.5 8 h-6.5z" fill="none" stroke="var(--lg2,#fff)" stroke-width="3.6"/><circle cx="29" cy="9" r="3.5" fill="#2346ff"/></symbol>
<symbol id="u-cart" viewBox="0 0 24 24"><path d="M3 4h2l2.2 11h10.6L20 7H6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="19.5" r="1.5" fill="currentColor"/><circle cx="17" cy="19.5" r="1.5" fill="currentColor"/></symbol>
<symbol id="u-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
<symbol id="u-home" viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
<symbol id="u-grid" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="3" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="14" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="14" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
<symbol id="u-doc" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
<symbol id="u-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".12"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>`;
  // Ikony interfejsu – ścieżki w siatce 24×24
  const U = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    truck: '<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chart: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3 2.2 3.5 5"/>',
    building: '<path d="M4 21V5l8-2v18M12 8h8v13M2 21h20M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2"/>',
    msg: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    chevd: '<path d="M6 9l6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M4 20h16"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7M3 11v4c0 1.7 2.7 3 6 3 1.2 0 2.3-.2 3.2-.5"/><circle cx="17" cy="16" r="4.5"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
    invoice: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    factory: '<path d="M3 21V10l6 4v-4l6 4V4h6v17z"/><path d="M7 17h2M12 17h2M17 17h2"/>',
    hammer: '<path d="M14 4l6 6-3 3-6-6zM11 7l-8 8 3 3 8-8"/>',
    anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 12H3a9 9 0 0 0 18 0h-2M8 11h8"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    cart: '<path d="M3 4h2l2.2 11h10.6L20 7H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    home: '<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    doc: '<path d="M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
    print: '<path d="M6 9V3h12v6M6 18H3v-8h18v8h-3M6 14h12v7H6z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    send: '<path d="M21 3L3 11l7 3 3 7z"/><path d="M10 14l11-11"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    star2: '<path d="M12 3v18M3 12h18"/>'
  };
  let ui = '';
  for (const k in U) ui += '<symbol id="ic-' + k + '" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + U[k] + '</g></symbol>';
  const host = document.createElement('div');
  host.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + D + ui + '</svg>';
  document.body.prepend(host.firstChild);
})();
