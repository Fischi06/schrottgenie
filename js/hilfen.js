/* Schrottgenie: Zahlen, Icons, sanftes Aktualisieren der Oberfläche und Vorschaubilder */
'use strict';

/* ---------- Zahlen ---------- */
const Zahl = (() => {
  const DE = ['', 'Tsd.', 'Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trrd.', 'Quad.', 'Qrd.'], EN = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  const de = () => Sprache !== 'en', komma = s => de() ? s.replace('.', ',') : s;
  const endung = e => e < DE.length ? (de() ? DE : EN)[e] : String.fromCharCode(97 + Math.floor((e - DE.length) / 26) % 26, 97 + (e - DE.length) % 26);
  const gruppe = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, de() ? '.' : ',');
  function kurz(x, klein = 0) {          // drei gültige Stellen, darunter ausgeschrieben
    if (!isFinite(x)) return '∞'; const a = Math.abs(x), v = x < 0 ? '−' : ''; if (a < 1e-9) return '0';
    if (a < 9999.5) { const n = a < 10 ? 2 : a < 100 ? 1 : 0, s = a.toFixed(Math.min(n, klein)); return v + (a >= 1000 ? gruppe(Math.round(a)) : komma(s)); }
    let e = Math.floor(Math.log10(a) / 3), w = a / Math.pow(1000, e); if (w >= 999.5) { e++; w /= 1000; }
    return v + komma(w.toFixed(w < 9.995 ? 2 : w < 99.95 ? 1 : 0)) + '\u00a0' + endung(e);
  }
  const zahl = x => kurz(x, 1), geld = (x, klein = Math.abs(x) < 10 ? 2 : 0) => de() ? kurz(x, klein) + '\u00a0€' : (x < 0 ? '−€' : '€') + kurz(Math.abs(x), klein), plus = x => (x > 0 ? '+' : '') + geld(x);
  function kg(x, m) {                     // Menge in der passenden Einheit
    const M = m && Daten.MATERIAL[m]; if (M && M.stk) return kurz(x) + (de() ? '\u00a0Stk.' : '\u00a0pcs'); if (M && M.gramm) x /= 1000;
    if (Math.abs(x) < .9995) return kurz(x * 1000, 0) + '\u00a0g'; if (Math.abs(x) < 999.5) return kurz(x, Math.abs(x) < 10 ? 1 : 0) + '\u00a0kg'; return kurz(x / 1000, 2) + '\u00a0t';
  }
  const rate = kgs => kg(kgs * 60) + '/min';
  const zeit = s => { s = Math.max(0, Math.round(s)); if (s >= 86400) return Math.floor(s / 86400) + (de() ? ' T ' : ' d ') + Math.floor(s % 86400 / 3600) + ' h'; if (s >= 3600) return Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min'; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const proz = (x, n = 0) => komma((x * 100).toFixed(n)) + (de() ? '\u00a0%' : '%'), vz = (x, n = 0) => (x > 0 ? '+' : x < 0 ? '−' : '±') + proz(Math.abs(x), n);
  const kurs = p => komma(p.toFixed(p < 100 ? 2 : 1));
  return { kurz, zahl, geld, plus, kg, rate, zeit, proz, vz, kurs };
})();

