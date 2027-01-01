/* Schrottgenie: der Hof in 3D. Zeigt den Zustand der Simulation und meldet, was angetippt wurde. */
const Welt = (() => {
  'use strict';
  const S = Spiel, D = Daten, Mo = Modelle, { Bau, C } = Mo, PI = Math.PI, HP = PI / 2, ZM = 2, GB = S.GB, GH = S.GH;
  const wx = x => (x - (GB - 1) / 2) * ZM, wz = y => (y - (GH - 1) / 2) * ZM;
  const fb = h => new THREE.Color(h).convertSRGBToLinear(), zuf = (a, b) => a + Math.random() * (b - a), klemme = (x, a, b) => Math.max(a, Math.min(b, x)), glatt = (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let ren, szene, kam, sonne, hemi, wurzel = null, leinwand, breite = 1, hoehe = 1, zeit = 0, bildNr = 0, guete = 1, schattenAn = true, bereit = false;
  const horcher = {}; const auf = (n, f) => { horcher[n] = f; }, ruf = (n, ...a) => horcher[n] && horcher[n](...a);

  /* ---------- Landschaften ---------- */
  const STIL = {
    kanal: { boden: '#76894f', boden2: '#8b7a50', beton: '#a19e94', himmel: '#bfdcea', nacht: '#16233c', licht: '#fff0d8', staub: '#c9bfa8' },
    wueste: { boden: '#d6a96e', boden2: '#c08a52', beton: '#b9a184', himmel: '#f0d9b0', nacht: '#2a2342', licht: '#ffe6bd', staub: '#e3c494' },
    mond: { boden: '#898a8f', boden2: '#6c6d74', beton: '#a3a6ac', himmel: '#11141c', nacht: '#07090f', licht: '#f4f7ff', staub: '#b9babd' },
    tiefsee: { boden: '#3f7670', boden2: '#2c5b5a', beton: '#6d9490', himmel: '#0e4a5e', nacht: '#062634', licht: '#a8ecec', staub: '#8fc7c0' },
    planet: { boden: '#b06a48', boden2: '#8a4c34', beton: '#b79a86', himmel: '#d9a582', nacht: '#1c1220', licht: '#ffe9d6', staub: '#d9a582' },
  };
  let stil = STIL.kanal;
  function stilFuer(o) {
    if (o.stil !== 'planet') return Object.assign({ art: o.stil }, STIL[o.stil]);
    const h = (o.farbe || 0) % 1, f = (s, l, dh = 0) => '#' + new THREE.Color().setHSL((h + dh + 1) % 1, s, l).getHexString();
    return { art: 'planet', boden: f(.42, .5), boden2: f(.42, .37), beton: f(.14, .66), himmel: f(.45, .68, .06), nacht: f(.4, .09, .1), licht: f(.7, .92, .04), staub: f(.4, .7), kristall: f(.75, .6, .45) };
  }
  const leinw = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const textur = (c, r) => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (r) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r, r); } return t; };
  /* Rauschen aus dem Dreckbild als Zahlenfeld */
  let feldR = null; const rauschFeld = () => { if (feldR) return feldR; const d = Mo.dreckLeinwand().getContext('2d').getImageData(0, 0, 256, 256).data, g = new Float32Array(65536), f = new Float32Array(65536); for (let i = 0; i < 65536; i++) { f[i] = d[i * 4] / 255; g[i] = d[i * 4 + 1] / 255; } return feldR = { g, f }; };
  function bodenBild() {
    const N = 512, c = leinw(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data, { g, f } = rauschFeld(), a = new THREE.Color(stil.boden), b = new THREE.Color(stil.boden2), art = stil.art;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 4, u = (j >> 1) * 256 + (i >> 1), fein = f[(j & 255) * 256 + (i & 255)], t = glatt(.36, .64, g[u] * .8 + fein * .2); let h = .86 + fein * .28;
      if (art === 'wueste' || art === 'tiefsee') h += Math.sin(j / N * PI * 24 + Math.sin(i / N * PI * 4) * 1.6 + g[u] * 5) * .035;
      d[k] = (a.r + (b.r - a.r) * t) * h * 255; d[k + 1] = (a.g + (b.g - a.g) * t) * h * 255; d[k + 2] = (a.b + (b.b - a.b) * t) * h * 255; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    if (art === 'kanal') { x.lineWidth = 1.2; for (let i = 0; i < 1500; i++) { x.globalAlpha = zuf(.25, .7); x.strokeStyle = ['#93a662', '#5a6a37', '#7b8d4c', '#b3b271'][i % 4]; const u = zuf(0, N), v = zuf(0, N); x.beginPath(); x.moveTo(u, v); x.lineTo(u + zuf(-3, 3), v - zuf(3, 9)); x.stroke(); } for (let i = 0; i < 46; i++) { x.globalAlpha = .9; x.fillStyle = i % 3 ? '#f2ecd8' : '#e9c84a'; x.beginPath(); x.arc(zuf(0, N), zuf(0, N), 1.5, 0, 7); x.fill(); } }
    else for (let i = 0; i < 520; i++) { x.globalAlpha = zuf(.15, .5); x.fillStyle = i % 3 ? stil.boden2 : '#fff'; const u = zuf(0, N), v = zuf(0, N), r = zuf(.8, 3); x.beginPath(); x.ellipse(u, v, r, r * .7, zuf(0, 3), 0, 7); x.fill(); }
    x.globalAlpha = 1; return textur(c, 9);
  }
  /* Betonfläche des Hofs, nur gekaufte Grundstücke */
  function hofBild() {
    const P = 104, c = leinw(GB * P, GH * P), x = c.getContext('2d'); let s = 5 + S.H.w * 13; const z = (a = 1, b) => { s = s * 16807 % 2147483647; const r = s / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
    for (let j = 0; j < GH; j++) for (let i = 0; i < GB; i++) {
      const t = z(-9, 9), hier = S.besitzt(i, j); if (!hier) { z(); continue; }
      const k = new THREE.Color(stil.beton); x.fillStyle = `rgb(${k.r * 255 + t | 0},${k.g * 255 + t | 0},${k.b * 255 + t | 0})`; x.fillRect(i * P, j * P, P, P);
    }
    { const img = x.getImageData(0, 0, c.width, c.height), d = img.data, { g, f } = rauschFeld(); for (let j = 0, k = 0; j < c.height; j++) for (let i = 0; i < c.width; i++, k += 4) { if (!d[k + 3]) continue; const t = g[((j >> 1) & 255) * 256 + ((i >> 1) & 255)], h = .84 + t * .22 + (f[(j & 255) * 256 + (i & 255)] - .5) * .2; d[k] *= h; d[k + 1] *= h; d[k + 2] *= h * .99; } x.putImageData(img, 0, 0); } x.globalCompositeOperation = 'source-atop';
    x.strokeStyle = 'rgba(40,36,30,.32)'; x.lineWidth = 3; for (let i = 0; i <= GB; i++) { x.globalAlpha = .7; x.beginPath(); x.moveTo(i * P, 0); x.lineTo(i * P, c.height); x.stroke(); } for (let j = 0; j <= GH; j++) { x.beginPath(); x.moveTo(0, j * P); x.lineTo(c.width, j * P); x.stroke(); }
    x.globalAlpha = 1; for (let i = 0; i < 24; i++) { const a = z(c.width), b = z(c.height), r = z(8, 40), g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(34,28,24,.3)'); g.addColorStop(.7, 'rgba(34,28,24,.12)'); g.addColorStop(1, 'rgba(34,28,24,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
    x.strokeStyle = 'rgba(30,26,22,.45)'; for (let i = 0; i < 16; i++) { x.lineWidth = z(1, 2.4); let a = z(c.width), b = z(c.height); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 6; k++) { a += z(-30, 30); b += z(-30, 30); x.lineTo(a, b); } x.stroke(); }
    x.globalAlpha = .14; x.strokeStyle = '#1a1613'; x.lineWidth = 13; for (let i = 0; i < 7; i++) { const a = z(c.width), b = z(c.height), w = z(-1, 1); for (const o of [-20, 20]) { x.beginPath(); x.moveTo(a + o, b); x.quadraticCurveTo(a + o + w * 90, b + 110, a + o + w * 60, b + 300); x.stroke(); } }
    x.globalAlpha = 1; return textur(c);
  }
  function schild(text, o = {}) {
    const c = leinw(512, 128), x = c.getContext('2d'), t = textur(c), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: o.tiefe !== false, toneMapped: false, sizeAttenuation: true })); m.userData = { c, x, t, o, text: null }; m.renderOrder = 20; beschrifte(m, text); return m;
  }
  function beschrifte(m, text, farbe) {
    const u = m.userData; if (u.text === text + (farbe || '')) return; u.text = text + (farbe || ''); const { x, c, o } = u; x.clearRect(0, 0, 512, 128); x.font = '700 ' + (o.px || 64) + 'px "Barlow Condensed", "Arial Narrow", sans-serif'; const w = Math.min(500, x.measureText(text).width + 56);
    x.fillStyle = farbe || o.f || '#1a3f80'; const r = 22, l = 256 - w / 2; x.beginPath(); x.moveTo(l + r, 16); x.arcTo(l + w, 16, l + w, 112, r); x.arcTo(l + w, 112, l, 112, r); x.arcTo(l, 112, l, 16, r); x.arcTo(l, 16, l + w, 16, r); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; x.setLineDash([11, 7]); x.stroke(); x.fillStyle = o.s || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 67, 480); u.t.needsUpdate = true;
  }

  const baum = (b, x, z, s = 1) => { b.auf(x, 0, z, 0, x * 3, 0, s); b.z(.16, 1.5, 0, .75, 0, '#6b4c30', 'g', { r2: .1 }); [[0, 2.2, 0, 1.05], [.5, 1.7, .3, .75], [-.5, 1.8, -.2, .8]].forEach(([a, c, d, r], i) => b.dazu(Mo.fels(i + 4), 'g', ['#5f8a3c', '#6f9a48', '#4f7834'][i], a, c, d, {}, r, r * .92, r)); b.ab(); };
  const stein = (b, x, z, r, f) => b.dazu(Mo.fels(Math.floor(Math.abs(x * 7 + z * 3)) % 9), 'g', f, x, r * .35, z, { ry: x }, r, r * .7, r);
  const zaun = (b, f) => { const X = GB * ZM / 2 + .55, Zv = GH * ZM / 2 + .7, h = 1.5, linie = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(l / 2.2); for (let i = 0; i <= n; i++) { const x = a[0] + (c[0] - a[0]) * i / n, z = a[1] + (c[1] - a[1]) * i / n; b.z(.05, h, x, h / 2, z, f, 'm'); } for (const y of [.12, h - .06]) b.strebe([a[0], y, a[1]], [c[0], y, c[1]], .03, f); for (let i = 0; i < l / .42; i++) { const t = i * .42 / l, t2 = Math.min(1, t + .55 / l), p = k => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k], u = p(t), v = p(t2); b.strebe([u[0], .15, u[1]], [v[0], h - .1, v[1]], .009, f); b.strebe([u[0], h - .1, u[1]], [v[0], .15, v[1]], .009, f); } }; linie([-X, Zv], [-X, -Zv]); linie([-X, -Zv], [X, -Zv]); linie([X, -Zv], [X, Zv]); linie([-X, Zv], [-2.6, Zv]); linie([2.6, Zv], [X, Zv]); };
  const strasse = (b, f = '#4a4d52', strich = '#e6e2d4') => { b.q(150, .05, 4.6, 0, .0, 15.6, f, 'g', { f: 0 }); for (let i = -36; i < 36; i++) b.q(1.1, .06, .14, i * 2.1, .002, 15.6, strich, 'g', { f: 0 }); };
  const laternen = []; const laterne = (b, x, z, f = '#4b5560') => { b.z(.07, 4.4, x, 2.2, z, f, 'm'); b.z(.16, .2, x, .1, z, f, 'm'); const s = x > 0 ? -1 : 1; b.strebe([x, 4.35, z], [x + s * .9, 4.55, z], .05, f); b.q(.5, .1, .24, x + s * 1.05, 4.52, z, f, 'm'); laternen.push([x + s * 1.05, 4.44, z]); };
  const container = (b, x, y, z, f, ry = 0) => { b.auf(x, y, z, 0, ry, 0); b.q(5.6, 2.3, 2.2, 0, 1.2, 0, f, 'r'); for (let i = 0; i < 20; i++) for (const s of [-1, 1]) b.q(.13, 2.1, .06, -2.6 + i * .275, 1.2, s * 1.11, f, 'r'); for (const s of [-1, 1]) for (const e of [-.7, -.25, .25, .7]) b.z(.03, 2.1, s * 2.83, 1.2, e, '#c4ccd1', 'm'); b.ab(); };
  const DEKO = {
    kanal(b, g) {
      strasse(b); b.q(150, .16, .5, 0, .04, 13.05, '#b9b5a8', 'g', { f: 0 }); b.q(150, .16, .5, 0, .04, 18.1, '#b9b5a8', 'g', { f: 0 }); zaun(b, '#7d8890');
      b.q(.9, 1.4, 90, -13.4, -.35, 0, '#8f8778', 'g', { f: 0 }); for (let i = 0; i < 11; i++) b.z(.16, .5, -13.4, .5, -38 + i * 7, '#343a40', 'm');
      const w = new THREE.Mesh(new THREE.PlaneGeometry(26, 90), new THREE.MeshStandardMaterial({ color: fb('#3a6f74'), roughness: .12, metalness: .35 })); w.rotation.x = -HP; w.position.set(-26.8, -.55, 0); w.receiveShadow = true; g.add(w);
      b.auf(-19.5, -.7, 5, 0, HP + .1, 0).setze(Mo.daten('d', 'boot', k => { const r = [[-3.4, .5], [-3.2, 0], [2.6, 0], [3.8, 1.1], [-3.4, 1.1]]; k.p(r, 2.4, 0, .1, 0, C.dunkel, 'r', { f: .15 }); k.q(5.6, .1, 2, -.4, 1.1, 0, C.holz, 'g'); k.q(1.7, 1.2, 1.7, -2, 1.7, 0, C.weiss, 'r'); k.q(1.9, .1, 1.9, -2, 2.35, 0, C.rot, 'r'); for (let i = 0; i < 5; i++) k.setze(Mo.teil('oelfass'), .1 + i * .55, 1.15, (i % 2 - .5) * .9, .95); }), 0, 0, 0, 7.2).ab();
      // Fabrik mit Sägezahndach
      b.q(27, 6.4, 7, 1, 3.2, -18.6, '#a1553c', 'g'); for (let i = 0; i < 6; i++) { b.p([[0, 0], [4.5, 0], [4.5, 2.4]], 7.1, -12.5 + i * 4.5, 6.4, -18.6, '#7d8890', 'g', { f: 0 }); b.q(.04, 1.9, 6.4, -8.02 + i * 4.5, 7.5, -18.6, C.glas, 'x', { f: 0 }); } for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) { b.q(1.5, 1.6, .1, -11 + i * 2.4, 1.9 + j * 2.6, -15.08, (i * 7 + j * 3) % 5 ? C.glas : '#ffd98a', (i * 7 + j * 3) % 5 ? 'x' : 'e', { f: 0 }); b.q(1.6, .1, .2, -11 + i * 2.4, 1.05 + j * 2.6, -15.05, '#c9bfa8', 'g', { f: 0 }); }
      for (const x of [-7, 9.5]) { b.z(.85, 14, x, 7, -20.4, '#94492f', 'g', { r2: .55 }); b.t(.62, .12, x, 13.8, -20.4, '#c9bfa8', 'g'); g.userData.schlote.push([x, 14.3, -20.4]); }
      container(b, 15.6, 0, 8.5, '#b8432f', HP); container(b, 18.4, 0, 8.2, '#3a6ea5', HP); container(b, 16.8, 2.35, 8.4, '#d9a441', HP + .06); container(b, 19.4, 0, 1, '#5f8f5a', HP - .2);
      [[-11.6, -13.4, 1.1], [13.4, -12.6, 1.3], [20.5, -10.8, 1.6], [23, -5, 1.3], [13.2, 11.7, .9], [-11.8, 11.6, .9], [24, 5, 1.5], [-9, 20.5, 1.5], [3, 21, 1.7], [14, 20.6, 1.4], [27, 12, 1.4], [28, -14, 1.8]].forEach(a => baum(b, ...a)); laterne(b, -6.4, 13.2); laterne(b, 7.4, 13.2); laterne(b, -11, -11.6); laterne(b, 11, -11.6);
      for (let i = 0; i < 4; i++) b.setze(Mo.teil('oelfass'), 11.2 + (i % 2) * .8, 0, 9.4 + Math.floor(i / 2) * .8, .95); b.t(.5, .2, 11.4, .2, 5.6, C.gummi, 'g'); b.t(.5, .2, 11.5, .58, 5.7, C.gummi, 'g'); b.t(.48, .2, 11.4, .95, 5.5, C.gummi, 'g');
    },
    wueste(b, g) {
      strasse(b, '#b58f60', '#d9bb8c'); zaun(b, '#8a7a62'); const rumpf = (x, z, ry, s, l = 9) => { b.auf(x, 0, z, 0, ry, 0, s); b.z(1.3, l, 0, 1.25, 0, C.weiss, 'r', { a: 'x', n: 24 }); b.k(1.3, l / 2, 1.25, 0, C.weiss, 'r', { x: 1.5 }); b.d([[1.3, 0], [.8, 1.6], [.25, 3.6]], -l / 2, 1.25, 0, C.weiss, 'r', { rz: HP }); for (let i = 0; i < 12; i++) for (const q of [-1, 1]) b.k(.14, -l / 2 + .6 + i * (l - 1) / 12, 1.6, q * 1.26, C.glas, 'x', { z: .3 }); b.z(1.31, .3, .6, 1.25, 0, C.mennige, 'l', { a: 'x', n: 24 }); b.p([[-l / 2 - 3.4, 1.5], [-l / 2 - 1.4, 1.7], [-l / 2 - 3, 4.6], [-l / 2 - 4, 4.6]], .16, 0, 0, 0, C.blau, 'r'); b.p([[-1.6, 0], [1.4, 0], [-.6, 6.4], [-2, 6.4]], .16, 0, .9, 0, C.hell, 'r', { rx: HP }); b.ab(); };
      rumpf(2, -19.5, .1, 1.2, 12); rumpf(21, -4, 1.2, 1, 9); rumpf(-20, 3, -1.1, .9, 8); rumpf(-19, -17, .7, .8, 8); b.setze(Mo.teil('turbine'), 14, 0, 9, 2.6, { ry: .6 }); b.setze(Mo.teil('fahrwerk'), 13.4, 0, 4, 2.2); b.setze(Mo.teil('rotorblatt'), -13.5, 0, 10, 4);
      const kaktus = (x, z, s) => { b.auf(x, 0, z, 0, x, 0, s); const f = '#5d8a4a'; b.z(.26, 2.6, 0, 1.3, 0, f, 'g'); b.k(.26, 0, 2.6, 0, f, 'g'); b.r([[0, 1.1, 0], [.7, 1.1, 0], [.8, 1.4, 0], [.8, 2.1, 0]], .17, f); b.r([[0, 1.5, 0], [-.6, 1.5, 0], [-.7, 1.8, 0], [-.7, 2.3, 0]], .15, f); b.k(.17, .8, 2.1, 0, f, 'g'); b.k(.15, -.7, 2.3, 0, f, 'g'); b.k(.1, 0, 2.85, 0, '#e58aa0', 'g'); b.ab(); }; [[-12.6, -6, 1], [12.4, -9, 1.2], [17, 12, 1], [-15.5, 12.4, .8], [25, 7, 1.4], [-26, -6, 1.3], [8, 21, 1.2], [-6, 21.5, 1]].forEach(a => kaktus(...a));
      for (const [x, z, r] of [[-17, -8, 1.4], [15.4, -15, 1.8], [-24, 14, 1.6], [20, 18, 1.3], [27, -12, 2.2]]) stein(b, x, z, r, '#b9814f'); for (const [x, z, r] of [[-40, -30, 16], [38, -34, 18], [44, 20, 14], [-46, 24, 17]]) b.k(r, x, -r * .72, z, '#d6aa70', 'g', { y: .9 });
      b.auf(12.8, 0, -4); for (const [x, z] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]]) b.strebe([x, 0, z], [x * .8, 4, z * .8], .09, C.dunkel); b.z(1.3, 1.9, 0, 4.9, 0, C.hell, 'r'); b.d([[1.4, 0], [0, .8]], 0, 5.85, 0, C.rot, 'r'); b.ab(); laterne(b, -6.4, 13.2, '#6b5a44'); laterne(b, 7.4, 13.2, '#6b5a44'); laterne(b, -11, -11.6, '#6b5a44'); laterne(b, 11, -11.6, '#6b5a44');
    },
    mond(b, g) {
      strasse(b, '#6f7177', '#9b9da2'); zaun(b, '#b9bec6'); for (const [x, z, r] of [[-18, -6, 3.4], [20, 4, 4.2], [-22, 12, 2.6], [6, -20, 3.6], [-10, -19, 2.4], [26, -14, 5], [16, 20, 2.6], [-30, -20, 6], [-14, 22, 3], [13.6, -9, 1.3]]) { b.t(r, r * .16, x, 0, z, '#9d9fa4', 'g', { n: 28 }); b.z(r * .96, .02, x, .02, z, '#74767c', 'g', { n: 28 }); }
      for (const [x, z, r] of [[-13, 3, .8], [13, 8, .9], [15, -15, 1.4], [-14.6, -13, 1.2], [21, 13, 1.1], [-20, 2, .7], [3, 21, .9], [29, 2, 1.6]]) stein(b, x, z, r, '#85868b');
      b.auf(-19.5, 0, -15); b.k(3.6, 0, 0, 0, C.weiss, 'l', { halb: 1, n: 26 }); b.t(3.6, .22, 0, .1, 0, C.blau, 'l', { n: 34 }); for (let i = 0; i < 5; i++) b.k(.5, Math.sin(i * 1.05 - .4) * 3.3, 1.2, Math.cos(i * 1.05 - .4) * 3.3, '#ffe2a0', 'e', { n: 10 }); b.z(.9, 2.2, 3.4, .95, 1.6, C.weiss, 'l', { a: 'x' }); b.ab(); b.auf(16.8, 0, -3.4).setze(Mo.teil('radar'), 3, 0, 2, 4.6).ab(); b.setze(Mo.teil('solar'), -15, 0, 8.6, 4); b.setze(Mo.teil('solar'), -15.6, 0, 4.2, 4);
      b.z(.04, 3, 11.8, 1.5, 11.8, C.hell, 'm'); b.q(1.5, .9, .03, 12.55, 2.5, 11.8, C.mennige, 'l', { f: 0 }); laterne(b, -6.4, 13.2, '#8b95a0'); laterne(b, 7.4, 13.2, '#8b95a0'); laterne(b, -11, -11.6, '#8b95a0'); laterne(b, 11, -11.6, '#8b95a0');
    },
    tiefsee(b, g) {
      strasse(b, '#4f7f79', '#79a8a0'); zaun(b, '#5d8f8a'); const koralle = (x, z, s, f) => { b.auf(x, 0, z, 0, x * 2, 0, s); for (let i = 0; i < 7; i++) { const w = i * .9, r = .5 + (i % 3) * .25; b.r([[0, 0, 0], [Math.sin(w) * r * .5, .7, Math.cos(w) * r * .5], [Math.sin(w) * r, 1.2 + (i % 4) * .25, Math.cos(w) * r]], .1 - i * .006, f); b.k(.12, Math.sin(w) * r, 1.22 + (i % 4) * .25, Math.cos(w) * r, f, 'g'); } b.ab(); };
      [[-12.4, -8, 1.4, '#e8765a'], [12.8, 7, 1.5, '#e0a13c'], [-13.4, 6, 1.1, '#c9688f'], [14.8, -13, 1.8, '#e8765a'], [-17, 12.6, 1.6, '#58b0a0'], [18, 12.4, 1.2, '#c9688f'], [-9, 21, 1.6, '#e0a13c'], [9, 20.5, 1.4, '#e8765a'], [-22, -3, 2, '#c9688f'], [22.5, 2, 2, '#58b0a0'], [0, -19, 1.7, '#e0a13c']].forEach(a => koralle(...a));
      const tang = (x, z, h) => { for (let i = 0; i < 4; i++) b.r([[x + i * .3, 0, z], [x + i * .3 + .2, h * .35, z + .15], [x + i * .3 - .15, h * .7, z], [x + i * .3 + .1, h, z + .1]], .07, i % 2 ? '#4f9a5c' : '#3d8450'); }; [[-14.6, -3, 3], [13, -6, 3.6], [16.6, 3.6, 4.4], [-18, 8, 4], [20, -9, 5], [-7, -18, 4], [12, -19, 4.6], [-24, 14, 5], [25, 14, 4]].forEach(a => tang(...a));
      b.auf(4, -.6, -21, 0, .35, .16, 3.4); { const v = Mo.daten('d', 'wrackschiff', k => { const r = [[-1.6, .5], [-1.5, 0], [.9, 0], [1.7, .72], [1.75, .86], [-1.62, .86]]; k.p(r, .9, 0, .06, 0, '#6d5a48', 'r', { f: .05 }); k.q(2.9, .06, .9, -.1, .9, 0, C.holz, 'g'); k.q(.8, .7, .7, -.5, 1.3, 0, '#8a7a62', 'r'); k.strebe([.5, .9, 0], [.7, 2.6, .1], .05, C.holz, 'g'); }); b.setze(v, 0, 0, 0, 3.4); } b.ab(); for (const [x, z, r] of [[-19, -13, 2], [20, -2, 1.6], [-13, 14, 1.2], [27, 7, 2.4], [-27, 4, 2.6], [17, -20, 2.2]]) stein(b, x, z, r, '#3f6a68'); b.setze(Mo.teil('oelfass'), 12, 0, 10.4, 1); laterne(b, -6.4, 13.2, '#4d7a76'); laterne(b, 7.4, 13.2, '#4d7a76'); laterne(b, -11, -11.6, '#4d7a76'); laterne(b, 11, -11.6, '#4d7a76');
    },
    planet(b, g) {
      strasse(b, stil.boden2, stil.beton); zaun(b, '#a3a7ad'); for (const [x, z, r] of [[-13, -9, 1.3], [14.4, 6, 1.6], [16, -14, 2.6], [-18, 3, 2.2], [-15, 14, 1.4], [22, 13, 2], [-24, -14, 3.4], [5, -19, 2.4], [-6, 21, 1.8], [11, 21, 1.5], [27, -3, 3]]) stein(b, x, z, r, stil.boden2);
      const kr = (x, z, s) => { b.auf(x, 0, z, 0, x, 0, s); for (let i = 0; i < 5; i++) b.dazu(Mo.zKegel, i % 2 ? 'x' : 'e', stil.kristall, Math.sin(i * 1.3) * .5, .7 + (i % 3) * .2, Math.cos(i * 1.3) * .5, { rx: Math.cos(i * 1.3) * .4, rz: -Math.sin(i * 1.3) * .4, hell: i % 2 ? 1 : .5 }, .22, .9 + (i % 3) * .4, .22); b.ab(); }; [[-12.6, 4, 1.2], [13, -4, 1.4], [19, 7, 2], [-20, -8, 2], [-10, -18, 1.6], [16, 19.5, 1.4], [-17, 20, 1.7], [25, -11, 2.4]].forEach(a => kr(...a)); for (const [x, z, r] of [[20, -20, 4], [-30, 8, 5], [-22, 22, 3]]) { b.t(r, r * .14, x, 0, z, stil.boden, 'g', { n: 28 }); }
      laterne(b, -6.4, 13.2, '#8b8f96'); laterne(b, 7.4, 13.2, '#8b8f96'); laterne(b, -11, -11.6, '#8b8f96'); laterne(b, 11, -11.6, '#8b8f96');
    },
  };
  { const g = new THREE.CylinderGeometry(.02, 1, 1, 6).toNonIndexed(); g.computeVertexNormals(); Mo.zKegel = { p: g.attributes.position.array, n: g.attributes.normal.array }; }
  /* Gestrüpp auf Grundstücken, die noch keinem gehören */
  function wildnis(b, i) {
    const [x0, y0, w, h] = S.FLAECHE[i]; let s = 31 + i * 77 + S.H.w; const z = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let k = 0; k < w * h * .8; k++) { const x = wx(x0 - .4 + z() * (w - .2)), y = wz(y0 - .4 + z() * (h - .2)), a = z(); if (stil.art === 'kanal') { if (a < .55) for (let j = 0; j < 3; j++) b.dazu(Mo.fels(j + 4), 'g', ['#6f9a48', '#5f8a3c', '#7fa654'][j], x + z() * .6 - .3, .2 + z() * .2, y + z() * .6 - .3, {}, .3 + z() * .3, .28 + z() * .2, .3 + z() * .3); else if (a < .75) b.t(.34, .14, x, .14, y, C.gummi, 'g'); else stein(b, x, y, .3 + z() * .3, '#8f8a7c'); } else if (stil.art === 'tiefsee') { if (a < .5) for (let j = 0; j < 3; j++) b.r([[x + j * .16, 0, y], [x + j * .16 + .1, .5, y], [x + j * .16 - .1, .9 + z() * .5, y]], .05, '#3d8450'); else stein(b, x, y, .3 + z() * .4, '#3f6a68'); } else stein(b, x, y, .22 + z() * .5, stil.boden2); }
    const X0 = wx(x0) - 1, X1 = wx(x0 + w - 1) + 1, Y0 = wz(y0) - 1, Y1 = wz(y0 + h - 1) + 1, n = (l, f) => { for (let k = 0; k < l / 1.1; k++) f(.35 + k * 1.1); };
    n(X1 - X0, k => { for (const y of [Y0 + .12, Y1 - .12]) b.q(.55, .02, .1, X0 + k, .03, y, C.gelb, 'l', { f: 0 }); }); n(Y1 - Y0, k => { for (const x of [X0 + .12, X1 - .12]) b.q(.1, .02, .55, x, .03, Y0 + k, C.gelb, 'l', { f: 0 }); });
  }

  /* ---------- Teilchen ---------- */
  function schwarm(n, additiv) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), f = new Float32Array(n * 4), r = new Float32Array(n), L = []; for (let i = 0; i < n; i++) L.push({ t: 0 });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('farbe', new THREE.BufferAttribute(f, 4)); g.setAttribute('gr', new THREE.BufferAttribute(r, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uS: { value: 900 } }, transparent: true, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'attribute vec4 farbe; attribute float gr; uniform float uS; varying vec4 vF; void main(){ vF = farbe; vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv; gl_PointSize = gr * uS / -mv.z; }', fragmentShader: 'varying vec4 vF; void main(){ float d = length(gl_PointCoord - .5); float a = vF.a * smoothstep(.5, ' + (additiv ? '.0' : '.12') + ', d); if (a < .004) discard; gl_FragColor = vec4(vF.rgb, a); }' });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = additiv ? 12 : 11; let k = 0;
    return { o, m, neu(a) { const q = L[k]; k = (k + 1) % n; Object.assign(q, { vx: 0, vy: 0, vz: 0, g: 0, br: 0, gr2: a.gr, a: 1 }, a); q.t0 = q.t = a.t; }, tick(dt) { let an = false; for (let i = 0; i < n; i++) { const q = L[i]; if (q.t <= 0) { if (r[i]) { r[i] = 0; an = true; } continue; } an = true; q.t -= dt; const e = klemme(1 - q.t / q.t0, 0, 1); q.vy -= q.g * dt; const b = 1 - Math.min(1, q.br * dt); q.vx *= b; q.vy *= b; q.vz *= b; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .04 && q.g > 0) { q.y = .04; q.vy *= -.35; q.vx *= .6; q.vz *= .6; } p[i * 3] = q.x; p[i * 3 + 1] = q.y; p[i * 3 + 2] = q.z; r[i] = q.t > 0 ? q.gr + (q.gr2 - q.gr) * e : 0; f[i * 4] = q.f[0]; f[i * 4 + 1] = q.f[1]; f[i * 4 + 2] = q.f[2]; f[i * 4 + 3] = q.a * (additiv ? 1 - e * e : Math.min(1, e * 6) * (1 - e)); } if (an) { g.attributes.position.needsUpdate = g.attributes.farbe.needsUpdate = g.attributes.gr.needsUpdate = true; } } };
  }
  let glanz, dunst; const FK = { funke: [1.6, .75, .22], blau: [.6, 1.1, 1.8], gold: [1.7, 1.2, .3], gruen: [.4, 1.5, .6], rot: [1.7, .35, .2], weiss: [1.3, 1.3, 1.3] };
  const funken = (x, y, z, n = 8, f = FK.funke, k = 1) => { for (let i = 0; i < n; i++) { const w = zuf(0, 6.28), v = zuf(1, 4.4) * k; glanz.neu({ x, y, z, vx: Math.sin(w) * v, vz: Math.cos(w) * v, vy: zuf(1.5, 5) * k, g: 12, t: zuf(.25, .7), gr: zuf(.1, .24), gr2: .03, f }); } };
  const staub = (x, y, z, n = 5, k = 1, f) => { const c = f || stil.staubF; for (let i = 0; i < n; i++) { const w = zuf(0, 6.28), v = zuf(.4, 1.8) * k; dunst.neu({ x: x + Math.sin(w) * .3 * k, y: y + .1, z: z + Math.cos(w) * .3 * k, vx: Math.sin(w) * v, vz: Math.cos(w) * v, vy: zuf(.3, 1.1), br: 1.8, t: zuf(.6, 1.3), gr: .5 * k, gr2: 1.5 * k, f: c, a: .42 }); } };
  const rauch = (x, y, z, k = 1, f = [.32, .31, .3], a = .4) => dunst.neu({ x, y, z, vx: zuf(-.2, .4), vz: zuf(-.2, .2), vy: zuf(.8, 1.5), br: .25, t: zuf(1.3, 2.4), gr: .35 * k, gr2: 1.7 * k, f, a });

  /* ---------- Brocken: Haufen, Lager, fliegende Stücke ---------- */
  const N_HAUFEN = 58, N_LAGER = 264, N_FLUG = 70; let brocken, flugN = 0; const flug = [];
  const hPos = (() => { let s = 77; const z = () => (s = s * 16807 % 2147483647) / 2147483647, l = []; for (let i = 0; i < 120; i++) { const h = Math.pow(z(), 1.7), r = Math.sqrt(z()) * (1.04 - h * .85), w = z() * 6.283; l.push([Math.sin(w) * r, h, Math.cos(w) * r, z() * 6, z() * 6, z() * 6, .7 + z() * .7, .35 + z() * .75, .7 + z() * .9]); } return l; })();
  const _o = new THREE.Object3D(), _c = new THREE.Color(); const matF = {}; const materialF = m => matF[m] || (matF[m] = fb(D.MATERIAL[m].f));
  function brockenNeu() { const g = new THREE.BoxGeometry(.3, .3, .3), m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: .28 }); brocken = new THREE.InstancedMesh(g, m, 6 * N_HAUFEN + N_LAGER + N_FLUG); brocken.castShadow = brocken.receiveShadow = true; brocken.frustumCulled = false; _o.scale.setScalar(0); _o.position.set(0, -50, 0); _o.updateMatrix(); for (let i = 0; i < brocken.count; i++) { brocken.setMatrixAt(i, _o.matrix); brocken.setColorAt(i, _c.set(1, 1, 1)); } szene.add(brocken); }
  const weg0 = i => { _o.position.set(0, -50, 0); _o.scale.setScalar(0); _o.updateMatrix(); brocken.setMatrixAt(i, _o.matrix); };
  /* Farbfolge nach Mengenanteil, damit ein Haufen zeigt, was drinsteckt */
  function mische(o, n) { const g = S.summe(o), l = []; for (const m in o) { const k = Math.max(1, Math.round(o[m] / g * n)); for (let i = 0; i < k; i++) l.push(m); } for (let i = l.length - 1; i > 0; i--) { const j = (i * 7919 + 13) % (i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  function haufenBild(i, v) {
    const b = S.H.buchten[i], ab = i * N_HAUFEN, sum = b ? S.summe(b.haufen) : 0, voll = b ? klemme(sum / S.haufenKap(i), 0, 1.1) : 0, n = sum > .5 ? Math.max(3, Math.round(Math.sqrt(voll) * N_HAUFEN)) : 0; if (v.hn === n && v.hs === Math.round(voll * 20)) return; v.hn = n; v.hs = Math.round(voll * 20);
    const l = n ? mische(b.haufen, n) : [], [mx, my] = b ? S.mitte('b' + i) : [0, 0], q = b && b.d, k = .6 + .4 * voll;
    for (let j = 0; j < N_HAUFEN; j++) { if (j >= n) { weg0(ab + j); continue; } const p = hPos[j]; _o.position.set(wx(mx) + p[0] * (q ? .85 : 1.6) * k + (q ? .2 : .1), .14 + p[1] * .75 * k, wz(my) + p[2] * (q ? 1.6 : .8) * k + (q ? .1 : .3)); _o.rotation.set(p[3], p[4], p[5]); _o.scale.set(p[6], p[7], p[8]); _o.updateMatrix(); brocken.setMatrixAt(ab + j, _o.matrix); brocken.setColorAt(ab + j, _c.copy(materialF(l[j % l.length])).multiplyScalar(.75 + p[6] * .35)); }
    brocken.instanceMatrix.needsUpdate = true; brocken.instanceColor.needsUpdate = true;
  }
  const SAUBER = { stahlballen: 1, alubarren: 1, kupferbarren: 1, edelmetall: 1, titanbarren: 1, helium: 1, zwerg: 1 };
  let lagerSpur = '';
  function lagerBild() {
    const H = S.H, kap = S.lagerKap(), ges = S.lagerVoll(), l = Object.keys(H.lager).filter(m => H.lager[m] > .01).sort((a, b) => H.lager[b] - H.lager[a]).slice(0, 6), spur = H.lagerPos.x + '|' + H.lagerPos.y + '|' + l.map(m => m + Math.ceil(Math.sqrt(H.lager[m] / kap) * 44)).join(); if (spur === lagerSpur) return; lagerSpur = spur;
    const ab = 6 * N_HAUFEN, X = wx(H.lagerPos.x + .5), Y = wz(H.lagerPos.y + .5), fest = Object.keys(D.MATERIAL); l.sort((a, b) => fest.indexOf(a) - fest.indexOf(b));
    for (let f = 0; f < 6; f++) { const m = l[f], n = m ? klemme(Math.ceil(Math.sqrt(H.lager[m] / kap) * 44), 1, 44) : 0, cx = X - 1.27 + (f % 3) * 1.27, cz = Y - .93 + Math.floor(f / 3) * 1.86; for (let j = 0; j < 44; j++) { const id = ab + f * 44 + j; if (j >= n) { weg0(id); continue; } const p = hPos[j + 40]; if (SAUBER[m]) { const e = Math.floor(j / 12), r = j % 12; _o.position.set(cx - .36 + (r % 3) * .36, .3 + e * .3, cz - .54 + Math.floor(r / 3) * .36); _o.rotation.set(0, (p[3] - 3) * .03, 0); _o.scale.set(1.05, .92, 1.05); } else { _o.position.set(cx + p[0] * .46, .2 + p[1] * .95 * Math.sqrt(n / 44), cz + p[2] * .72); _o.rotation.set(p[3], p[4], p[5]); _o.scale.set(p[6], p[7], p[8]); } _o.updateMatrix(); brocken.setMatrixAt(id, _o.matrix); brocken.setColorAt(id, _c.copy(materialF(m)).multiplyScalar(.8 + p[6] * .3)); } }
    brocken.instanceMatrix.needsUpdate = true; brocken.instanceColor.needsUpdate = true; void ges;
  }
  function wirf(von, nach, m, o = {}) { if (flug.length >= N_FLUG) return; flug.push({ a: von, b: nach, t: -(o.warte || 0), d: o.d || .55, h: o.h || 2, f: materialF(m), s: o.s || zuf(.7, 1.3), r: zuf(3, 12), i: 0, fertig: o.fertig }); }
  function flugTick(dt) {
    const ab = 6 * N_HAUFEN + N_LAGER; if (!flug.length && !flugN) return;
    for (let i = flug.length - 1; i >= 0; i--) { const q = flug[i]; q.t += dt; if (q.t >= q.d) { flug.splice(i, 1); if (q.fertig) q.fertig(); } }
    for (let i = 0; i < Math.max(flug.length, flugN); i++) { const q = flug[i]; if (!q || q.t < 0) { weg0(ab + i); continue; } const e = q.t / q.d; _o.position.set(q.a[0] + (q.b[0] - q.a[0]) * e, q.a[1] + (q.b[1] - q.a[1]) * e + Math.sin(e * PI) * q.h, q.a[2] + (q.b[2] - q.a[2]) * e); _o.rotation.set(q.t * q.r, q.t * q.r * .7, 0); _o.scale.setScalar(q.s); _o.updateMatrix(); brocken.setMatrixAt(ab + i, _o.matrix); brocken.setColorAt(ab + i, q.f); }
    flugN = flug.length; brocken.instanceMatrix.needsUpdate = true; brocken.instanceColor.needsUpdate = true;
  }

  /* ---------- Feste Aufbauten ---------- */
  let schattenT = null; const schattenBild = () => { if (schattenT) return schattenT; const c = leinw(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 10, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.6, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return schattenT = new THREE.CanvasTexture(c); };
  let fleckM = null; const fleck = (w, h) => { fleckM = fleckM || new THREE.MeshBasicMaterial({ map: schattenBild(), transparent: true, depthWrite: false }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fleckM); m.rotation.x = -HP; m.position.y = .035; m.renderOrder = 2; return m; };
  const lagerModell = () => Mo.grp(b => { b.q(3.94, .12, 3.94, 0, .06, 0, '#8f8c82', 'g'); for (const z of [-1.9, 0]) b.q(3.94, .9, .12, 0, .52, z, '#b5b1a5', 'g'); for (const x of [-1.91, -.635, .635, 1.91]) b.q(.12, .78, 3.9, x, .46, 0, '#b5b1a5', 'g'); for (const [x, z] of [[-1.91, -1.9], [1.91, -1.9], [-1.91, 1.9], [1.91, 1.9]]) { b.q(.2, 1.9, .2, x, .95, z, C.blau); b.q(.24, .12, .24, x, 1.95, z, C.gelb); } b.q(3.9, .16, .16, 0, 1.84, -1.9, C.blau); Mo.streifen(b, 3.7, 0, .1, 1.98, { h: .13 }); b.q(.16, 1.5, .1, 2.02, .86, 1.62, C.dunkel, 'l'); });
  const buchtModell = q => { const g = new THREE.Group(), i = Mo.grp(b => { b.q(3.92, .1, 1.92, 0, .05, 0, '#6c747b', 'm'); for (const z of [-1, 1]) Mo.streifen(b, 3.8, 0, .055, z * .965, { h: .1 }); for (const x of [-1, 1]) Mo.streifen(b, 1.8, x * 1.965, .055, 0, { h: .1, ry: HP }); for (let k = 0; k < 7; k++) b.q(.05, .015, 1.7, -1.65 + k * .55, .104, 0, '#525a61', 'm', { f: 0 }); for (const [x, z] of [[-1.86, -.86], [1.86, -.86]]) { b.z(.07, .7, x, .45, z, C.gelb); b.z(.072, .14, x, .55, z, C.schwarz, 'l'); } }); if (q) i.rotation.y = HP; g.add(i); return g; };
  let balkenG = null, ruhig = false;     // ruhig: Titelbild ohne Schilder
  function balken() { balkenG = balkenG || new THREE.PlaneGeometry(1, 1); const g = new THREE.Group(), a = new THREE.Mesh(balkenG, new THREE.MeshBasicMaterial({ color: fb('#15233d'), transparent: true, opacity: .82, depthTest: false, toneMapped: false })), b = new THREE.Mesh(balkenG, new THREE.MeshBasicMaterial({ color: fb('#f5c400'), depthTest: false, toneMapped: false })); a.scale.set(1.9, .24, 1); b.scale.set(1.8, .14, 1); a.renderOrder = 18; b.renderOrder = 19; g.add(a, b); g.userData.setze = k => { b.scale.x = Math.max(.001, 1.8 * k); b.position.x = -.9 * (1 - k); }; return g; }

  /* ---------- Ansichten ---------- */
  let hofRef = null, geraete = new Map(), buchten = [], lagerG = null, lagerAnzeige = null, grundG = null, betonN = null, raketeG = null, raketeS = -1, deko = null, schlote = [], preisSchilder = [], lampen = null, lampenM = null; const fetzen = [], teileFlug = [];
  function entsorge(o) { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(k => { if (k.geometry && !k.geometry.userData.teilen) k.geometry.dispose(); }); }
  function neuerHof() {
    if (wurzel) entsorge(wurzel); fetzen.length = teileFlug.length = flug.length = 0; geraete = new Map(); buchten = []; lagerSpur = ''; raketeS = -1; raketeG = null; hofRef = S.H; stil = stilFuer(S.ort()); const st = fb(stil.staub); stil.staubF = [st.r, st.g, st.b];
    wurzel = new THREE.Group(); szene.add(wurzel); laternen.length = 0; schlote = [];
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), new THREE.MeshStandardMaterial({ map: bodenBild(), roughness: 1, metalness: 0, envMapIntensity: .35 })); bd.rotation.x = -HP; bd.position.y = -.03; bd.receiveShadow = true; wurzel.add(bd);
    if (stil.art === 'kanal') { bd.geometry.dispose(); bd.geometry = new THREE.PlaneGeometry(170, 170); bd.position.x = 85 - 13.4; bd.material.map.offset.set(0, 0); }
    deko = new THREE.Group(); deko.userData.schlote = schlote; const b = new Bau(); (DEKO[stil.art] || DEKO.planet)(b, deko); const f = b.fertig(); deko.add(f); wurzel.add(deko);
    if (stil.art === 'kanal') { const l = new THREE.Mesh(new THREE.PlaneGeometry(40, 170), bd.material); l.rotation.x = -HP; l.position.set(-59.8, -.03, 0); wurzel.add(l); }
    betonN = new THREE.Mesh(new THREE.PlaneGeometry(GB * ZM, GH * ZM), new THREE.MeshStandardMaterial({ transparent: true, roughness: .92, metalness: 0, envMapIntensity: .4 })); betonN.rotation.x = -HP; betonN.position.y = .012; betonN.receiveShadow = true; betonN.renderOrder = 1; wurzel.add(betonN);
    lagerG = new THREE.Group(); lagerG.add(lagerModell()); lagerAnzeige = new THREE.Mesh(new THREE.BoxGeometry(.1, 1, .04), new THREE.MeshBasicMaterial({ color: '#3fd47a', toneMapped: false })); lagerAnzeige.geometry.translate(0, .5, 0); lagerAnzeige.position.set(2.02, .16, 1.68); lagerG.add(lagerAnzeige); wurzel.add(lagerG);
    const lp = new Bau(); laternen.forEach(([x, y, z]) => lp.q(.42, .03, .18, x, y, z, '#fff0c0', 'e', { f: 0 })); lampen = lp.fertig(false); wurzel.add(lampen); lampenM = new THREE.MeshBasicMaterial({ map: glutBild(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: fb('#ffd48a'), toneMapped: false }); for (const [x, , z] of laternen) { const m = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), lampenM); m.rotation.x = -HP; m.position.set(x, .06, z + (z > 0 ? -1.5 : 1.5)); m.renderOrder = 3; wurzel.add(m); }
    grundNeu(); lagerOrt(); szene.background = fb(stil.himmel); szene.fog = new THREE.Fog(stil.himmel, 90, 210); licht(true);
  }
  let glutT = null; const glutBild = () => { if (glutT) return glutT; const c = leinw(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return glutT = new THREE.CanvasTexture(c); };
  function lagerOrt() { const p = S.H.lagerPos; lagerG.position.set(wx(p.x + .5), 0, wz(p.y + .5)); lagerG.userData.x = p.x; lagerG.userData.y = p.y; lagerSpur = ''; }
  function grundNeu() {
    if (betonN.material.map) betonN.material.map.dispose(); betonN.material.map = hofBild(); betonN.material.needsUpdate = true; if (grundG) entsorge(grundG); preisSchilder = []; grundG = new THREE.Group(); const b = new Bau();
    for (let i = 0; i < 7; i++) if (!S.H.grund[i]) { wildnis(b, i); const [x, y, w, h] = S.FLAECHE[i], s = schild(' ', { f: '#e8502a' }); s.position.set(wx(x + (w - 1) / 2), 1.7, wz(y + (h - 1) / 2)); s.scale.set(4.2, 1.05, 1); s.visible = false; s.userData.i = i; preisSchilder.push(s); grundG.add(s); }
    grundG.add(b.fertig()); wurzel.add(grundG);
  }
  function geraetNeu(g) { const m = Mo.maschine(g.a, g.teile.map(t => t.t)), v = { g, m, tick: m.userData.tick, spur: g.teile.map(t => t.t).join(), auf: .001, w: g.w || 0, sp: 0 }; const robo = D.BAU[g.a].robo, f = fleck(robo ? 1.6 : 2.3, robo ? 1.6 : 2.3); m.add(f); wurzel.add(m); geraete.set(g.i, v); return v; }
  const _v = new THREE.Vector3();
  function geraeteBild(dt) {
    const H = S.H, da = new Set();
    for (const g of H.geraete) {
      da.add(g.i); let v = geraete.get(g.i); if (v && v.spur !== g.teile.map(t => t.t).join()) { entsorge(v.m); v = null; } v = v || geraetNeu(g); const m = v.m, robo = D.BAU[g.a].robo, a = g._akt || 0;
      if (v.auf < 1) { v.auf = Math.min(1, v.auf + dt * 2.4); const e = v.auf; m.scale.setScalar(e < .7 ? e / .7 * 1.12 : 1.12 - (e - .7) / .3 * .12); }
      if (robo) {
        const vx = ((g.i * 37) % 5 - 2) * .13, vz = ((g.i * 53) % 5 - 2) * .13, X = wx(g.px) + vx, Zz = wz(g.py) + vz, weit = Math.hypot(X - m.position.x, Zz - m.position.z); m.position.x = X; m.position.z = Zz; let d = ((g.w || 0) - v.w + PI * 3) % (2 * PI) - PI; v.w += d * Math.min(1, dt * 11); m.rotation.y = v.w; v.f = weit > .002 && weit < 3; const kap = g._kap || 60, last = g.last ? S.summe(g.last) : 0; let ff = null; if (last) { let mx = 0; for (const k in g.last) if (g.last[k] > mx) { mx = g.last[k]; ff = D.MATERIAL[k].f; } }
        v.d = v.d || {}; v.d.faehrt = v.f; v.d.voll = last ? Math.max(.15, last / kap) : 0; v.d.farbe = ff; if (g.a === 'schrauber' && a > .5 && g._ziel >= 0 && Math.random() < dt * 9) { const [mx, my] = S.mitte('b' + g._ziel); funken(wx(mx) + zuf(-1, 1), .6, wz(my) + zuf(-.5, .5), 3, FK.blau, .7); }
      } else {
        const st = stell && stell.id === 'g' + g.i; if (!st) m.position.set(wx(g.x), 0, wz(g.y)); v.d = v.d || {}; const d = v.d;
        if (g.a === 'greifkran' || g.a === 'sammler') { let zi = g._ziel; if (g.a === 'sammler' || zi === undefined || zi < 0) { zi = -1; let bd = 99; H.buchten.forEach((b, i) => { const [mx, my] = S.mitte('b' + i), w = Math.hypot(mx - g.x, my - g.y); if (w < bd) { bd = w; zi = i; } }); } if (zi >= 0 && H.buchten[zi]) { const [mx, my] = S.mitte('b' + zi); d.winkel = Math.atan2(-(my - g.y), mx - g.x); if (g.a === 'greifkran' && a > .3 && Math.random() < dt * 10 * a) { funken(wx(mx) + zuf(-1.2, 1.2), zuf(.3, .9), wz(my) + zuf(-.5, .5), 2, FK.funke, .7); if (Math.random() < .3) staub(wx(mx) + zuf(-1, 1), .1, wz(my) + zuf(-.5, .5), 1, .7); } } }
        else if (g.a === 'magnetkran') { const q = g._zug; if (q && S.objekt(q.q) && S.objekt(q.z)) { const [ax, ay] = S.mitte(q.q), [bx, by] = S.mitte(q.z); d.winkel = Math.atan2(-(ay - g.y), ax - g.x); d.winkel2 = Math.atan2(-(by - g.y), bx - g.x); d.farbe = D.MATERIAL[q.m].f; } }
        else if (g.a === 'laster') lasterBild(v, g, dt);
        const R = m.userData.rauch; if (R && a > .2 && Math.random() < dt * 5 * a) rauch(m.position.x + R[0], R[1], m.position.z + R[2], R[3], undefined, .3); const FU = m.userData.funken; if (FU && a > .3 && Math.random() < dt * 7 * a) funken(m.position.x + FU[0], FU[1], m.position.z + FU[2], 3, g.a === 'lichtbogen' ? FK.blau : FK.funke, .8);
        if (g.heiss || g.hitze > .7) { if (Math.random() < dt * (g.heiss ? 16 : 5)) rauch(m.position.x + zuf(-.4, .4), 1.3, m.position.z + zuf(-.4, .4), 1.1, g.heiss ? [.1, .09, .09] : [.4, .38, .36], .5); }
        if (g.heiss) { if (!v.rot) { v.rot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glutBild(), color: fb('#ff3a14'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); v.rot.scale.set(3.4, 3.4, 1); v.rot.position.y = 1; m.add(v.rot); } v.rot.visible = true; v.rot.material.opacity = .45 + Math.sin(zeit * 9) * .2; } else if (v.rot) v.rot.visible = false;
        if (g.schleuder > 0) { m.rotation.z = Math.sin(zeit * 47) * .02; m.rotation.x = Math.cos(zeit * 41) * .02; if (Math.random() < dt * 14) funken(m.position.x, .6, m.position.z, 2, FK.weiss, 1); } else m.rotation.z = m.rotation.x = 0;
      }
      v.tick(v.tz = (v.tz || g.i * .37) + dt * (g.heiss ? 0 : Math.min(2.2, .6 + a * .7)), dt, g.heiss ? 0 : a, v.d);
    }
    for (const [i, v] of geraete) if (!da.has(i)) { staub(v.m.position.x, .1, v.m.position.z, 8, 1); entsorge(v.m); geraete.delete(i); }
  }
  /* Der Lieferwagen hüpft über den Zaun auf die Straße und fährt davon */
  function lasterBild(v, g, dt) {
    const w = v.m.userData.wagen, X = wx(g.x), Y = wz(g.y), S0 = 15.6 - Y; const d = v.d; let x = 0, y = 0, z = 0, k = 0; d.faehrt = false; d.voll = 0;
    if (g.tour > 0) { const D0 = g._dauer || S.lasterDauer(g), p = 1 - g.tour / D0; let mx = 0; for (const m in g.ware || {}) if (g.ware[m] > mx) { mx = g.ware[m]; d.farbe = D.MATERIAL[m].f; } if (p < .14) { const e = p / .14; z = S0 * e; y = Math.sin(e * PI) * 4.4; k = -Math.cos(e * PI) * -.35; d.voll = 1; if (e < .12 && v.sp !== 1) { v.sp = 1; staub(X, .1, Y, 7, 1); ruf('ton', 'sprung', X, Y); } } else if (p < .4) { const e = (p - .14) / .26; z = S0; x = e * e * (50 - X); d.voll = 1; d.faehrt = true; if (v.sp !== 2) { v.sp = 2; staub(X, .1, 15.6, 8, 1); } if (Math.random() < dt * 14) staub(X + x - .8, 0, 15.6, 1, .6); } else if (p < .6) { y = -40; } else if (p < .86) { const e = 1 - (p - .6) / .26; z = S0; x = -e * e * (50 + X); d.faehrt = true; v.sp = 3; } else { const e = 1 - (p - .86) / .14; z = S0 * e; y = Math.sin(e * PI) * 4.4; k = Math.cos(e * PI) * -.35; } }
    else if (v.sp) { v.sp = 0; staub(X, .1, Y, 8, 1); }
    w.position.x = x; w.position.z = z; w.position.y = y; w.rotation.x = k; v.m.children.forEach(c => { if (c !== w) c.visible = !y && !x; });
  }

  /* ---------- Buchten und Wracks ---------- */
  function buchtBild(i, dt) {
    const b = S.H.buchten[i]; let v = buchten[i]; if (!v) { v = buchten[i] = { m: buchtModell(b.d), d: b.d, hn: -1, w: null }; v.balken = balken(); v.balken.visible = false; v.zahl = schild(' ', { f: '#173a75' }); v.zahl.scale.set(2.6, .65, 1); v.zahl.visible = false; v.m.add(fleck(4.6, 2.8)); wurzel.add(v.m, v.balken, v.zahl); if (S.Z.zeit > 1) staub(wx(S.mitte('b' + i)[0]), .1, wz(S.mitte('b' + i)[1]), 9, 1.2); }
    if (v.d !== b.d) { entsorge(v.m); v.m = buchtModell(b.d); v.d = b.d; v.hn = -1; wurzel.add(v.m); }
    const [mx, my] = S.mitte('b' + i), X = wx(mx), Y = wz(my), st = stell && stell.id === 'b' + i; if (!st) { if (v.x !== X || v.y !== Y) { v.hn = -1; v.x = X; v.y = Y; } v.m.position.set(X, 0, Y); }
    const w = b.wrack;
    if (v.w && (!w || v.w.i !== w.i)) { if (v.w.g) { v.w.g.userData.seg.forEach((s, k) => { if (s.visible) fetze(v.w.g, s, k); }); entsorge(v.w.g); } v.w = null; v.balken.visible = v.zahl.visible = false; }
    if (w && !v.w) { v.w = { i: w.i, g: Mo.wrack(w.w), fall: b.kommt > 0 ? 1 : 0, ruck: 0, weg: 0, n: 0, eh: Math.min(w.n, w.n > 12 ? 6 : w.n) }; if (b.d) v.w.g.rotation.y = HP; wurzel.add(v.w.g); }
    if (v.w) {
      const q = v.w, g = q.g; let y = .1; if (b.kommt > 0) { const e = klemme(b.kommt * S.turbo() / .9, 0, 1); y = .1 + Math.pow(e, .8) * 15; q.fall = 1; g.rotation.z = e * .3; g.rotation.x = e * -.2; } else if (q.fall) { q.fall = 0; g.rotation.x = g.rotation.z = 0; q.ruck = 1; staub(X, .1, Y, 16, 1.6); ruck(.28); ruf('ton', 'plumps', w.kg); }
      q.ruck = Math.max(0, q.ruck - dt * 5); g.position.set(X + Math.sin(zeit * 70) * q.ruck * .06, y + Math.abs(Math.sin(q.ruck * 5)) * q.ruck * .22, Y - (b.d ? 0 : .12)); g.rotation.z = b.kommt > 0 ? g.rotation.z : Math.sin(zeit * 55) * q.ruck * .03;
      const fort = klemme(1 - w.rest / w.kg, 0, 1), u = fort * q.eh, nr = Math.min(q.eh - 1, Math.floor(u + 1e-9)), seg = g.userData.seg, ab = Math.min(seg.length - (fort < .999 ? 1 : 0), Math.floor((u - nr) * (seg.length + .15)));
      if (nr !== q.n) { for (let k = q.weg; k < seg.length; k++) fetze(g, seg[k], k); seg.forEach(s => { s.visible = true; }); q.n = nr; q.weg = 0; q.ruck = .8; }
      while (q.weg < ab) { fetze(g, seg[seg.length - 1 - q.weg], q.weg); seg[seg.length - 1 - q.weg].visible = false; q.weg++; q.ruck = Math.max(q.ruck, .5); }
      const zeig = b.kommt <= 0 || b.kommt === undefined; v.balken.visible = !!zeig && fort > 0 && !ruhig; if (v.balken.visible) { v.balken.userData.setze(1 - fort); v.balken.position.set(X, g.userData.hoehe + .75, Y); v.balken.quaternion.copy(kam.quaternion); }
      const rest = Math.max(1, Math.ceil(w.rest / w.kg * w.n)); v.zahl.visible = w.n > 1 && !!zeig && !ruhig; if (v.zahl.visible && (!v.zt || zeit - v.zt > .2)) { v.zt = zeit; beschrifte(v.zahl, '× ' + (window.UI ? UI.zahl(rest) : rest)); } v.zahl.position.set(X, g.userData.hoehe + 1.45, Y);
    }
    haufenBild(i, v);
  }
  /* Ein Segment fliegt vom Wrack weg */
  function fetze(g, s, k) { if (fetzen.length > 9) return; const n = new THREE.Group(), c = s.clone(); c.visible = true; g.updateMatrixWorld(true); const m = s.userData.mitte || [0, .5, 0]; _v.set(...m).applyMatrix4(g.matrixWorld); n.position.copy(_v); n.scale.copy(g.scale); n.rotation.copy(g.rotation); c.position.set(-m[0], -m[1], -m[2]); c.children.forEach(o => { o.geometry.userData.teilen = true; }); n.add(c); wurzel.add(n); const w = zuf(0, 6.28); fetzen.push({ n, vx: Math.sin(w) * zuf(1.4, 3.4), vz: Math.cos(w) * zuf(1.4, 3.4), vy: zuf(3.4, 6.4), rx: zuf(-5, 5), rz: zuf(-5, 5), t: .95, s: g.scale.x }); funken(_v.x, _v.y, _v.z, 7); void k; }
  function fetzenTick(dt) { for (let i = fetzen.length - 1; i >= 0; i--) { const f = fetzen[i], n = f.n; f.t -= dt; f.vy -= 14 * dt; n.position.x += f.vx * dt; n.position.z += f.vz * dt; n.position.y += f.vy * dt; if (n.position.y < .25 && f.vy < 0) { n.position.y = .25; f.vy *= -.35; f.vx *= .6; f.vz *= .6; f.rx *= .5; f.rz *= .5; } n.rotation.x += f.rx * dt; n.rotation.z += f.rz * dt; if (f.t < .4) n.scale.setScalar(Math.max(.001, f.s * f.t / .4)); if (f.t <= 0) { wurzel.remove(n); fetzen.splice(i, 1); } } }

  /* ---------- Fundteil fliegt in die Oberfläche ---------- */
  function teilFlug(t, bucht, zielPx) { if (teileFlug.length > 5 || !S.H.buchten[bucht]) return false; const v = Mo.teil(t), g = new THREE.Group(), i = v.fertig(false), gr = Math.max(...[0, 1, 2].map(k => v.max[k] - v.min[k])), s = 1.5 / gr; i.position.set(-(v.min[0] + v.max[0]) / 2, -(v.min[1] + v.max[1]) / 2, -(v.min[2] + v.max[2]) / 2); g.add(i); const [mx, my] = S.mitte('b' + bucht); g.position.set(wx(mx), .8, wz(my)); const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: glutBild(), color: fb(D.SELTEN[D.TEILE[t].s].f), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); r.scale.set(2.8, 2.8, 1); const h = new THREE.Group(); h.position.copy(g.position); g.position.set(0, 0, 0); g.scale.setScalar(s); h.add(r, g); wurzel.add(h); teileFlug.push({ h, g, r, t: 0, a: h.position.clone(), px: zielPx }); funken(h.position.x, 1, h.position.z, 16, FK.gold); return true; }
  function teileTick(dt) { for (let i = teileFlug.length - 1; i >= 0; i--) { const f = teileFlug[i]; f.t += dt; f.g.rotation.y += dt * 5; if (f.t < .85) { const e = 1 - Math.pow(1 - f.t / .85, 3); f.h.position.set(f.a.x, f.a.y + e * 2.6, f.a.z); f.h.scale.setScalar(.3 + e * .9); } else { const e = Math.pow((f.t - .85) / .45, 2); if (!f.b) f.b = f.h.position.clone(); _v.set((f.px[0] / breite) * 2 - 1, -(f.px[1] / hoehe) * 2 + 1, .5).unproject(kam).sub(kam.position).normalize().multiplyScalar(9).add(kam.position); f.h.position.lerpVectors(f.b, _v, Math.min(1, e)); f.h.scale.setScalar(1.2 - e * 1.05); if (e >= 1) { entsorge(f.h); teileFlug.splice(i, 1); ruf('teilDa'); } } } }

  /* ---------- Rakete ---------- */
  const RX = 14.2, RZ = -4.4; let start = null;
  function raketeBild(dt) {
    const an = S.Z.frei.rakete; if (!an) { if (raketeG) { entsorge(raketeG); raketeG = null; raketeS = -1; } return; }
    if (!start && raketeS !== S.H.rakete) { if (raketeG) { entsorge(raketeG); staub(RX, .2, RZ, 24, 2.4); } raketeS = S.H.rakete; raketeG = Mo.rakete(raketeS, S.H.raketenTeile); raketeG.position.set(RX, 0, RZ); wurzel.add(raketeG); }
    if (start) { start.t += dt; const r = raketeG.userData.rakete, t = start.t; if (t < 2.6) { r.position.x = Math.sin(zeit * 60) * .03; if (Math.random() < dt * 60) { const w = zuf(0, 6.28); dunst.neu({ x: RX, y: .5, z: RZ, vx: Math.sin(w) * 5, vz: Math.cos(w) * 5, vy: .6, br: 1.4, t: 2.4, gr: 1.2, gr2: 4.6, f: [.85, .83, .8], a: .5 }); } if (t > 1.2) ruck(.12); } else { const u = t - 2.6; r.position.y = u * u * 3.4; r.position.x = 0; for (let i = 0; i < 4; i++) glanz.neu({ x: RX + zuf(-.4, .4), y: r.position.y + zuf(-.6, .3), z: RZ + zuf(-.4, .4), vy: -zuf(7, 14), t: zuf(.3, .7), gr: 1.5, gr2: .3, f: FK.funke }); dunst.neu({ x: RX + zuf(-.5, .5), y: Math.max(.4, r.position.y - 1), z: RZ + zuf(-.5, .5), vx: zuf(-1, 1), vz: zuf(-1, 1), vy: -1.5, t: 3, gr: 1.1, gr2: 4, f: [.8, .79, .77], a: .5 }); if (u < 1.6) ruck(.2); ziel.dist = Math.max(ziel.dist, 34 + u * 9); if (u > 4.4) { const f = start.f; start = null; raketeS = -1; f(); } } }
  }
  function raketenstart(f) { start = { t: 0, f }; fokusPunkt(RX, RZ, innerWidth < innerHeight ? 52 : 36); ruf('ton', 'triebwerk'); }

  /* ---------- Goldene Schraube ---------- */
  let gold = null;
  function goldLos() { if (gold) return; const g = Mo.grp(b => { const s = []; for (let i = 0; i < 6; i++) s.push([Math.cos(i * PI / 3) * .5, Math.sin(i * PI / 3) * .5]); b.p(s, .34, 0, 0, 0, C.gold, 'm', { f: .05 }); b.z(.24, .36, 0, 0, 0, C.schwarz, 'g', { a: 'z' }); b.t(.25, .04, 0, 0, .17, '#fff0b0', 'm', { a: 'z' }); }), r = new THREE.Sprite(new THREE.SpriteMaterial({ map: glutBild(), color: fb('#ffcf3a'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); r.scale.set(3.4, 3.4, 1); g.scale.setScalar(1.5); const h = new THREE.Group(); h.add(r, g); wurzel.add(h); gold = { h, g, t: 0, w: Math.random() < .5 ? 1 : -1, z: zuf(-6, 7) }; ruf('ton', 'gold'); }
  function goldTick(dt) { if (!gold) return; gold.t += dt; const e = gold.t / 13; gold.h.position.set(gold.w * (-13 + e * 26), 2.6 + Math.sin(gold.t * 2.4) * .6, gold.z + Math.sin(gold.t * .9) * 2.4); gold.g.rotation.y = gold.t * 3; gold.g.rotation.x = gold.t; if (Math.random() < dt * 16) glanz.neu({ x: gold.h.position.x, y: gold.h.position.y, z: gold.h.position.z, vy: -.6, t: .8, gr: .3, gr2: .02, f: FK.gold }); if (e >= 1) { entsorge(gold.h); gold = null; } }

  /* ---------- Licht und Wetter ---------- */
  let hell = 1, regenM = null, regenP = null; const _a = new THREE.Color(), _b = new THREE.Color(), WL = { wolken: .72, regen: .5, sturm: .38, sandsturm: .62, hitze: 1.12, sonnenwind: 1.15 };
  function licht(sofort) {
    const u = S.Z.uhr, t = klemme((u - .2) / .62, 0, 1), tag = u > .2 && u < .82 ? Math.sin(PI * t) : 0, k = glatt(0, .4, tag), wf = WL[S.H.wetter.art] || 1, see = stil.art === 'tiefsee'; hell += (wf - hell) * (sofort ? 1 : .02);
    const w = (t - .5) * 1.9; sonne.position.set(-Math.sin(w) * 34 + 6, 24 + tag * 16, 20); if (!k) sonne.position.set(-14, 34, 16); sonne.intensity = (.55 + 1.85 * k * (see ? .7 : 1)) * (.45 + .55 * hell) + (see ? Math.sin(zeit * 2.3) * .08 : 0); sonne.color.copy(_a.copy(fbk('#8fb0ea')).lerp(_b.copy(fbk('#ffb06a')).lerp(fbk(stil.licht), glatt(0, .7, tag)), k));
    hemi.intensity = .5 + .22 * k * hell; hemi.color.copy(_a.copy(fbk('#6f8fd0')).lerp(fbk('#dcebf6'), k)); hemi.groundColor.copy(_a.copy(fbk('#2a2f42')).lerp(fbk(stil.boden), k)); _a.copy(fbk(stil.nacht)).lerp(fbk(stil.himmel), k * Math.min(1, hell)); if (szene.background) szene.background.copy(_a); if (szene.fog) szene.fog.color.copy(_a); ren.toneMappingExposure = .8 + (1 - k) * .3;
    if (lampenM) { lampenM.opacity = (1 - k) * .55; lampen.visible = k < .8; } szene.environment && Object.values(Mo.materialien()).forEach(m => { if (m.envMapIntensity !== undefined) { m.userData.e = m.userData.e || m.envMapIntensity; m.envMapIntensity = m.userData.e * (.35 + .65 * k * Math.min(1, hell)); } });
  }
  const fbS = {}; const fbk = h => fbS[h] || (fbS[h] = fb(h));
  function wetterTick(dt) {
    const a = S.H.wetter.art, nass = a === 'regen' || a === 'sturm'; if (!regenM) { const n = 420, g = new THREE.BufferGeometry(); regenP = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = zuf(-20, 20), y = zuf(0, 18), z = zuf(-20, 22); regenP.set([x, y, z, x + .06, y + .7, z], i * 6); } g.setAttribute('position', new THREE.BufferAttribute(regenP, 3)); regenM = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe2f2', transparent: true, opacity: .42 })); regenM.frustumCulled = false; szene.add(regenM); }
    regenM.visible = nass; if (nass) { const v = (a === 'sturm' ? 34 : 26) * dt, s = a === 'sturm' ? 9 * dt : 1.5 * dt; for (let i = 0; i < regenP.length; i += 6) { regenP[i + 1] -= v; regenP[i + 4] -= v; regenP[i] += s; regenP[i + 3] += s; if (regenP[i + 1] < 0) { const x = zuf(-22, 20), z = zuf(-20, 22); regenP[i] = x; regenP[i + 3] = x - (a === 'sturm' ? .22 : .05); regenP[i + 1] = 17; regenP[i + 4] = 17.7; regenP[i + 2] = regenP[i + 5] = z; } } regenM.geometry.attributes.position.needsUpdate = true; }
    if (a === 'sandsturm' && Math.random() < dt * 34) dunst.neu({ x: -22, y: zuf(.2, 5), z: zuf(-16, 18), vx: zuf(14, 22), vy: zuf(-.4, .6), t: 2.6, gr: zuf(1.4, 2.6), gr2: 4.4, f: stil.staubF, a: .3 }); if (a === 'meteore' && Math.random() < dt * .8) { const x = zuf(-24, 24), z = zuf(-24, 24); for (let i = 0; i < 14; i++) glanz.neu({ x: x + i * .5, y: 14 + i * .8, z, vx: -14, vy: -22, t: .7, gr: .5 - i * .03, gr2: .1, f: FK.funke }); }
    if (stil.art === 'tiefsee' && Math.random() < dt * (a === 'stroemung' ? 14 : 5)) dunst.neu({ x: zuf(-15, 15), y: 0, z: zuf(-14, 16), vx: a === 'stroemung' ? 3 : 0, vy: zuf(1.2, 2.4), t: 4, gr: zuf(.08, .22), gr2: .3, f: [.8, 1, 1], a: .8 }); if (a === 'leuchten' && Math.random() < dt * 26) glanz.neu({ x: zuf(-15, 15), y: zuf(.3, 5), z: zuf(-14, 16), vx: zuf(-.4, .4), vy: zuf(-.1, .4), t: 3, gr: .26, gr2: .05, f: [.3, 1.4, 1.2] }); if (a === 'sonnenwind' && Math.random() < dt * 20) glanz.neu({ x: -20, y: zuf(1, 7), z: zuf(-16, 16), vx: zuf(9, 15), t: 3, gr: .3, gr2: .1, f: Math.random() < .5 ? FK.gruen : [1.2, .5, 1.3] });
    for (const [x, y, z] of schlote) if (Math.random() < dt * 2.2) rauch(x, y, z, 2.4, [.62, .6, .58], .34);
  }

  /* ---------- Kamera ---------- */
  const ziel = { x: 0, z: 4, dist: 46, azi: .5, ele: .9 }, ist = { x: 0, z: 4, dist: 60, azi: .5, ele: .9 }, rand = { o: 0, u: 0, l: 0, r: 0 }, randI = { x: 0, y: 0 }; let ruckK = 0, schwung = { x: 0, z: 0 }; const ruck = k => { ruckK = Math.max(ruckK, k); };
  function passend() { // Abstand, bei dem die gekauften Flächen ins freie Bild passen
    let x0 = 99, x1 = -99, y0 = 99, y1 = -99; S.H.grund.forEach((an, i) => { if (an) { const [x, y, w, h] = S.FLAECHE[i]; x0 = Math.min(x0, x); x1 = Math.max(x1, x + w - 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + h - 1); } });
    const fw = Math.max(200, breite - rand.l - rand.r), fh = Math.max(180, hoehe - rand.o - rand.u), t = Math.tan(kam.fov * PI / 360), W = (x1 - x0 + 1.5) * ZM, L = (y1 - y0 + 1.5) * ZM, ca = Math.abs(Math.cos(ziel.azi)), sa = Math.abs(Math.sin(ziel.azi)), bw = W * ca + L * sa, bh = (W * sa + L * ca) * Math.sin(ziel.ele) + 2.5; return { x: (wx(x0) + wx(x1)) / 2, z: (wz(y0) + wz(y1)) / 2, dist: klemme(Math.max(bw / (2 * t * fw / hoehe), bh / (2 * t * fh / hoehe)) * .96, 16, 95) };
  }
  function zeigHof(sofort) { const p = passend(); ziel.x = p.x; ziel.z = p.z; ziel.dist = p.dist; if (sofort) Object.assign(ist, ziel, { dist: ziel.dist * 1.5 }); }
  function fokusPunkt(x, z, d) { ziel.x = x; ziel.z = z; if (d) ziel.dist = d; }
  function fokus(id, d) { if (!S.objekt(id)) return; const [x, y] = S.mitte(id); fokusPunkt(wx(x), wz(y), d || Math.min(ziel.dist, 30)); }
  function kameraTick(dt) {
    if (tasten.size) { const v = ziel.dist * .7 * dt, c = Math.cos(ziel.azi), s = Math.sin(ziel.azi); let a = 0, b = 0; if (tasten.has('l')) a -= v; if (tasten.has('r')) a += v; if (tasten.has('o')) b -= v; if (tasten.has('u')) b += v; ziel.x += a * c + b * s; ziel.z += -a * s + b * c; if (tasten.has('+')) ziel.dist *= 1 - dt; if (tasten.has('-')) ziel.dist *= 1 + dt; }
    if (!finger.size) { ziel.x += schwung.x * dt; ziel.z += schwung.z * dt; schwung.x *= Math.exp(-dt * 5); schwung.z *= Math.exp(-dt * 5); }
    ziel.x = klemme(ziel.x, -13, 17); ziel.z = klemme(ziel.z, -14, 15); ziel.dist = klemme(ziel.dist, 13, 100); const e = 1 - Math.exp(-dt * 9); for (const k in ist) ist[k] += (ziel[k] - ist[k]) * e;
    randI.x += ((rand.r - rand.l) / 2 - randI.x) * e; randI.y += ((rand.u - rand.o) / 2 - randI.y) * e; kam.setViewOffset(breite, hoehe, randI.x, randI.y, breite, hoehe);
    const ce = Math.cos(ist.ele), rx = (Math.random() - .5) * ruckK, ry = (Math.random() - .5) * ruckK; ruckK = Math.max(0, ruckK - dt * .9); kam.position.set(ist.x + Math.sin(ist.azi) * ce * ist.dist + rx, Math.sin(ist.ele) * ist.dist + ry, ist.z + Math.cos(ist.azi) * ce * ist.dist); kam.lookAt(ist.x + rx, .4 + ry, ist.z); if (start) kam.lookAt(ist.x + rx, .4 + 3.8 * Math.min(1, start.t) + (start.t > 2.6 ? Math.min(14, Math.pow(start.t - 2.6, 2) * 1.4) : 0), ist.z);
  }

  /* ---------- Antippen ---------- */
  const strahl = new THREE.Raycaster(), _n = new THREE.Vector2(), ebene = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), kiste = new THREE.Box3();
  function richte(px, py) { _n.set(px / breite * 2 - 1, -(py / hoehe) * 2 + 1); strahl.setFromCamera(_n, kam); }
  function zelleAn(px, py, h = 0) { richte(px, py); ebene.constant = -h; const p = strahl.ray.intersectPlane(ebene, _v); return p ? [p.x / ZM + (GB - 1) / 2, p.z / ZM + (GH - 1) / 2] : null; }
  function treffer(px, py) {
    if (gold) { const s = schirmPunkt(gold.h.position.x, gold.h.position.y, gold.h.position.z); if (Math.hypot(s[0] - px, s[1] - py) < 52) return { art: 'gold' }; }
    richte(px, py); let best = null, bd = 1e9; const pruef = (id, x, z, b, t, h, d) => { kiste.min.set(x - b, 0, z - t); kiste.max.set(x + b, h, z + t); const p = strahl.ray.intersectBox(kiste, _v); if (p) { const e = p.distanceTo(strahl.ray.origin); if (e < bd) { bd = e; best = d; } } void id; };
    for (const g of S.H.geraete) if (D.BAU[g.a].robo) pruef('g', geraete.get(g.i) ? geraete.get(g.i).m.position.x : 0, geraete.get(g.i) ? geraete.get(g.i).m.position.z : 0, .5, .5, .9, { art: 'geraet', g }); else pruef('g', wx(g.x), wz(g.y), .85, .85, Math.min(1.9, (geraete.get(g.i) || { m: { userData: {} } }).m.userData.hoehe || 1.5), { art: 'geraet', g });
    S.H.buchten.forEach((b, i) => { const [x, y] = S.mitte('b' + i), v = buchten[i]; pruef('b', wx(x), wz(y), b.d ? 1 : 2, b.d ? 2 : 1, v && v.w ? Math.min(1.8, v.w.g.userData.hoehe) : .7, { art: 'bucht', i }); }); const l = S.H.lagerPos; pruef('L', wx(l.x + .5), wz(l.y + .5), 2, 2, 1.1, { art: 'lager' }); if (S.Z.frei.rakete) pruef('R', RX, RZ, 2, 2, 1 + S.H.rakete * 1.4, { art: 'rakete' });
    if (best) return best; const c = zelleAn(px, py); if (!c) return null; const x = Math.round(c[0]), y = Math.round(c[1]); if (x < 0 || y < 0 || x >= GB || y >= GH) return null; if (S.besitzt(x, y)) return { art: 'boden', x, y }; for (let i = 0; i < 7; i++) { const f = S.FLAECHE[i]; if (x >= f[0] && x < f[0] + f[2] && y >= f[1] && y < f[1] + f[3]) return { art: 'grund', i }; } return null;
  }
  function schirmPunkt(x, y, z) { _v.set(x, y, z).project(kam); return [(_v.x + 1) / 2 * breite, (1 - _v.y) / 2 * hoehe, _v.z]; }
  const schirm = (id, h = 1.4) => { const g = id[0] === 'g' && geraete.get(+id.slice(1)); if (g) return schirmPunkt(g.m.position.x, h, g.m.position.z); if (!S.objekt(id)) return [-99, -99]; const [x, y] = S.mitte(id); return schirmPunkt(wx(x), h, wz(y)); };
  const schirmGrund = i => { const [x, y, w, h] = S.FLAECHE[i]; return schirmPunkt(wx(x + (w - 1) / 2), .5, wz(y + (h - 1) / 2)); };

  const finger = new Map(), tasten = new Set(); let zug = null, haltT = null;
  function bedienung(c) {
    const ende = e => { const f = finger.get(e.pointerId); if (!f) return; finger.delete(e.pointerId); clearTimeout(haltT); if (zug && zug.halt) { zug = finger.size ? zug : null; ruf('halt', null); return; } if (zug && !zug.weit && finger.size === 0 && performance.now() - f.t < 420 && e.type === 'pointerup') tippe(f.x, f.y); if (!finger.size) zug = null; else if (zug) { zug.p = null; } };
    c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 1) return; try { c.setPointerCapture(e.pointerId); } catch (x) { /* manche Browser */ } const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; finger.set(e.pointerId, { x, y, t: performance.now(), k: e.button }); schwung.x = schwung.z = 0; if (finger.size === 1) { zug = { weit: false, x, y, dreh: e.button === 2 }; if (stell) { const z = zelleAn(x, y); zug.stell = z && Math.abs(z[0] - (stell.x + (stell.b - 1) / 2)) < stell.b / 2 + .7 && Math.abs(z[1] - (stell.y + (stell.h - 1) / 2)) < stell.h / 2 + .7; } else { const t = treffer(x, y); if (t && t.art === 'bucht') haltT = setTimeout(() => { if (zug && !zug.weit && finger.size === 1) { zug.halt = true; ruf('halt', t); } }, 260); } } else { clearTimeout(haltT); if (zug) { if (zug.halt) ruf('halt', null); zug.halt = false; zug.weit = true; zug.p = null; } } ruf('beruehrt'); });
    c.addEventListener('pointermove', e => {
      const f = finger.get(e.pointerId); if (!f || !zug) return; const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, ox = f.x, oy = f.y; if (zug.halt) { f.x = x; f.y = y; return; }
      if (!zug.weit && Math.hypot(x - zug.x, y - zug.y) > (e.pointerType === 'mouse' ? 4 : 9)) { zug.weit = true; clearTimeout(haltT); } f.x = x; f.y = y; if (!zug.weit) return;
      if (finger.size === 1) {
        if (zug.stell) { const z = zelleAn(x, y); if (z) stellNach(z[0], z[1]); return; }
        if (zug.dreh) { ziel.azi -= (x - ox) * .007; ziel.ele = klemme(ziel.ele + (y - oy) * .005, .55, 1.35); return; }
        const k = 2 * Math.tan(kam.fov * PI / 360) * ist.dist / hoehe, dx = (x - ox) * k, dy = (y - oy) * k / Math.sin(ist.ele), ca = Math.cos(ist.azi), sa = Math.sin(ist.azi), vx = -(dx * ca + dy * sa), vz = dx * sa - dy * ca; ziel.x += vx; ziel.z += vz; ist.x += vx * .6; ist.z += vz * .6; const dt = Math.max(.008, (e.timeStamp - (zug.ts || e.timeStamp - 16)) / 1000); zug.ts = e.timeStamp; schwung.x = schwung.x * .6 + vx / dt * .4 * .55; schwung.z = schwung.z * .6 + vz / dt * .4 * .55;
      } else if (finger.size === 2) { const [a, b] = [...finger.values()], d = Math.hypot(a.x - b.x, a.y - b.y), w = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (zug.p) { ziel.dist = klemme(ziel.dist * zug.p.d / Math.max(20, d), 13, 100); let dw = w - zug.p.w; if (dw > PI) dw -= 2 * PI; if (dw < -PI) dw += 2 * PI; ziel.azi += dw; ziel.ele = klemme(ziel.ele + (my - zug.p.my) * .003, .55, 1.35); } zug.p = { d, w, mx, my }; }
    });
    c.addEventListener('pointerup', ende); c.addEventListener('pointercancel', ende); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); ziel.dist = klemme(ziel.dist * Math.exp(klemme(e.deltaY, -120, 120) * .0016), 13, 100); }, { passive: false });
  }
  function tippe(x, y) { if (stell) { const z = zelleAn(x, y); if (z) stellNach(z[0], z[1]); return; } ruf('tipp', treffer(x, y), x, y); }

  /* ---------- Aufstellen und Versetzen ---------- */
  let stell = null, wahl = null, wahlG = null, ringG = null;
  function stellNach(x, y) { const n = [klemme(Math.round(x - (stell.b - 1) / 2), 0, GB - stell.b), klemme(Math.round(y - (stell.h - 1) / 2), 0, GH - stell.h)]; if (n[0] !== stell.x || n[1] !== stell.y) { stell.x = n[0]; stell.y = n[1]; stellPruef(); ruf('ton', 'tick'); } }
  function stellPruef() { const m = stell.id ? undefined : [stell.b, stell.h]; stell.ok = S.stellbar(stell.id || null, stell.x, stell.y, stell.d, m); stell.platte.material.color.copy(fbk(stell.ok === 'ja' ? '#35c26b' : '#e5402c')); ruf('stell', stell); }
  function stelle(o) { // { id } zum Versetzen, { a, teile } für neue Maschinen, { bucht: true }
    stellEnde(); let [b, h] = o.id ? S.mass(o.id, S.objekt(o.id).d) : o.bucht ? [2, 1] : [1, 1]; const obj = o.id && S.objekt(o.id); stell = { id: o.id || null, a: o.a, teile: o.teile, bucht: o.bucht || (o.id && o.id[0] === 'b'), b, h, d: obj ? obj.d || 0 : 0, r: 0 };
    if (obj) { stell.x = obj.x; stell.y = obj.y; } else { const c = zelleAn((breite - randI.x * 2) / 2 + randI.x * 0, hoehe / 2 - randI.y) || [4, 8]; let best = null, bd = 99; for (let y = 0; y < GH; y++) for (let x = 0; x < GB; x++) if (S.stellbar(null, x, y, 0, [b, h]) === 'ja') { const d = Math.hypot(x - c[0], y - c[1]) + (o.nah ? Math.hypot(x - o.nah[0], y - o.nah[1]) * 2 : 0); if (d < bd) { bd = d; best = [x, y]; } } [stell.x, stell.y] = best || [Math.round(c[0]), Math.round(c[1])]; }
    stell.g = new THREE.Group(); if (!o.id) { const m = o.bucht ? buchtModell(0) : Mo.maschine(o.a, o.teile); stell.m = m; stell.g.add(m); } stell.platte = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, depthWrite: false, toneMapped: false })); stell.platte.rotation.x = -HP; stell.platte.position.y = .07; stell.platte.renderOrder = 5; stell.g.add(stell.platte); wurzel.add(stell.g); stell.r = o.a ? S.rechneWerte(o.a, o.teile.map(t => ({ t, s: 0 })), 1).r : o.id && o.id[0] === 'g' ? S.werte(S.objekt(o.id)).r : 0; stell.ring = null; if (stell.r) { stell.ring = ring(stell.r); stell.g.add(stell.ring); } raster(true); stellPruef(); return stell;
  }
  const ring = r => { const m = new THREE.Mesh(new THREE.RingGeometry((r + .35) * ZM - .14, (r + .35) * ZM, 64), new THREE.MeshBasicMaterial({ color: fbk('#2a8cff'), transparent: true, opacity: .8, depthWrite: false, toneMapped: false })); m.rotation.x = -HP; m.position.y = .09; m.renderOrder = 6; return m; };
  function stellDreh() { if (!stell || !stell.bucht) return; stell.d = stell.d ? 0 : 1; [stell.b, stell.h] = [stell.h, stell.b]; stell.x = Math.min(stell.x, GB - stell.b); stell.y = Math.min(stell.y, GH - stell.h); stellPruef(); }
  function stellEnde() { if (!stell) return; entsorge(stell.g); stell = null; raster(false); for (const v of buchten) if (v) v.x = null; }
  let rasterG = null; function raster(an) { if (rasterG) { entsorge(rasterG); rasterG = null; } if (!an) return; const p = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GB; x++) if (S.besitzt(x, y)) { const a = wx(x) - 1, b = wz(y) - 1; p.push(a, .05, b, a + 2, .05, b, a, .05, b, a, .05, b + 2, a + 2, .05, b, a + 2, .05, b + 2, a, .05, b + 2, a + 2, .05, b + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rasterG = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .4 })); wurzel.add(rasterG); }
  function stellTick() {
    if (!stell) return; const X = wx(stell.x + (stell.b - 1) / 2), Y = wz(stell.y + (stell.h - 1) / 2), hub = .16 + Math.sin(zeit * 5) * .06; stell.g.position.set(X, 0, Y); stell.platte.scale.set(stell.b * ZM - .1, stell.h * ZM - .1, 1); stell.platte.material.opacity = .45 + Math.sin(zeit * 6) * .12; if (stell.m) { stell.m.position.y = hub; if (stell.bucht) stell.m.rotation.y = stell.d ? HP : 0; }
    if (stell.id === 'L') lagerG.position.set(X, hub, Y); else if (stell.id && stell.id[0] === 'g') { const v = geraete.get(+stell.id.slice(1)); if (v) v.m.position.set(X, hub, Y); } else if (stell.id) { const v = buchten[+stell.id.slice(1)]; if (v) { v.m.position.set(X, hub, Y); v.m.rotation.y = stell.d !== v.d ? HP : 0; } }
  }
  /* Auswahlrahmen mit Reichweite */
  function markiere(id) { if (wahlG) { entsorge(wahlG); wahlG = null; } wahl = id; if (!id || !S.objekt(id)) { wahl = null; return; } const g = new THREE.Group(), robo = id[0] === 'g' && D.BAU[S.objekt(id).a].robo, [b, h] = robo ? [.7, .7] : S.mass(id, S.objekt(id).d), w = b * ZM + .1, l = h * ZM + .1, m = new THREE.MeshBasicMaterial({ color: fbk('#ffd21f'), transparent: true, depthWrite: false, toneMapped: false }); for (const [x, z, a, c] of [[0, -l / 2, w, .13], [0, l / 2, w, .13], [-w / 2, 0, .13, l], [w / 2, 0, .13, l]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(a, c), m); q.rotation.x = -HP; q.position.set(x, .1, z); q.renderOrder = 7; g.add(q); } if (id[0] === 'g' && !robo) { const r = S.werte(S.objekt(id)).r; if (r) g.add(ring(r)); } g.userData.m = m; wahlG = g; wurzel.add(g); }
  function wahlTick() { if (!wahlG) return; const o = S.objekt(wahl); if (!o) { markiere(null); return; } const v = wahl[0] === 'g' && geraete.get(o.i); if (v && D.BAU[o.a].robo) wahlG.position.set(v.m.position.x, 0, v.m.position.z); else { const [x, y] = S.mitte(wahl); wahlG.position.set(wx(x), 0, wz(y)); } wahlG.userData.m.opacity = .7 + Math.sin(zeit * 5) * .3; wahlG.visible = !stell; }

  /* ---------- Rückmeldungen auf Aktionen ---------- */
  function schlagBild(i, kg) { const v = buchten[i], b = S.H.buchten[i]; if (!v || !b) return; const [mx, my] = S.mitte('b' + i), X = wx(mx) + zuf(-1, 1), Y = wz(my) + zuf(-.4, .4), h = v.w ? v.w.g.userData.hoehe * zuf(.4, .8) : .6; if (v.w) v.w.ruck = 1; funken(X, h, Y, 9); staub(X, .1, Y, 1, .8); const l = Object.keys(b.haufen); for (let k = 0; k < 3 && l.length; k++) wirf([X, h, Y], [wx(mx) + zuf(-1.4, 1.4), .3, wz(my) + zuf(.2, .9)], l[Math.floor(Math.random() * l.length)], { h: 1.4, d: zuf(.35, .6) }); void kg; }
  function trageBild(i, mats) { if (!S.H.buchten[i]) return; const [mx, my] = S.mitte('b' + i), p = S.H.lagerPos, l = mats && mats.length ? mats : ['stahl']; for (let k = 0; k < 12; k++) wirf([wx(mx) + zuf(-1.2, 1.2), .4, wz(my) + zuf(-.5, .8)], [wx(p.x + .5) + zuf(-1.4, 1.4), .7, wz(p.y + .5) + zuf(-1.4, 1.4)], l[k % l.length], { h: zuf(2.4, 3.6), d: zuf(.45, .7), warte: k * .022 }); }
  function verkaufBild() { const p = S.H.lagerPos, X = wx(p.x + .5), Y = wz(p.y + .5); for (let i = 0; i < 26; i++) glanz.neu({ x: X + zuf(-1.6, 1.6), y: zuf(.4, 1.2), z: Y + zuf(-1.6, 1.6), vx: zuf(-1, 1), vy: zuf(3, 6), vz: zuf(-1, 1), g: 7, t: zuf(.6, 1.1), gr: .3, gr2: .06, f: FK.gold }); }
  function jubel(id, gross) { if (id && !S.objekt(id)) return; const [x, y] = id ? S.mitte(id) : [4, 5], g = id && id[0] === 'g' && geraete.get(+id.slice(1)), X = g ? g.m.position.x : wx(x), Y = g ? g.m.position.z : wz(y); for (let i = 0; i < (gross ? 60 : 24); i++) { const w = zuf(0, 6.28), v = zuf(1, gross ? 7 : 4); glanz.neu({ x: X, y: 1, z: Y, vx: Math.sin(w) * v, vz: Math.cos(w) * v, vy: zuf(3, gross ? 11 : 7), g: 9, br: .6, t: zuf(.6, 1.5), gr: .32, gr2: .05, f: [FK.gold, FK.gruen, FK.rot, FK.blau, FK.weiss][i % 5] }); } if (g) g.auf = .55; }
  const loeschBild = id => { const g = geraete.get(+id.slice(1)); if (!g) return; for (let i = 0; i < 16; i++) dunst.neu({ x: g.m.position.x + zuf(-.5, .5), y: zuf(.5, 1.6), z: g.m.position.z + zuf(-.5, .5), vx: zuf(-1.6, 1.6), vz: zuf(-1.6, 1.6), vy: zuf(.8, 2.4), br: 1, t: zuf(.7, 1.4), gr: .5, gr2: 1.8, f: [.92, .96, 1], a: .5 }); };

  /* ---------- Bild ---------- */
  function init(c) {
    leinwand = c; ren = new THREE.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' }); ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.shadowMap.type = THREE.PCFSoftShadowMap; szene = new THREE.Scene(); szene.environment = Mo.umgebung(ren); kam = new THREE.PerspectiveCamera(28, 1, 2, 260); sonne = new THREE.DirectionalLight('#fff', 2.4); sonne.castShadow = true; const s = sonne.shadow; s.camera.left = -21; s.camera.right = 21; s.camera.top = 19; s.camera.bottom = -21; s.camera.near = 4; s.camera.far = 90; s.bias = -.0006; s.normalBias = .03; szene.add(sonne, sonne.target); hemi = new THREE.HemisphereLight('#dcebf6', '#8a7a66', .9); szene.add(hemi);
    glanz = schwarm(520, true); dunst = schwarm(300, false); szene.add(glanz.o, dunst.o); brockenNeu(); bedienung(c); bereit = true;
  }
  function einstellen(q, sch) { guete = q; schattenAn = sch; if (!ren) return; const an = sch && q > 0; ren.shadowMap.enabled = an; sonne.castShadow = an; const g = q === 2 ? 2048 : 1024; if (sonne.shadow.mapSize.x !== g) { sonne.shadow.mapSize.set(g, g); if (sonne.shadow.map) { sonne.shadow.map.dispose(); sonne.shadow.map = null; } } szene.traverse(o => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); } }); groesse(); }
  function groesse() { if (!ren) return; const r = leinwand.parentElement.getBoundingClientRect(); breite = Math.max(50, r.width); hoehe = Math.max(50, r.height); ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, [1, 1.6, 2.2][guete])); ren.setSize(breite, hoehe, false); kam.aspect = breite / hoehe; kam.updateProjectionMatrix(); const s = ren.getPixelRatio() * hoehe / (2 * Math.tan(kam.fov * PI / 360)); glanz.m.uniforms.uS.value = dunst.m.uniforms.uS.value = s; }
  function bild(dt) {
    if (!bereit || !S.H) return; zeit += dt; bildNr++; if (hofRef !== S.H) neuerHof();
    if (buchten.length > S.H.buchten.length) { for (const v of buchten) if (v) { entsorge(v.m); entsorge(v.balken); entsorge(v.zahl); if (v.w) entsorge(v.w.g); } buchten = []; }
    if (!(stell && stell.id === 'L') && (lagerG.userData.x !== S.H.lagerPos.x || lagerG.userData.y !== S.H.lagerPos.y || lagerG.position.y)) lagerOrt();
    kameraTick(dt); if (bildNr % 4 === 1) licht(); wetterTick(dt); geraeteBild(dt); for (let i = 0; i < S.H.buchten.length; i++) buchtBild(i, dt); if (bildNr % 6 === 0) { lagerBild(); const v = klemme(S.lagerVoll() / S.lagerKap(), 0, 1); lagerAnzeige.scale.y = Math.max(.01, v * 1.4); lagerAnzeige.material.color.copy(fbk(v > .9 ? '#ff4a2e' : v > .6 ? '#ffb52e' : '#3fd47a')); }
    raketeBild(dt); goldTick(dt); stellTick(); wahlTick(); fetzenTick(dt); teileTick(dt); flugTick(dt); glanz.tick(dt); dunst.tick(dt); if (guete < 2) { ren.shadowMap.autoUpdate = false; ren.shadowMap.needsUpdate = bildNr % 2 === 0; } else ren.shadowMap.autoUpdate = true; ren.render(szene, kam);
  }
  function preisSchild(f) { for (const s of preisSchilder) { const t = f(s.userData.i); s.visible = !!t; if (t) beschrifte(s, t.text, t.kann ? '#e8502a' : '#5a6570'); } }

  return { ruhe: r => { ruhig = r; }, init, bild, groesse, einstellen, auf, fokus, fokusPunkt, zeigHof, rand, ziel, ist, schirm, schirmPunkt, schirmGrund, treffer, stelle, stellEnde, stellDreh, stellNach, get stell() { return stell; }, markiere, get wahl() { return wahl; }, grundNeu: () => { if (hofRef === S.H) grundNeu(); }, preisSchild, schlagBild, trageBild, verkaufBild, jubel, loeschBild, teilFlug, raketenstart, goldLos, goldWeg: () => { if (gold) { const p = gold.h.position; funken(p.x, p.y, p.z, 40, FK.gold, 1.6); entsorge(gold.h); gold = null; } }, funken, staub, ruck, tasten, FK, wx, wz, neuLaden: () => { hofRef = null; }, get info() { return ren.info.render; }, get zeit() { return zeit; }, get startet() { return !!start; } };
})();