const sauber = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- Icons: 24er Raster, Striche in Textfarbe ---------- */
const IK = {
  leute: 'M9 11a3.4 3.4 0 1 0 0-6.8A3.4 3.4 0 0 0 9 11zM2.8 20c0-3.6 2.7-6 6.2-6s6.2 2.4 6.2 6M15.6 4.6a3.3 3.3 0 0 1 0 6.1M17.6 14.4c2.2.8 3.6 2.8 3.6 5.6', schild: 'M12 3l7.5 2.6v5.6c0 4.6-3 8-7.5 9.8-4.5-1.8-7.5-5.2-7.5-9.8V5.6zM8.6 12l2.5 2.5 4.4-4.7', auge: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z',
  kopie: 'M9 9h11v11H9zM5 15H4V4h11v1', stift: 'M4 20l1-4.4L16.4 4.2l3.4 3.4L8.4 19zM14 6.6l3.4 3.4', krone: 'M4 18h16M4 15l-1-8 5 3.6L12 5l4 5.6L21 7l-1 8z',
  menu: 'M4 7h16M4 12h16M4 17h16', zurueck: 'M19 12H5M11 6l-6 6 6 6', x: 'M6 6l12 12M18 6L6 18', haken: 'M5 12.5l4.5 4.5L19 7', rechts: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14',
  hoch: 'M12 19V6M6 11l6-6 6 6', runter: 'M12 5v13M6 13l6 6 6-6', gleich: 'M5 12h14', drehen: 'M20 11a8 8 0 1 0-2.3 6.2M20 5v6h-6', info: 'M12 11v6M12 7.4v.1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  ausbau: 'M6 14l6-6 6 6M6 20l6-6 6 6M12 3v2', einkauf: 'M3 5h2.6l2.2 10h9.4l2.3-7H7M9.5 20.2v.1M16.5 20.2v.1', werkbank: 'M3 10h18v3H3zM5 13v8M19 13v8M8 10V5h5l3 2.5L13 10', handel: 'M12 4v16M7 20h10M4 8h16M4 8l-2 6h5zM20 8l-3 6h5zM12 4v.1', firma: 'M3 21V10l6 4v-4l6 4V5l6-2v18zM7 17v.1M12 17v.1M17 17v.1M17 12v.1',
  handy: 'M7 2.5h10v19H7zM10 18.6h4M9.8 13V9.5M12 12V7M14.2 11V8', kaffee: 'M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10.5h2a2.5 2.5 0 0 1 0 5h-2M8 3v2.5M12 3v2.5', stern: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z', schloss: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', uhr: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2', kiste: 'M3 8l9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9', ton: 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', stumm: 'M4 9v6h4l5 4V5L8 9zM17 9.5l4.5 5M21.5 9.5l-4.5 5',
  hammer: 'M13 4l6 6-3 3-6-6zM11.5 8.5L4 16l3 3 7.5-7.5M12 21h9', zettel: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM8.5 8h7M8.5 12h7', vertrag: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12.5h7M9 16.5h4', lager: 'M3 21V9l9-5 9 5v12M7 21v-8h10v8M7 17h10', laster: 'M2 6h12v10H2zM14 9h4.5l3.5 3.5V16h-8M6.5 18.7v.1M17.5 18.7v.1M4.5 18.5a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM15.5 18.5a2 2 0 1 0 4 0 2 2 0 0 0-4 0z', kran: 'M6 21V4h12M6 8l4-4M14 4v6M12 13a2 2 0 1 0 4 0c0-1.6-2-1.6-2-3M3 21h7', roboter: 'M5 9h14v9H5zM12 9V5.5M12 4v.1M9 13.2v.1M15 13.2v.1M8 21v-3M16 21v-3', ofen: 'M5 21V9l3-4h8l3 4v12zM9 21v-6h6v6M8 9h8',
  teilen: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8',
  abbau: 'M20.6 7.4a5 5 0 0 1-6.700 5L7.200 19.100a2.100 2.100 0 0 1-3-3l6.700-6.700a5 5 0 0 1 5.700-6.500l-2.900 3 .500 2.500 2.500.500z',
  bewegen: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', tauschen: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4', teile: 'M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4', bank: 'M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18', museum: 'M4 20h16M6 20v-3h12v3M9 17c-1-2-2-3-2-6a5 5 0 0 1 10 0c0 3-1 4-2 6', rakete: 'M12 2.5c3.5 3 4.5 6.5 4.5 10l-1.5 4h-6l-1.5-4c0-3.5 1-7 4.5-10zM12 9.2v.1M7.5 13L4 17v3l4-2M16.5 13l3.5 4v3l-4-2M12 18.5V22', karten: 'M4 6l9-2 3 14-9 2zM15.5 6H20v13h-3.5', pokal: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.4 5M17 6h3c0 3-1 5-3.4 5M12 15v4M8 20h8', bilanz: 'M4 20h16M6.5 20v-6M11 20V8M15.5 20v-9M20 20V5',
  sonne: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4', wolken: 'M7 18a4.5 4.5 0 0 1-.5-9A5.5 5.5 0 0 1 17 8.2 4.9 4.9 0 0 1 17 18z', regen: 'M7 14a4 4 0 0 1-.4-8A5 5 0 0 1 16.4 5 4.5 4.5 0 0 1 17 14M8 17l-1 3M12 17l-1 3M16 17l-1 3', hitze: 'M12 13V5a2 2 0 0 1 4 0v8a4.5 4.5 0 1 1-4 0zM4 7h4M4 11h4M4 15h3', sturm: 'M7 13a4 4 0 0 1-.4-8A5 5 0 0 1 16.4 4 4.5 4.5 0 0 1 17 13M12.5 11L9 17h4l-2 5', sandsturm: 'M3 8h11a2.8 2.8 0 1 0-2.7-3.6M3 12h15a2.8 2.8 0 1 1-2.7 3.6M3 16h7a2.6 2.6 0 1 1-2.5 3.4', sonnenwind: 'M9 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0M12 7c3-2 5 1 9-1M13 12c3-2 5 1 9-1M12 17c3-2 5 1 9-1', meteore: 'M14 14a4 4 0 1 0 0 .1M16.5 8.5L22 3M11 7l4-4M18.5 13l3-3', klar: 'M2 8c3-3 5 3 10 0s7 3 10 0M2 13c3-3 5 3 10 0s7 3 10 0M2 18c3-3 5 3 10 0s7 3 10 0', stroemung: 'M2 7h13l-3-3M15 7l-3 3M8 13h13l-3-3M21 13l-3 3M3 19h10l-3-3M13 19l-3 3', leuchten: 'M12 4v3M12 17v3M4 12h3M17 12h3M7 7l1.6 1.6M15.4 15.4L17 17M17 7l-1.6 1.6M8.6 15.4L7 17M12 13v-.1', mond: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z', fest: 'M4 4c5 5 11 5 16 0M6.5 6l1.5 5 2.6-3.6M11 7.6L12.6 13 15 7.4M16.5 6.4L18 11l2-6M5 20h14M8 20l1-4h6l1 4', feuer: 'M12 3c1 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.4 1.4-3.6 2-5.4 1.4.7 2 1.5 2.3 2.6C12.3 9 12.4 6 12 3z', hand: 'M8 12V5.5a1.6 1.6 0 0 1 3.2 0V11M11.2 10V4.2a1.6 1.6 0 0 1 3.2 0V11M14.4 11V6a1.6 1.6 0 0 1 3.2 0v8.500a6.500 6.500 0 0 1-6.500 6.500c-3 0-4.400-1.500-6-4.300L3.200 13.200a1.600 1.600 0 0 1 2.700-1.600L8 14', zahnrad: 'M12 15.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400zM12 2.800v3M12 18.200v3M2.800 12h3M18.200 12h3M5.500 5.500l2.100 2.100M16.400 16.400l2.100 2.100M5.500 18.500l2.100-2.100M16.400 7.600l2.100-2.100', zwerg: 'M12 2.500L7.500 10h9zM8 10v2.500a4 4 0 0 0 8 0V10M7 21c0-4 2-5 5-5s5 1 5 5z', trend: 'M3 7l6 6 4-4 8 8M21 11v6h-6', trendhoch: 'M3 17l6-6 4 4 8-8M21 13V7h-6', noten: 'M9 18V5l11-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM20 15a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  MOTOR: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 12l3-3M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21', ENERGIE: 'M3 7h16v10H3zM19 10.500h2v3h-2M12 8.500L9 12.500h3.500L11 15.500', ARM: 'M12 3v7M8 13.500a4 4 0 1 0 5.500-3.700L12 9M9 3h6', HITZE: 'M12 3c1 4 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.400 1.400-3.600 2-5.400 1.400.7 2 1.500 2.300 2.600C12.300 9 12.400 6 12 3z', BEHAELTER: 'M6 5c0-1.200 12-1.200 12 0v14c0 1.200-12 1.200-12 0zM6 5c0 1.200 12 1.200 12 0M6 10c0 1.200 12 1.200 12 0M6 15c0 1.200 12 1.200 12 0', DRUCK: 'M12 3v8M8.500 7.500L12 11l3.500-3.500M4 14h16M4 18h16M7 21h10', RAEDER: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v6M12 15v6M3 12h6M15 12h6', SENSOR: 'M2.500 12C5 7.500 8.500 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-6 6.500-9.500 6.500S5 16.500 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', SAUGER: 'M12 12a2 2 0 1 1 2 2c-3 0-5-1.600-5-4.200C9 6.600 11.600 5 14.500 5 18.500 5 21 8 21 12s-3.500 8-9 8S3 16.500 3 12', MAGNET: 'M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0zM5 8h4M15 8h4', ELEKTRONIK: 'M7 7h10v10H7zM10 7V3.500M14 7V3.500M10 20.500V17M14 20.500V17M7 10H3.500M7 14H3.500M20.500 10H17M20.500 14H17', KLINGE: 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 3l2 3.500 4-1-.5 4L21 12l-3.500 2.500.5 4-4-1L12 21l-2-3.500-4 1 .5-4L3 12l3.500-2.500-.5-4 4 1z',
};
const ik = (n, k = '') => `<svg class="ik ${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[n] || IK.info}"/></svg>`;

/* ---------- Oberfläche angleichen, ohne Knöpfe unter dem Finger auszutauschen ---------- */
const Angleich = (() => {
  const vorlage = document.createElement('template');
  const key = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
  function gleich(a, b) {
    if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.nodeType !== 1) return;
    if (b.hasAttribute('data-fest')) { for (const t of b.attributes) if (t.name.startsWith('data-') || t.name === 'class') a.setAttribute(t.name, t.value); return; }   // Leinwände behalten ihr Bild
    for (const t of [...a.attributes]) if (!b.hasAttribute(t.name) && t.name !== 'data-jetzt') a.removeAttribute(t.name);
    for (const t of b.attributes) if (a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value);
    if (a.tagName === 'INPUT') { if (a !== document.activeElement && b.hasAttribute('value') && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value'); a.checked = b.hasAttribute('checked'); return; }
    kinder(a, b);
  }
  function kinder(a, b) {
    let x = a.firstChild; const neu = [...b.childNodes];
    for (const n of neu) {
      const k = key(n); let t = x;
      if (k) { t = x && key(x) === k ? x : null; if (!t) { for (let s = x; s; s = s.nextSibling) if (key(s) === k) { t = s; break; } if (t) a.insertBefore(t, x); } } else if (t && key(t)) t = null;
      if (t && t.nodeType === n.nodeType && t.nodeName === n.nodeName) { if (t === x) x = x.nextSibling; gleich(t, n); }
      else a.insertBefore(document.importNode(n, true), x);
    }
    while (x) { const w = x.nextSibling; a.removeChild(x); x = w; }
  }
  return (el, html) => { if (el._html === html) return false; el._html = html; vorlage.innerHTML = html; kinder(el, vorlage.content); return true; };
})();

/* ---------- Vorschaubilder: kleine 3D-Aufnahmen aus einem zweiten Zeichner ---------- */
const Bild = (() => {
  const LEER = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', N = 168, G = 640, fertig = {}, offen = [], wunsch = {}; let seit = 0, ren, szene, kam, klein, kx, liveK = null, liveO = null, sonne;
  const BLICK = { turbine: -.8, nachbrenner: -.7, ionen: -.8, foehn: .5, solar: .5, bordcomputer: .35, kamera: .5, staplermast: .9, rotorblatt: .3, sportwagen: .85 };
  const tot = () => !!ren && ren.getContext().isContextLost(), warte = () => tot() && performance.now() - seit < 3000;     // iOS verwirft auch diese Zeichenfläche manchmal, dann kommt eine neue
  function los() {
    if (ren && !tot()) return; if (ren) { liveK = liveO = null; ren.dispose(); } seit = performance.now(); const c = document.createElement('canvas'); ren = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.setSize(G, G, false); ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = .9; ren.autoClear = false; ren.setScissorTest(true);
    szene = new THREE.Scene(); szene.environment = Modelle.umgebung(ren); sonne = new THREE.DirectionalLight('#fff3df', 2.3); sonne.position.set(3, 6, 4); szene.add(sonne, new THREE.HemisphereLight('#dbe9f5', '#8a7a66', .8)); kam = new THREE.PerspectiveCamera(24, 1, .1, 90); klein = document.createElement('canvas'); klein.width = klein.height = N; kx = klein.getContext('2d');
  }
  const kiste = new THREE.Box3(), m = new THREE.Vector3(), g = new THREE.Vector3();
  function richte(o, a, h, w, ho, nah = 1) { kiste.setFromObject(o); kiste.getCenter(m); kiste.getSize(g); const r = g.length() / 2, d = r / Math.sin(12 * Math.PI / 180) * .9 * nah * Math.max(1, ho / w); kam.aspect = w / ho; kam.updateProjectionMatrix(); kam.position.set(m.x + Math.sin(a) * Math.cos(h) * d, m.y + Math.sin(h) * d, m.z + Math.cos(a) * Math.cos(h) * d); kam.lookAt(m); }
  function male(o, w, h) { ren.setViewport(0, 0, w, h); ren.setScissor(0, 0, w, h); ren.setClearColor(0, 0); ren.clear(); szene.add(o); ren.render(szene, kam); szene.remove(o); }
  const weg = o => o.traverse(k => { if (k.geometry) k.geometry.dispose(); });
  const hf = (() => { let s = 5; const z = () => (s = s * 16807 % 2147483647) / 2147483647; return Array.from({ length: 40 }, () => [z(), z(), z(), z() * 6, z() * 6, z() * 6, z()]); })();
  function material(id) {
    const f = Daten.MATERIAL[id].f; if (id === 'zwerg') return Modelle.zwerg(1);
    return Modelle.grp(b => {
      if (id === 'helium') { b.z(.3, .9, 0, .55, 0, f, 'l'); b.k(.3, 0, 1, 0, f, 'l', { halb: 1 }); b.z(.09, .16, 0, 1.36, 0, '#e2b33c', 'm'); b.z(.31, .14, 0, .5, 0, '#ecebe4', 'l'); return; }
      if (id === 'stahlballen') { for (const [x, y, z] of [[-.35, .3, 0], [.37, .3, .05], [0, .88, 0]]) { b.q(.66, .56, .6, x, y, z, f, 'r'); for (const s of [-.16, .16]) b.q(.05, .58, .62, x + s, y, z, '#343a40', 'm'); } return; }
      if (['alubarren', 'kupferbarren', 'edelmetall', 'titanbarren'].includes(id)) { for (const [x, y, z] of [[-.36, .12, 0], [0, .12, 0], [.36, .12, 0], [-.18, .37, 0], [.18, .37, 0], [0, .62, 0]]) b.p([[-.17, 0], [.17, 0], [.13, .23], [-.13, .23]], .84, x, y - .1, z, f, 'm', { f: .02 }); return; }
      if (id === 'granulat' || id === 'mondstaub') { b.k(.72, 0, 0, 0, f, 'g', { y: .7, halb: 1 }); for (const p of hf) b.k(.07 + p[6] * .06, Math.sin(p[3]) * (.2 + p[0] * .62), .06 + (1 - p[0]) * .46, Math.cos(p[3]) * (.2 + p[0] * .62), f, 'l', { n: 6 }); return; }
      for (const p of hf.slice(0, 26)) { const h = p[1] * p[1]; b.q(.18 + p[6] * .3, .1 + p[0] * .14, .2 + p[2] * .24, (p[0] - .5) * 1.3 * (1 - h * .7), .1 + h * .72, (p[2] - .5) * 1.1 * (1 - h * .7), f, id === 'elektronik' ? 'l' : 'm', { rx: p[3], ry: p[4], rz: p[5] }); }
    });
  }
  function baue(key) { const [art, id, ...r] = key.split('|'); return art === 't' ? Modelle.teil(id).fertig(false) : art === 'm' ? Modelle.maschine(id, r) : art === 'w' ? Modelle.wrack(id, r[0]) : art === 'f' ? Modelle.fund(id).fertig(false) : art === 'x' ? material(id) : art === 'r' ? Modelle.rakete(+id, r) : new THREE.Group(); }
  function url(key) { if (fertig[key]) return fertig[key]; if (!wunsch[key]) offen.push(key); wunsch[key] = Math.ceil(performance.now() / 400); return LEER; }
  function tick(n = 2) { // je Bild höchstens ein paar Aufnahmen
    if (warte()) return offen.length; let k = 0; while (offen.length && k++ < n) { let j = 0; for (let i = 1; i < offen.length; i++) if (wunsch[offen[i]] > wunsch[offen[j]]) j = i; const key = offen.splice(j, 1)[0]; delete wunsch[key]; try { los(); const o = baue(key), [art, id] = key.split('|'); richte(o, BLICK[id] !== undefined ? BLICK[id] : art === 'w' ? .55 : .7, .5, N, N, art === 'w' ? .92 : 1); male(o, N, N); if (tot()) { url(key); break; } kx.clearRect(0, 0, N, N); kx.drawImage(ren.domElement, 0, G - N, N, N, 0, 0, N, N); fertig[key] = klein.toDataURL(); weg(o); } catch (e) { fertig[key] = LEER; } } return offen.length;
  }
  /* Drehende Vorschau in eine normale 2D-Leinwand */
  function live(c, key, winkel, zeit, dt) {
    if (!c || warte()) return; los(); if (liveK !== key) { if (liveO) weg(liveO); liveO = baue(key); liveK = key; } const w = Math.min(G, c.width), h = Math.min(G, c.height); if (!w || !h) return; if (liveO.userData.tick) liveO.userData.tick(zeit, dt, .9, liveO.userData.d = liveO.userData.d || { winkel: .4, winkel2: 1.6, faehrt: true, voll: .8, farbe: '#9a5a38' });
    if (!liveO.userData.kiste) { liveO.userData.kiste = 1; richte(liveO, 0, .42, w, h, .86); liveO.userData.mitte = m.clone(); liveO.userData.weit = kam.position.distanceTo(m); } const M = liveO.userData.mitte, d = liveO.userData.weit, e = .42; kam.aspect = w / h; kam.updateProjectionMatrix(); kam.position.set(M.x + Math.sin(winkel) * Math.cos(e) * d, M.y + Math.sin(e) * d, M.z + Math.cos(winkel) * Math.cos(e) * d); kam.lookAt(M);
    male(liveO, w, h); const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(ren.domElement, 0, G - h, w, h, 0, 0, c.width, c.height);
  }
  return { url, tick, live, LEER, get offen() { return offen.length; } };
})();
