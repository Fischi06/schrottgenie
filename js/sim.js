/* Schrottgenie – Simulation
   Rechnet den ganzen Betrieb: Höfe, Roboter, Maschinen, Markt, Auktionen, Aufträge, Bank.
   Kennt keine Oberfläche. Z ist der Spielstand, H der gerade offene Hof. */
'use strict';

const Spiel = (() => {
  const D = typeof Daten !== 'undefined' ? Daten : require('./daten.js').Daten;
  const B = typeof Boerse !== 'undefined' ? Boerse : require('./boerse.js');
  const GB = 9, GH = 11, TAG_S = 360, FERN = 1e9;
  const FLAECHE = [[2, 6, 5, 5], [7, 6, 2, 5], [0, 6, 2, 5], [2, 3, 5, 3], [7, 3, 2, 3], [0, 3, 2, 3], [0, 0, 9, 3]];
  let Z = null, H = null;
  let P = null;               // Probelauf: rechnet stumm mit, wie viel ein Hof ohne uns verdient
  let bieten = null;          // laufende Versteigerung
  let gast = false;           // wir schauen nur auf einem fremden Hof zu

  /* ---------- Kleinkram ---------- */
  const horcher = {};
  const auf = (e, f) => { (horcher[e] = horcher[e] || []).push(f); };
  const melde = (e, d) => { if (!P) (horcher[e] || []).forEach(f => f(d)); };
  const zuf = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const waehle = a => a[Math.floor(Math.random() * a.length)];
  const gewichtet = o => { let s = 0; for (const k in o) s += o[k]; let r = Math.random() * s; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; };
  const summe = o => { let s = 0; for (const k in o) s += o[k]; return s; };
  const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
  const zaehle = (k, n = 1) => { if (!P) Z.zaehler[k] = (Z.zaehler[k] || 0) + n; };
  const ort = (h = H) => D.standort(h.w);
  const F = (h = H) => Math.pow(D.FAKTOR, h.w);                     // Preise am Standort
  const K = (h = H) => Math.pow(D.FAKTOR * D.TEURER, h.w);          // Kosten am Standort

  /* ---------- Neuer Spielstand ---------- */
  function neuerHof(w) {
    return { w, lager: {}, lagerSt: 1, lagerPos: { x: 2, y: 6, d: 0 }, geraete: [], buchten: [{ x: 4, y: 9, d: 0, wrack: null, haufen: {} }], warte: [], grund: [true, false, false, false, false, false, false], vertraege: {}, auktionen: [], anzeigen: [], auftraege: [], wetter: { art: Object.keys(D.standort(w).wetter)[0], rest: 150 }, rakete: 0, raketenTeile: [], rate: 0, gebaut: 0 };
  }
  function neu() {
    const z = {
      v: 1, erstellt: Date.now(), zuletzt: Date.now(), zeit: 0, uhr: .3, tag: 1,
      geld: 60, umsatz: 0, stufe: 0, karten: {}, wahl: 0, turbo: 60, turboAn: false,
      teile: {}, rezepte: {}, versucht: {}, fundkiste: {}, museum: {},
      hoefe: [neuerHof(0)], hof: 0, naechste: 1,
      markt: {}, ereignis: null, ereignisIn: 200, boerse: B.neu(), konkurrent: { k: 0, anteil: 0 }, kredit: null, investor: null,
      kunden: {}, einstieg: 0, ziele: [], zaehler: {}, erfolge: {}, frei: {}, bilanz: [{}], einkommen: 0, gold: 90,
      einst: {}, spitze: 0,
    };
    for (const m of D.MATLISTE) z.markt[m] = { x: 1, d: 1, h: Array.from({ length: 40 }, () => 1) };
    lade(z);
    H.buchten[0].wrack = wrack('waschmaschine', 1, { beute: ['waschmotor', 'trommel', 'steuerung'] });
    return z;
  }
  function lade(z) {
    Z = z; H = Z.hoefe[Z.hof]; bieten = null; gast = false;
    B.setzeKonkurrent(konkurrentName());
    for (const h of Z.hoefe) for (const g of h.geraete) { g.job = null; delete g.nx; }
    felderNeu();
    return Z;
  }

  /* ---------- Geld ---------- */
  const BETRIEB = { material: 1, teile: 1, auftrag: 1, kunst: 1, filialen: 1, funde: 1 };
  function buche(art, betrag) {
    if (P) { if (art === 'material' || art === 'einkauf') P.geld += betrag; return; }
    if (betrag > 0 && Z.investor && BETRIEB[art] && art !== 'filialen') { const a = betrag * Z.investor.anteil; Z.investor.gezahlt += a; Z.geld -= a; const b0 = Z.bilanz[0]; b0.investor = (b0.investor || 0) - a; }
    Z.geld += betrag;
    const b = Z.bilanz[0]; b[art] = (b[art] || 0) + betrag;
    if (betrag > 0 && BETRIEB[art]) { Z.umsatz += betrag; zaehle('umsatz', betrag); }
    if (BETRIEB[art] && art !== 'filialen') Z._fluss = (Z._fluss || 0) + betrag;     // laufende Einnahmen, ohne einmalige Einkäufe
    Z.spitze = Math.max(Z.spitze, Z.geld);
  }
  const kann = x => Z.geld >= x - 1e-6;
  const nebenhoefe = () => Z.hoefe.reduce((s, h) => s + (h === H ? 0 : h.rate), 0);
  const proMinute = () => Math.max(0, (Z.einkommen + nebenhoefe()) * 60);
  const massstab = () => Math.max(proMinute(), 150 * F(Z.hoefe[Z.hoefe.length - 1]) * .6);     // Bezugsgröße für Belohnungen und Limits

  /* ---------- Dauerboni ---------- */
  const karte = k => Z.karten[k] || 1;
  function museum(k) { let s = 0; for (const id in Z.museum) { const b = D.FUND[id].b[k]; if (b) s += b * (1 + .5 * (Z.museum[id] - 1)); } return s; }
  const nacht = () => P ? false : (Z.uhr < .2 || Z.uhr > .82);
  const wetter = () => P ? { sonne: .8, kuehl: 0 } : D.WETTER[H.wetter.art];
  const turbo = () => !P && Z.turboAn ? 2 : 1;
  const uebernahmeBonus = () => Math.pow(1.25, Z.konkurrent.k) * (1 + .02 * Z.konkurrent.anteil / 10);
  const mTempo = () => karte('tempo') * (1 + museum('tempo')) * turbo() * (nacht() ? 1 + museum('nacht') : 1);
  const mPreis = () => karte('preis') * (1 + museum('preis')) * uebernahmeBonus();
  const mRobo = () => karte('robo') * (1 + museum('robo'));
  const mBau = () => karte('bau');
  const luft = () => ort().stil !== 'mond' && ort().stil !== 'planet';

  /* ---------- Stufen ---------- */
  const meilen = L => { let n = 0; for (const m of [10, 25, 50, 75, 100]) if (L >= m) n++; return L >= 150 ? n + Math.floor((L - 100) / 50) : n; };
  const naechsteMeile = L => { for (const m of [10, 25, 50, 75, 100]) if (L < m) return m; return 100 + 50 * (Math.floor((L - 100) / 50) + 1); };
  const stufenFaktor = L => (1 + .1 * (L - 1)) * Math.pow(2, meilen(L));
  const sternFaktor = s => Math.pow(1.2, s);
  const reihe = (basis, r, L, n) => basis * Math.pow(r, L - 1) * (Math.pow(r, n) - 1) / (r - 1);
  const wieViele = (basis, r, L, geld) => Math.max(0, Math.floor(Math.log(geld * (r - 1) / (basis * Math.pow(r, L - 1)) + 1) / Math.log(r) + 1e-9));

  /* ---------- Maschinenwerte ---------- */
  const hatMusik = g => g.teile.some(p => D.TEILE[p.t].q === 'musik');
  function rechneWerte(a, teile, st, opt = {}) {
    const b = D.BAU[a]; let t = 1, k = 1, w = 0, ewig = false, r = b.r || 0;
    const so = wetter().sonne;
    for (const p of teile) {
      const d = D.TEILE[p.t], s = sternFaktor(p.s || 0); let dt = d.t * s;
      if (d.q === 'sonne') dt *= nacht() ? .5 : so >= .9 ? 1.8 : so < .5 ? .5 : 1;
      if (d.q === 'zock' && nacht()) dt *= 1.4;
      t *= dt; k *= d.k * s; w += d.w; if (d.q === 'ewig') ewig = true; if (d.r) r = d.r;
    }
    const n = teile.length || 1; t = Math.pow(t, 1 / n); k = Math.pow(k, 1 / n);
    const nb = opt.nb || []; let nf = 1; for (const x of nb) nf += x[1];
    const fs = stufenFaktor(st || 1), m = Math.max(.2, nf) * (opt.roh ? 1 : mTempo() * (b.robo ? mRobo() : 1));
    const kuehl = 3 + (opt.kuehl || 0) + wetter().kuehl + museum('kuehl');
    return { t: t * m, k, fs, w: w * karte('kuehl'), kuehl, ewig, r, nb, leistung: b.roh * t * m * k * fs };
  }
  function werte(g) {
    if (g._w && g._wt > 0) return g._w;
    const nb = []; let kuehl = 0, gleich = 0;
    if (!D.BAU[g.a].robo) for (const o of H.geraete) {
      if (o === g || D.BAU[o.a].robo || Math.abs(o.x - g.x) > 1 || Math.abs(o.y - g.y) > 1) continue;
      if (hatMusik(o)) nb.push([['Musik', 'Music'], .1]);
      if (o.a === 'luefter' && luft()) kuehl += 2.4 * Math.pow(rechneWerte('luefter', o.teile, o.st, { roh: true }).leistung, .3);
      for (const R of D.NACHBAR) if (R.a.includes(g.a) && (R.gleich ? o.a === g.a && gleich++ < 2 : R.b.includes(o.a))) nb.push([R.x, R.w]);
    }
    g._w = rechneWerte(g.a, g.teile, g.st, { nb, kuehl }); g._w.luefter = kuehl > 0; g._wt = .6;
    if (g.schleuder > 0) { g._w.t *= 2; g._w.leistung *= 2; g._wt = Math.min(g._wt, g.schleuder); }
    return g._w;
  }
  const fahrwerte = g => { const w = werte(g), v = 1.6 * klemme(Math.pow(w.t, .5) * Math.pow(w.fs, .12), .6, 4.2) * (wetter().robo || 1); return { v, kap: D.BAU[g.a].roh * w.k * w.t * w.fs * (1 + museum('last')) / (v / 1.6) }; };
  const arbeitet = g => !g.heiss;

  /* ---------- Raster und Wege ---------- */
  const zelle = (x, y) => y * GB + x;
  const besitzt = (x, y) => { for (let i = 0; i < 7; i++) if (H.grund[i]) { const f = FLAECHE[i]; if (x >= f[0] && x < f[0] + f[2] && y >= f[1] && y < f[1] + f[3]) return true; } return false; };
  function mass(id, d) { if (id === 'L') return [2, 2]; if (id[0] === 'b') return d ? [1, 2] : [2, 1]; return [1, 1]; }
  function objekt(id) { return id === 'L' ? H.lagerPos : id[0] === 'b' ? H.buchten[+id.slice(1)] : H.geraete.find(g => g.i === +id.slice(1)); }
  const gid = g => 'g' + g.i;
  function mitte(id) { const o = objekt(id), [b, h] = mass(id, o.d); if (o.px !== undefined) return [o.px, o.py]; /* Roboter fahren herum und haben keinen festen Platz */ return [o.x + (b - 1) / 2, o.y + (h - 1) / 2]; }
  let belegt = null, felder = {}, wege = {}, haupt = null;
  const flute = (b, start) => { const n = new Int8Array(GB * GH), q = start.slice(); q.forEach(c => { n[c] = 1; }); for (let i = 0; i < q.length; i++) { const c = q[i], x = c % GB, y = (c - x) / GB; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, e = y + dy; if (a >= 0 && e >= 0 && a < GB && e < GH && !b[zelle(a, e)] && !n[zelle(a, e)]) { n[zelle(a, e)] = 1; q.push(zelle(a, e)); } } } return n; };
  function felderNeu() {
    felder = {}; wege = {}; haupt = null; belegt = new Int8Array(GB * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GB; x++) if (!besitzt(x, y)) belegt[zelle(x, y)] = 2;
    const setze = id => { const o = objekt(id), [b, h] = mass(id, o.d); for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) belegt[zelle(o.x + x, o.y + y)] = 1; };
    setze('L'); H.buchten.forEach((_, i) => setze('b' + i)); H.geraete.forEach(g => { if (!D.BAU[g.a].robo) setze(gid(g)); g._wt = 0; });
    haupt = besteFlaeche(belegt, alleObjekte().map(id => randzellen(id)), true) || flute(belegt, []);
  }
  const alleObjekte = () => ['L', ...H.buchten.map((_, i) => 'b' + i), ...H.geraete.filter(g => !D.BAU[g.a].robo).map(gid)];
  /* Maschinen können den Hof in getrennte Hälften teilen. Gefahren wird in der Hälfte, die alles berührt.
     raender[0] gehört zum Lager. Mit bestesNehmen gibt es notfalls die Hälfte mit den meisten Treffern. */
  function besteFlaeche(b, raender, bestesNehmen) {
    let best = null, bn = 0; const war = new Int8Array(GB * GH);
    for (const s of raender[0]) {
      if (war[s]) continue; const n = flute(b, [s]); let t = 0; for (let c = 0; c < n.length; c++) if (n[c]) war[c] = 1;
      for (const l of raender) if (l.some(c => n[c])) t++;
      if (t > bn) { bn = t; best = n; }
    }
    return bestesNehmen || bn === raender.length ? best : null;
  }
  const rand4 = (o, b, h) => { const r = []; for (let i = 0; i < b; i++) r.push([o.x + i, o.y - 1], [o.x + i, o.y + h]); for (let i = 0; i < h; i++) r.push([o.x - 1, o.y + i], [o.x + b, o.y + i]); return r; };
  /* Würde das hier Roboter einsperren oder etwas unerreichbar machen? */
  function versperrt(id, x, y, d, m) {
    const c = belegt.slice(), alle = alleObjekte(), raender = [];
    const [b, h] = m || mass(id, d); if (id) { const o = objekt(id), [ob, oh] = mass(id, o.d); for (let j = 0; j < oh; j++) for (let i = 0; i < ob; i++) c[zelle(o.x + i, o.y + j)] = 0; }
    for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) c[zelle(x + i, y + j)] = 1;
    const freie = l => l.filter(([a, e]) => a >= 0 && e >= 0 && a < GB && e < GH && !c[zelle(a, e)]).map(z => zelle(...z));
    for (const a of alle) { const o = a === id ? { x, y } : objekt(a), [mb, mh] = a === id ? [b, h] : mass(a, o.d); raender.push(freie(rand4(o, mb, mh))); }
    if (!id) raender.push(freie(rand4({ x, y }, b, h)));
    return !besteFlaeche(c, raender);
  }
  const stellbar = (id, x, y, d, m) => kannStellen(id, x, y, d, m) ? (versperrt(id, x, y, d, m) ? 'weg' : 'ja') : 'nein';
  function kannStellen(id, x, y, d, neuesMass) {
    const [b, h] = neuesMass || mass(id, d), o = id ? objekt(id) : null, om = o ? mass(id, o.d) : null;
    for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) {
      const cx = x + i, cy = y + j; if (cx < 0 || cy < 0 || cx >= GB || cy >= GH) return false;
      const c = belegt[zelle(cx, cy)]; if (c === 2) return false;
      if (c === 1 && !(o && cx >= o.x && cx < o.x + om[0] && cy >= o.y && cy < o.y + om[1])) return false;
    }
    return true;
  }
  function randzellen(id) {
    const o = objekt(id), [b, h] = mass(id, o.d), r = [];
    const nimm = (x, y) => { if (x >= 0 && y >= 0 && x < GB && y < GH && !belegt[zelle(x, y)] && (!haupt || haupt[zelle(x, y)])) r.push(zelle(x, y)); };
    for (let i = 0; i < b; i++) { nimm(o.x + i, o.y - 1); nimm(o.x + i, o.y + h); }
    for (let i = 0; i < h; i++) { nimm(o.x - 1, o.y + i); nimm(o.x + b, o.y + i); }
    return r;
  }
  const RICHTUNG = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  const frei = (x, y) => x >= 0 && y >= 0 && x < GB && y < GH && !belegt[zelle(x, y)];
  function feld(id) {
    if (felder[id]) return felder[id];
    const f = new Float32Array(GB * GH).fill(FERN), q = randzellen(id); q.forEach(c => { f[c] = 0; });
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % GB, y = (c - x) / GB;
      for (const [dx, dy, k] of RICHTUNG) if (frei(x + dx, y + dy) && (k === 1 || (frei(x + dx, y) && frei(x, y + dy)))) { const n = zelle(x + dx, y + dy); if (f[c] + k < f[n] - 1e-4) { f[n] = f[c] + k; q.push(n); } }
    }
    return felder[id] = f;
  }
  function weg(a, b) { const s = a + '>' + b; if (wege[s] !== undefined) return wege[s]; const f = feld(b); let m = FERN; for (const c of randzellen(a)) m = Math.min(m, f[c]); return wege[s] = m; }
  const zelleVon = g => { let x = Math.round(g.px), y = Math.round(g.py); if (frei(x, y) && haupt[zelle(x, y)]) return zelle(x, y); let b = -1, bd = FERN; for (let c = 0; c < belegt.length; c++) if (haupt[c]) { const d = Math.hypot(c % GB - g.px, Math.floor(c / GB) - g.py); if (d < bd) { bd = d; b = c; } } return b; };

  /* Läuft dem Abstandsfeld nach. Ergebnis: übrige Zeit, wenn angekommen, sonst -1. */
  function lauf(g, f, v, zeit) {
    let s = v * zeit, n = 0;
    while (n++ < 60) {
      if (g.nx === undefined) {
        const c = zelleVon(g); if (c < 0 || f[c] >= FERN) return -2;
        const x = c % GB, y = (c - x) / GB;
        if (f[c] === 0 && Math.hypot(g.px - x, g.py - y) < .02) return s / v;
        let bx = x, by = y, bw = f[c];
        if (Math.hypot(g.px - x, g.py - y) < .75) for (const [dx, dy, k] of RICHTUNG) if (frei(x + dx, y + dy) && (k === 1 || (frei(x + dx, y) && frei(x, y + dy)))) { const w = f[zelle(x + dx, y + dy)]; if (w < bw - 1e-3) { bw = w; bx = x + dx; by = y + dy; } }
        g.nx = bx; g.ny = by;
      }
      const dx = g.nx - g.px, dy = g.ny - g.py, d = Math.hypot(dx, dy);
      if (d > .001) g.w = Math.atan2(dx, dy);
      if (s >= d) { g.px = g.nx; g.py = g.ny; s -= d; g.nx = undefined; if (f[zelle(g.px, g.py)] === 0) return s / v; }
      else { g.px += dx / d * s; g.py += dy / d * s; return -1; }
    }
    return -1;
  }

  /* ---------- Lager ---------- */
  const lagerKap = () => 1600 * Math.pow(1.6, H.lagerSt - 1) * karte('lager');
  const lagerVoll = () => summe(H.lager);
  const lagerFrei = () => Math.max(0, lagerKap() - lagerVoll());
  function insLager(m, kg) { const n = Math.min(kg, lagerFrei()); if (n > 0) { H.lager[m] = (H.lager[m] || 0) + n; if (P) P.lager[m] = (P.lager[m] || 0) + n; } return n; }

  /* ---------- Markt ---------- */
  function ereignisPreis(m) { const e = Z.ereignis; return e && !P ? (D.EREIGNIS.find(x => x.id === e.id).preis || {})[m] || 1 : 1; }
  const preis = m => { const M = Z.markt[m], x = P ? 1 : M.x * M.d; return D.MATERIAL[m].p * x * ereignisPreis(m) * mPreis() * F() * (m === 'zwerg' ? 1 + museum('zwerg') : 1); };
  const kurs = m => { const M = Z.markt[m]; return M.x * M.d * ereignisPreis(m); };
  function markt(dt) {
    Z._mt = (Z._mt || 0) + dt;
    while (Z._mt >= 2) {
      Z._mt -= 2; Z._mn = (Z._mn || 0) + 1;
      for (const m of D.MATLISTE) {
        const M = Z.markt[m]; M.x = klemme(M.x + (1 - M.x) * .018 + (Math.random() + Math.random() + Math.random() - 1.5) * .05, .55, 1.6); M.d += (1 - M.d) * .035;
        if (Z._mn % 3 === 0) { M.h.push(+(kurs(m)).toFixed(3)); if (M.h.length > 40) M.h.shift(); }
      }
    }
  }
  function verkaufe(m, kg, vonHand) {
    kg = Math.min(kg, H.lager[m] || 0); if (kg <= 0) return 0;
    const teil = kg / Math.max(1, lagerKap()), druck = klemme(teil * .35, 0, .3), g = kg * preis(m) * (1 - druck / 2);
    H.lager[m] -= kg; if (H.lager[m] < 1e-6) delete H.lager[m];
    if (!P) Z.markt[m].d = Math.max(.5, Z.markt[m].d * (1 - druck));
    buche('material', g); if (vonHand) { zaehle('verkauft', kg); melde('verkauf', { m, kg, g }); }
    return g;
  }
  function verkaufeAlles() { let g = 0; for (const m of Object.keys(H.lager)) g += verkaufe(m, Math.max(0, H.lager[m] - reserviert(m)), true); return g; }
  const reserviert = m => lagerVoll() > lagerKap() * .92 ? 0 : H.auftraege.reduce((s, a) => s + (a.an && a.m === m ? a.kg : 0), 0);

  /* ---------- Teile ---------- */
  const tkey = (t, s = 0) => t + ':' + s;
  const tles = k => { const [t, s] = k.split(':'); return { t, s: +s }; };
  const teilWert = (t, s = 0) => { const e = Z.ereignis && !P ? D.EREIGNIS.find(x => x.id === Z.ereignis.id).teil : null; return D.TEILE[t].p * Math.pow(3.2, s) * F() * Math.sqrt(mPreis()) * (e ? e[D.TEILE[t].tag] || 1 : 1); };
  function gibTeil(t, s = 0, n = 1, stumm) {
    if (P) { P.teile[tkey(t, s)] = (P.teile[tkey(t, s)] || 0) + n; return; }
    const k = tkey(t, s), erstes = !Z.zaehler['teil:' + t]; Z.teile[k] = (Z.teile[k] || 0) + n; zaehle('teil:' + t, n);
    if (Z.teile[k] > 999) { buche('teile', (Z.teile[k] - 999) * teilWert(t, s)); Z.teile[k] = 999; }
    if (!stumm) melde('teil', { t, s, n, erstes });
  }
  function nimmTeil(k, n = 1) { if ((Z.teile[k] || 0) < n) return false; Z.teile[k] -= n; if (!Z.teile[k]) delete Z.teile[k]; return true; }
  function verkaufeTeil(k, n = 1) { n = Math.min(n, Z.teile[k] || 0); if (!n || !nimmTeil(k, n)) return 0; const { t, s } = tles(k), g = teilWert(t, s) * n; buche('teile', g); melde('verkauf', { teil: k, n, g }); return g; }
  function verkaufeTeile(liste) { let g = 0; for (const [k, n] of liste) { const m = Math.min(n, Z.teile[k] || 0); if (m > 0 && nimmTeil(k, m)) { const { t, s } = tles(k); g += teilWert(t, s) * m; } } if (g) { buche('teile', g); melde('verkauf', { teil: true, g }); } return g; }
  function einschmelzen(k, n = 1) {     // Teil wird zu Rohstoff
    n = Math.min(n, Z.teile[k] || 0); if (!n || !nimmTeil(k, n)) return null;
    const { t, s } = tles(k), d = D.TEILE[t], w = d.p * Math.pow(3, s) * n * .7;
    const mix = d.tag === 'ELEKTRONIK' || d.tag === 'SENSOR' ? { elektronik: .8, kupfer: .2 } : d.tag === 'MOTOR' || d.tag === 'MAGNET' || d.tag === 'ENERGIE' ? { kupfer: .8, stahl: .2 } : { alu: .5, stahl: .5 };
    const r = {}; for (const m in mix) { const kg = w * mix[m] / D.MATERIAL[m].p; r[m] = insLager(m, kg); }
    melde('schmelz', r); return r;
  }
  function verschmelze(k, alle, stumm) {       // drei gleiche werden eins mit Stern
    let n = Math.floor((Z.teile[k] || 0) / 3); if (!n) return 0; if (!alle) n = 1;
    nimmTeil(k, n * 3); const { t, s } = tles(k); gibTeil(t, s + 1, n, true); zaehle('verschmolzen', n); if (!stumm) melde('verschmolzen', { t, s: s + 1, n }); return n;
  }
  function verschmelzeAlles(stumm) { let n = 0, weiter = true; while (weiter) { weiter = false; for (const k of Object.keys(Z.teile)) if (Z.teile[k] >= 3) { n += verschmelze(k, true, stumm); weiter = true; } } return n; }

  /* ---------- Wracks ---------- */
  const einheit = w => summe(D.WRACK[w].m);
  const rohwert = w => { let s = 0; const m = D.WRACK[w].m; for (const k in m) s += m[k] * D.MATERIAL[k].p; return s; };
  const FINDBAR = i => Object.keys(D.TEILE).filter(t => !(D.TEILE[t].ab > i));
  function wrack(w, n = 1, opt = {}) {
    const W = D.WRACK[w], beute = [], nase = karte('nase') * (1 + museum('teil'));
    if (opt.beute) opt.beute.forEach(t => beute.push([t, 0, 1]));
    else {
      const liste = W.l.slice();
      if (W.zufall) { const f = FINDBAR(H.w); for (let i = 0; i < W.zufall; i++) { let t = waehle(f); if (D.TEILE[t].s >= 2 && Math.random() < .5) t = waehle(f); liste.push([t, .6]); } }
      for (const [t, c] of liste) { const e = n * c * nase; let k = e < 1 ? (Math.random() < e ? 1 : 0) : Math.round(Math.pow(e, .4) * zuf(.8, 1.3)); if (k > 0) beute.push([t, 0, k]); }
      if (beute.length > 1) beute.sort(() => Math.random() - .5);
    }
    const kg = einheit(w) * n * (opt.leicht || 1);
    let fund = null;
    if (!P && !opt.beute && Z.frei.museum && Z.zeit > (Z.fundAb || 0) && Math.random() < (W.fund || .022) * Math.pow(n, .25) * karte('nase') * (1 + museum('fund')) * (H.wetter.art === 'leuchten' ? 2 : 1) * .8) { fund = zufallsfund(); Z.fundAb = Z.zeit + 170 / Math.sqrt(karte('nase') * (1 + museum('fund'))); }     // Fundstücke bleiben etwas Besonderes
    return { i: P ? 0 : Z.naechste++, w, n, kg, rest: kg, beute, anz: beute.length, fund, geschenk: opt.geschenk };
  }
  function zufallsfund() { const l = Object.keys(D.FUND).filter(f => D.FUND[f].w <= H.w), neue = l.filter(f => !Z.museum[f] && !Z.fundkiste[f]); return neue.length && Math.random() < .8 ? waehle(neue) : waehle(l); }
  const warteKap = () => 3 + H.buchten.length;
  function liefere(w) { if (H.warte.length >= warteKap()) return false; H.warte.push(w); melde('unterwegs', w); return true; }

  const haufenKap = i => 420 + 40 * kranLeistung(i);
  function kranLeistung(i) { let s = 0; for (const g of H.geraete) if (g.a === 'greifkran' && inReichweite(g, 'b' + i)) s += werte(g).leistung; return s; }
  function inReichweite(g, id) { const [x, y] = mitte(id); return Math.hypot(x - g.x, y - g.y) <= werte(g).r + .35; }
  const zerlegeRate = () => { let s = 0; for (const g of H.geraete) if (g.a === 'greifkran' || g.a === 'schrauber') s += werte(g).leistung; return s; };

  /* Nimmt kg vom Wrack, legt sie auf den Haufen, gibt Teile frei */
  function zerlege(i, kg, wer) {
    const b = H.buchten[i], w = b.wrack; if (!w || b.kommt > 0) return 0;
    const platz = haufenKap(i) - summe(b.haufen); kg = Math.min(kg, w.rest, wer === 'hand' ? Math.max(platz, 60) : platz); if (kg <= 0) return 0;
    const m = D.WRACK[w.w].m, ges = einheit(w.w), sb = sammlerBonus(i);
    for (const k in m) { let x = kg * m[k] / ges; if (k === 'kupfer') x *= 1 + sb + museum('kupfer'); if (k === 'elektronik') x *= 1 + sb + museum('elektro'); if (k === 'titan') x *= 1 + museum('titan'); b.haufen[k] = (b.haufen[k] || 0) + x; }
    w.rest -= kg; zaehle('verarbeitet', kg); if (w.gold > 0 && !P) buche('clan', w.gold * kg / w.kg);     // Sonderposten zahlen beim Zerlegen direkt aus
    const fort = 1 - w.rest / w.kg;
    while (w.beute.length && fort >= (w.anz - w.beute.length + 1) / (w.anz + .6)) { const [t, s, n] = w.beute.shift(); gibTeil(t, s, n); melde('beute', { b: i, t, n }); }
    if (w.rest <= .01) {
      while (w.beute.length) { const [t, s, n] = w.beute.shift(); gibTeil(t, s, n); melde('beute', { b: i, t, n }); }
      if (w.fund && !P) { Z.fundkiste[w.fund] = (Z.fundkiste[w.fund] || 0) + 1; melde('fund', { id: w.fund, b: i }); }
      if (sb > 0 && Math.random() < .25 + sb * .2) { const l = D.WRACK[w.w].l; if (l.length) { const t = waehle(l)[0]; gibTeil(t); melde('beute', { b: i, t, n: 1 }); } }
      zaehle('zerlegt', w.n); zaehle('zerlegt:' + w.w, w.n); if (w.geschenk) zaehle('geschenk'); if (w.clan) melde('sonderFertig', { b: i, w });
      b.wrack = null; b.pause = P ? 0 : .5; melde('zerlegt', { b: i, w });
    }
    return kg;
  }
  function sammlerBonus(i) { let s = 0; for (const g of H.geraete) if (g.a === 'sammler' && arbeitet(g) && inReichweite(g, 'b' + i)) s += .1 * Math.pow(werte(g).leistung, .3); return Math.min(s, 2.5); }

  /* Handarbeit bleibt immer nützlich: Der Schlag wächst mit den Kränen mit. */
  const schlagKg = () => Math.max(10 * (1 + .1 * Z.stufe), .4 * zerlegeRate()) * karte('hand');
  function schlag(i) { const kg = zerlege(i, schlagKg(), 'hand'); if (kg > 0) zaehle('schlag'); return kg; }
  const griffKg = () => Math.max(60 * (1 + .1 * Z.stufe), H.geraete.reduce((s, g) => s + (g.a === 'traeger' ? fahrwerte(g).kap : 0), 0) * .7) * karte('hand');
  function aufheben(i) {
    const b = H.buchten[i]; let rest = Math.min(griffKg(), lagerFrei()), ges = 0; if (rest <= 0) { melde('voll'); return 0; }
    const sum = summe(b.haufen), q = Math.min(1, rest / sum);
    for (const m in b.haufen) { const kg = b.haufen[m] * q; b.haufen[m] -= kg; if (b.haufen[m] < .001) delete b.haufen[m]; ges += insLager(m, kg); }
    zaehle('getragen', ges); return ges;
  }

  /* ---------- Maschinen ---------- */
  const einKap = g => Math.max(werte(g).leistung * (g.a === 'zwergomat' ? 5 : 1) * 10, tragMax() * 1.15);
  const ausKap = g => { const b = D.BAU[g.a]; return einKap(g) * (b.aus ? Object.values(b.aus)[0][1] : .2); };
  let _tm = 0, _tz = -1;
  const tragMax = () => { if (_tz === Z.zeit && !P) return _tm; _tm = 60; for (const g of H.geraete) if (g.a === 'traeger') _tm = Math.max(_tm, fahrwerte(g).kap); else if (g.a === 'magnetkran') _tm = Math.max(_tm, werte(g).leistung); _tz = Z.zeit; return _tm; };
  const nimmtAn = (g, m) => g.a === 'zwergomat' ? (m === 'stahlballen' || m === 'granulat') : !!(D.BAU[g.a].aus && D.BAU[g.a].aus[m]);

  function maschine(g, dt) {
    const b = D.BAU[g.a], w = werte(g); g._wt -= dt; let aktiv = 0;
    if (g.schleuder > 0) g.schleuder -= dt;
    else if (!P && !g.heiss && g._akt > .3 && Math.random() < dt / 70 && g.teile.some(p => D.TEILE[p.t].q === 'schleudern')) { g.schleuder = 10; g._wt = 0; melde('schleudern', g); }
    if (!g.heiss) {
      if (b.aus) {
        let rest = w.leistung * dt; const frei = ausKap(g) - summe(g.aus); let platz = Math.max(0, frei);
        for (const m in b.aus) { const [z, q] = b.aus[m], kg = Math.min(rest, g.ein[m] || 0, platz / q); if (kg > 0) { g.ein[m] -= kg; if (g.ein[m] < 1e-6) delete g.ein[m]; g.aus[z] = (g.aus[z] || 0) + kg * q; rest -= kg; platz -= kg * q; zaehle('mat:' + z, kg * q); } }
        aktiv = 1 - rest / (w.leistung * dt);
      } else if (g.a === 'zwergomat') {
        const n = Math.min(w.leistung * dt, (g.ein.stahlballen || 0) / 4, g.ein.granulat || 0, Math.max(0, ausKap(g) - (g.aus.zwerg || 0)));
        if (n > 0) { g.ein.stahlballen -= n * 4; g.ein.granulat -= n; g.aus.zwerg = (g.aus.zwerg || 0) + n; zaehle('mat:zwerg', n); } aktiv = n / (w.leistung * dt);
      } else if (g.a === 'greifkran') {
        let rest = w.leistung * dt; g._ziel = -1;
        for (let i = 0; i < H.buchten.length && rest > 1e-6; i++) if (H.buchten[i].wrack && inReichweite(g, 'b' + i)) { const k = zerlege(i, rest); if (k > 0) { rest -= k; g._ziel = i; } }
        aktiv = 1 - rest / (w.leistung * dt);
      } else if (g.a === 'magnetkran') aktiv = magnetkran(g, w, dt);
      else if (g.a === 'laster') aktiv = laster(g, w, dt);
      else aktiv = g.a === 'sammler' ? (H.buchten.some((x, i) => x.wrack && inReichweite(g, 'b' + i)) ? 1 : 0) : g.a === 'luefter' ? (luft() ? 1 : 0) : 1;
    }
    g._akt = (g._akt || 0) + (aktiv - (g._akt || 0)) * Math.min(1, dt * 2.5);
    // Hitze
    if (w.ewig) { g.hitze = 0; g.heiss = false; return; }
    const d = (w.w - w.kuehl) * .014 * aktiv - (aktiv < .1 || g.heiss ? .05 + w.kuehl * .006 : 0);
    g.hitze = klemme((g.hitze || 0) + d * dt, 0, 1);
    if (!g.heiss && g.hitze >= 1) { g.heiss = true; melde('heiss', g); } else if (g.heiss && g.hitze <= .25) g.heiss = false;
  }
  function loesche(g) { if (!g || !(g.hitze > .1)) return false; g.hitze = g.heiss ? .2 : 0; g.heiss = false; melde('geloescht', g); return true; }

  /* ---------- Transport ---------- */
  function quellen(g, radius) {
    const l = [];
    H.buchten.forEach((b, i) => { const f = Math.min(1.2, summe(b.haufen) / haufenKap(i)), ges = summe(b.haufen); for (const m in b.haufen) if (b.haufen[m] > .01) l.push({ id: 'b' + i, m, kg: b.haufen[m], f, voll: 1 + 14 * f * f * b.haufen[m] / ges }); });
    for (const o of H.geraete) if (o.aus) for (const m in o.aus) if (o.aus[m] > 1e-5) l.push({ id: gid(o), m, kg: o.aus[m], voll: 2.2, ak: ausKap(o) });
    return radius ? l.filter(q => inReichweite(g, q.id)) : l;
  }
  function vergeben(id, m, ph, ohne) { let s = 0; for (const o of H.geraete) if (o !== ohne && o.job && o.job.m) { if (ph === 0 ? (o.job.ph < 2 && o.job.q === id && o.job.m === m) : o.job.z === id) s += ph === 0 ? o.job.kg : (o.job.ph < 2 ? (o.job.m === m ? o.job.kg : 0) : (o.last && o.last[m]) || 0); } return s; }
  function zielFuer(m, von, g, radius) {
    let best = null, bs = FERN;
    for (const o of H.geraete) if (nimmtAn(o, m) && gid(o) !== von && !o.heiss) {
      if (radius && !inReichweite(g, gid(o))) continue;
      const ek = einKap(o), fr = ek - (o.ein[m] || 0) - vergeben(gid(o), m, 1, g) - (D.BAU[o.a].aus ? summe(o.ein) - (o.ein[m] || 0) : 0); if (fr < ek * .1) continue;
      const w = radius ? 0 : weg(von, gid(o)); if (w >= FERN) continue;
      const s = w + (1 - fr / ek) * 5; if (s < bs) { bs = s; best = { id: gid(o), frei: fr }; }
    }
    if (!best && lagerFrei() > .5 && (!radius || inReichweite(g, 'L')) && (radius || weg(von, 'L') < FERN)) best = { id: 'L', frei: lagerFrei() };
    return best;
  }
  function suche(g, kap, v, radius) {
    const c = radius ? 0 : zelleVon(g), qs = quellen(g, radius);
    for (let runde = 0; runde < 2; runde++) {
      let best = null, bw = 0;
      for (const q of qs) {
        const da = q.kg - vergeben(q.id, q.m, 0, g), kg = Math.min(da, kap); if (kg <= 1e-5) continue;
        if (runde === 0 && !(q.f > .6) && kg < Math.min(kap * .3, (q.ak || FERN) * .35)) continue;
        const dq = radius ? 0 : feld(q.id)[c]; if (dq >= FERN) continue;
        const z = zielFuer(q.m, q.id, g, radius); if (!z) continue;
        const zeit = radius ? 1 : (dq + weg(q.id, z.id)) / v + .9, wert = D.MATERIAL[q.m].p * (q.f > .6 ? Math.max(Math.min(kg, z.frei), kap * .5) : Math.min(kg, z.frei)) * (z.id === 'L' ? 1 : 1.7) * q.voll / zeit;
        if (wert > bw) { bw = wert; best = { ph: 0, q: q.id, z: z.id, m: q.m, kg: Math.min(kg, z.frei) }; }
      }
      if (best) return best;
    }
    return null;
  }
  const quellHaufen = id => id[0] === 'b' ? (H.buchten[+id.slice(1)] || {}).haufen : (objekt(id) || {}).aus;
  function aufladen(g, j, kap) {
    const h = quellHaufen(j.q), last = {}; let frei = kap; if (!h) return last;
    const nimm = (m, max) => { const kg = Math.min(h[m] || 0, frei, max); if (kg > 1e-6) { h[m] -= kg; if (h[m] < 1e-6) delete h[m]; last[m] = (last[m] || 0) + kg; frei -= kg; } };
    nimm(j.m, FERN);
    // Restplatz füllen: was ohnehin zum selben Ziel muss, kommt mit
    if (frei > kap * .1) for (const m of Object.keys(h)) { if (m === j.m) continue; if (j.z === 'L' ? !H.geraete.some(o => nimmtAn(o, m) && !o.heiss) : nimmtAn(objekt(j.z) || { a: 'x' }, m)) nimm(m, FERN); }
    if (g.teile.some(p => D.TEILE[p.t].q === 'trick') && Math.random() < .12) { const m = j.m, kg = Math.min(h[m] || 0, kap); if (kg > 1e-6) { h[m] -= kg; last[m] = (last[m] || 0) + kg; melde('trick', g); } }
    return last;
  }
  function abladen(g, z) {
    const o = z === 'L' ? null : objekt(z); let rest = 0;
    for (const m in g.last) { let kg = g.last[m]; if (z === 'L') kg -= insLager(m, kg); else if (o && nimmtAn(o, m)) { const n = Math.min(kg, Math.max(0, einKap(o) * 1.25 - (o.ein[m] || 0))); o.ein[m] = (o.ein[m] || 0) + n; kg -= n; } if (kg > 1e-5) { g.last[m] = kg; rest += kg; } else delete g.last[m]; }
    return rest;
  }
  function roboter(g, dt) {
    const { v, kap } = fahrwerte(g); g._wt -= dt; let t = dt, n = 0, warte = 0; g._kap = kap;
    while (t > 1e-6 && n++ < 30) {
      const j = g.job;
      if (!j) {
        if (g.last && summe(g.last) > 1e-4) { const m = Object.keys(g.last)[0], z = zielFuer(m, 'L', g); if (z) g.job = { ph: 2, z: z.id, m }; else { warte = t; break; } }
        else { g.last = null; g.job = suche(g, kap, v); if (!g.job) { warte = t; break; } }
        continue;
      }
      if (j.ph === 0) { const r = lauf(g, feld(j.q), v, t); if (r === -2) { g.job = null; warte = t; break; } if (r < 0) break; t = r; j.ph = 1; j.t = .32 / turbo(); }
      if (j.ph === 1) { if (j.t > t) { j.t -= t; break; } t -= j.t; g.last = aufladen(g, j, kap); if (!summe(g.last)) { g.job = null; continue; } j.ph = 2; melde('geladen', g); }
      if (j.ph === 2) { if (j.z !== 'L' && !objekt(j.z)) { g.job = null; continue; } const r = lauf(g, feld(j.z), v, t); if (r === -2) { g.job = null; warte = t; break; } if (r < 0) break; t = r; j.ph = 3; j.t = .32 / turbo(); }
      if (j.ph === 3) { if (j.t > t) { j.t -= t; break; } t -= j.t; const rest = abladen(g, j.z); g.job = null; melde('abgeladen', g); if (rest > 1e-3 && j.z === 'L') { warte = t; break; } if (!rest) g.last = null; }
    }
    g._akt = (g._akt || 0) + ((1 - warte / dt) - (g._akt || 0)) * Math.min(1, dt);
    g._voll = warte > 0 && !!g.last;
  }
  function schrauber(g, dt) {
    const w = werte(g), v = fahrwerte(g).v; g._wt -= dt; g._ziel = -1; let aktiv = 0;
    const heiss = H.geraete.find(o => o.heiss && !D.BAU[o.a].robo && feld(gid(o))[zelleVon(g)] < FERN);
    let id = heiss ? gid(heiss) : null;
    if (!id) { let bd = FERN; H.buchten.forEach((b, i) => { if (b.wrack && summe(b.haufen) < haufenKap(i) * .98) { const d = feld('b' + i)[zelleVon(g)]; if (d < bd) { bd = d; id = 'b' + i; } } }); }
    if (id) { if (g._nach !== id) { g._nach = id; } const r = lauf(g, feld(id), v, dt); if (r >= 0 || r === -1 && feld(id)[zelleVon(g)] === 0) { aktiv = 1; if (heiss) loesche(heiss); else { const i = +id.slice(1); if (zerlege(i, w.leistung * dt) > 0) { g._ziel = i; const [mx, my] = mitte(id); g.w = Math.atan2(mx - g.px, my - g.py); } else aktiv = 0; } } else aktiv = .5; }
    g._akt = (g._akt || 0) + (aktiv - (g._akt || 0)) * Math.min(1, dt);
  }
  function magnetkran(g, w, dt) {
    g.takt = (g.takt || 0) - dt; const dauer = 3 / klemme(Math.pow(w.t, .5), .6, 4), kap = w.leistung / klemme(Math.pow(w.t, .5), .6, 4); let n = 0;
    while (g.takt <= 0 && n++ < 6) { const j = suche(g, kap, 1, true); if (!j) { g.takt = .25; g._zug = null; return 0; } const last = aufladen(g, j, kap); g.last = last; const rest = abladen(g, j.z); if (rest) { const h = quellHaufen(j.q); for (const m in g.last) h[m] = (h[m] || 0) + g.last[m]; } g.last = null; g._zug = { q: j.q, z: j.z, m: j.m, t0: Z.zeit, d: dauer }; g.takt += dauer; }
    return 1;
  }
  const lasterDauer = g => { const w = werte(g); return (8 + Math.min(14, weg(gid(g), 'L')) * .5) / klemme(Math.pow(w.t, .5) * Math.pow(w.fs, .12), .6, 4); };
  const lasterKap = g => { const w = werte(g); return w.leistung / klemme(Math.pow(w.t, .5) * Math.pow(w.fs, .12), .6, 4); };
  const darfVerkaufen = m => (!Z.einst['halt_' + m] || lagerVoll() > lagerKap() * .95) && !(Z.einst.guterKurs && !P && kurs(m) < .97 && lagerVoll() < lagerKap() * .8);
  function laster(g, w, dt) {
    if (g.tour > 0) { g.tour -= dt; if (g.tour <= 0) { let s = 0; for (const m in g.ware) s += g.ware[m]; if (s > 0) { buche('material', s); melde('laster', { g, geld: s }); } g.ware = null; } return 1; }
    if (weg(gid(g), 'L') >= FERN) return 0;
    const kap = lasterKap(g), da = {}; let ges = 0;
    for (const m in H.lager) if (darfVerkaufen(m)) { const kg = Math.max(0, H.lager[m] - (P ? 0 : reserviert(m))); if (kg > 1e-5) { da[m] = kg; ges += kg; } }
    if (ges < Math.min(kap * .5, lagerKap() * .2)) return .1;
    const q = Math.min(1, kap / ges); g.ware = {}; for (const m in da) { const kg = da[m] * q; H.lager[m] -= kg; if (H.lager[m] < 1e-6) delete H.lager[m]; g.ware[m] = kg * preis(m) * (1 - klemme(kg / lagerKap() * .12, 0, .1)); }
    g.tour = lasterDauer(g); g._dauer = g.tour; melde('abfahrt', g); return 1;
  }

  /* ---------- Lieferverträge ---------- */
  const vertragInfo = id => { const v = D.VERTRAG.find(x => x.id === id), s = H.vertraege[id]; return { v, st: s ? s.st : 0, rate: v.kg * stufenFaktor(s ? s.st : 1) * karte('liefer') * (1 + museum('liefer')) }; };
  function lieferungen(dt) {
    for (const id in H.vertraege) {
      const s = H.vertraege[id]; if (!s.an) continue; const i = vertragInfo(id);
      s.kg = Math.min((s.kg || 0) + i.rate * turbo() * dt, i.rate * 40 + einheit(s.w || (s.w = waehle(i.v.v)))); s.t = (s.t || 0) + dt;
      const u = einheit(s.w); if (s.kg >= u && s.t >= 6 && H.warte.length < warteKap()) { const n = Math.max(1, Math.floor(s.kg / u)); s.kg -= u * n; s.t = 0; liefere(wrack(s.w, n)); s.w = waehle(i.v.v); }
    }
    // Buchten, an die kein Kran reicht, bekommen erst Ware, wenn sich etwas staut
    const mitKran = H.buchten.map((_, i) => kranLeistung(i) > 0), einer = mitKran.some(Boolean);
    H.buchten.forEach((b, i) => {
      if (b.kommt > 0) { b.kommt -= dt; return; } if (b.pause > 0) { b.pause -= dt; return; }
      if (einer && !mitKran[i] && H.warte.length < 3) return;
      if (!b.wrack && H.warte.length && summe(b.haufen) < haufenKap(i) * .9) { b.wrack = H.warte.shift(); H._zu = (H._zu || 0) + b.wrack.kg / 60; b.kommt = P ? 0 : .9 / turbo(); melde('ankunft', { b: i, w: b.wrack }); }
    });
  }

  /* ---------- Ein Hof, ein Zeitschritt ---------- */
  function hofSchritt(dt) {
    lieferungen(dt);
    for (const g of H.geraete) { if (g.a === 'traeger') roboter(g, dt); else if (g.a === 'schrauber') schrauber(g, dt); else maschine(g, dt); }
    H._zu = (H._zu || 0) * Math.max(0, 1 - dt / 60);
    const e = H._eng = H._eng || { leer: 0, haufen: 0, ein: 0, lager: 0 }, a = Math.min(1, dt / 12); let hf = 0; H.buchten.forEach((b, i) => { if (kranLeistung(i) > 0 || H.buchten.length === 1) hf = Math.max(hf, summe(b.haufen) / haufenKap(i)); });
    let ein = 0, n = 0; for (const g of H.geraete) if (D.BAU[g.a].aus) { n++; ein += summe(g.ein) / einKap(g); }
    const l = H.buchten.every(b => !b.wrack) && !H.warte.length ? 1 : 0;
    e.leer += (l - e.leer) * a; e.haufen += (hf - e.haufen) * a; e.ein += ((n ? ein / n : 0) - e.ein) * a; e.lager += (lagerVoll() / lagerKap() - e.lager) * a;
  }
  /* Die Kette in kg pro Sekunde. Das schwächste Glied ist der Engpass. */
  function kette() {
    const hat = a => H.geraete.some(g => g.a === a), k = { nachschub: 0, zerlegen: zerlegeRate(), transport: 0, verkauf: 0, veredelt: 0 };
    for (const id in H.vertraege) if (H.vertraege[id].an) k.nachschub += vertragInfo(id).rate;
    k.nachschub = Math.max(k.nachschub, H._zu || 0);
    // Wie viel vom Schrott wird veredelt?
    const mix = { stahl: .62, kunststoff: .13, alu: .12, kupfer: .03, elektronik: .02 }; let ver = 0; const fluss = Math.max(1, Math.min(k.nachschub || FERN, k.zerlegen || FERN));
    for (const m in mix) { let l = 0; for (const g of H.geraete) if (nimmtAn(g, m) && D.BAU[g.a].aus) l += werte(g).leistung; ver += Math.min(mix[m] * fluss, l) / fluss; }
    k.veredelt = Math.min(1, ver / .92);
    // Transport: Ladung mal Tempo durch den mittleren Weg, veredeltes fährt zweimal
    const dl = H.buchten.map((_, i) => weg('b' + i, 'L')).filter(x => x < FERN), dm = dl.length ? dl.reduce((x, y) => x + y, 0) / dl.length : 6;
    for (const g of H.geraete) { if (g.a === 'traeger') { const f = fahrwerte(g); k.transport += Math.min(f.kap, lagerKap() * .7) / ((dm * 1.5 + 2) / f.v + 1.1) / (1 + k.veredelt * .8); } else if (g.a === 'magnetkran') k.transport += werte(g).leistung / 3 / (1 + k.veredelt * .8); }
    let voll = 0; for (const g of H.geraete) if (g.a === 'laster') { const kap = lasterKap(g), q = Math.min(kap, lagerKap() * .8); voll += kap; k.verkauf += q / (lasterDauer(g) + .5); }
    k.lagerEng = voll > lagerKap() * .8 || H.geraete.some(g => g.a === 'traeger' && fahrwerte(g).kap > lagerKap() * .7);
    const glied = ['nachschub', 'zerlegen', 'transport'].concat(hat('laster') ? ['verkauf'] : []); let e = glied[0]; for (const x of glied) if (k[x] < k[e] * .999) e = x;
    if ((e === 'verkauf' || e === 'transport') && k.lagerEng) e = 'lager'; if (!hat('laster') && lagerVoll() > lagerKap() * .9) e = 'lager';
    // Gemessenes schlägt Gerechnetes: Steht der Kran vor vollen Haufen, fehlt Transport oder Lagerplatz
    const me = H._eng; if (me && me.haufen > .5 && me.haufen > me.leer) e = me.lager > .35 || lagerVoll() > lagerKap() * .85 ? 'lager' : 'transport'; else if (me && me.lager > .6) e = 'lager';
    k.eng = e; k.fluss = Math.min(...glied.map(x => k[x])); return k;
  }
  const engpass = () => H.geraete.length ? kette().eng : null;

  /* Wie viel verdient ein Hof ganz ohne uns? Eine Kopie zwei Minuten lang durchrechnen. */
  function probe(h, vor = 40, sek = 120) {
    const merkH = H, merkP = P, kopie = JSON.parse(JSON.stringify(h, (k, v) => k[0] === '_' ? undefined : v));
    H = kopie; P = { geld: 0, lager: {}, teile: {} }; _tz = -1; felderNeu();
    let erg; try { for (let t = 0; t < vor; t += .5) hofSchritt(.5); P.geld = 0; P.lager = {}; P.teile = {}; for (let t = 0; t < sek; t += .5) hofSchritt(.5); erg = { geld: P.geld / sek, lager: P.lager, teile: P.teile, sek }; } finally { H = merkH; P = merkP; _tz = -1; felderNeu(); }
    return erg;
  }
  function ratenNeu() { for (const h of Z.hoefe) if (h !== H) h.rate = Math.max(0, probe(h, 40, 90).geld); }

  /* ---------- Aufrüsten ---------- */
  const grundAusbau = a => Math.pow(D.BAU[a].c, .8) * 2.6;      // teure Maschinen steigen etwas flacher ein
  /* Güte der verbauten Teile. Gute Teile machen eine Maschine stark, aber auch teurer im Ausbau. */
  const guete = teile => Math.pow(teile.reduce((q, p) => q * D.TEILE[p.t].t * D.TEILE[p.t].k * Math.pow(sternFaktor(p.s || 0), 2), 1), 1 / (teile.length || 1));
  function ausbauInfo(id) {
    const f = K() * mBau();
    if (id === 'lager') return { L: H.lagerSt, basis: 110 * f, r: 1.6 };
    if (id[0] === 'v') { const v = D.VERTRAG.find(x => x.id === id.slice(2)), s = H.vertraege[v.id]; return { L: s ? s.st : 0, basis: v.c * 1.1 * f, r: 1.14 }; }
    const g = objekt(id); return { L: g.st, basis: grundAusbau(g.a) * Math.pow(guete(g.teile), .8) * f, r: 1.15 };
  }
  function ausbauPreis(id, menge) { const { L, basis, r } = ausbauInfo(id); let n = menge === 'max' ? Math.max(1, wieViele(basis, r, L, Z.geld)) : menge === 'meile' ? naechsteMeile(L) - L : menge; return { n, preis: reihe(basis, r, L, n), L }; }
  function ausbauen(id, menge) {
    const a = ausbauPreis(id, menge); if (!kann(a.preis)) return false; buche('ausbau', -a.preis);
    const vorher = meilen(a.L);
    if (id === 'lager') H.lagerSt += a.n; else if (id[0] === 'v') H.vertraege[id.slice(2)].st += a.n; else { const g = objekt(id); g.st += a.n; g._wt = 0; }
    zaehle('getunt', a.n); melde('ausgebaut', { id, n: a.n, meile: meilen(a.L + a.n) > vorher && id !== 'lager' }); return true;
  }
  const vertragPreis = id => D.VERTRAG.find(v => v.id === id).c * K() * mBau();
  function vertragAb(id) { const p = vertragPreis(id); if (H.vertraege[id] || !kann(p)) return false; buche('ausbau', -p); H.vertraege[id] = { st: 1, an: true, kg: 0, t: 5 }; zaehle('vertraege'); melde('vertrag', id); return true; }
  const buchtPreis = () => 160 * K() * mBau() * Math.pow(6, H.buchten.length - 1);
  function buchtKaufen(x, y, d) { const p = buchtPreis(); if (H.buchten.length >= 6 || !kann(p) || stellbar(null, x, y, d, d ? [1, 2] : [2, 1]) !== 'ja') return false; buche('ausbau', -p); H.buchten.push({ x, y, d, wrack: null, haufen: {} }); felderNeu(); melde('gebaut', { bucht: H.buchten.length - 1 }); return true; }
  const grundPreis = i => D.GRUND[i] * K() * mBau();
  function grundKaufen(i) { const p = grundPreis(i); if (H.grund[i] || !kann(p)) return false; buche('ausbau', -p); H.grund[i] = true; felderNeu(); zaehle('grund'); melde('grund', i); return true; }

  /* ---------- Werkbank ---------- */
  const REZEPT = {}; for (const k in D.BAU) REZEPT[D.BAU[k].z.slice().sort().join('+')] = k;
  const rezeptFuer = tags => REZEPT[tags.slice().sort().join('+')] || null;
  const baubar = a => !(D.BAU[a].ab > Math.max(...Z.hoefe.map(h => h.w)));
  function vorschau(keys) {              // was würde aus diesen Teilen?
    const tags = keys.map(k => D.TEILE[tles(k).t].tag), voll = keys.length === 3, a = voll ? rezeptFuer(tags) : null;
    let nah = null; if (!a) for (const s in REZEPT) if (baubar(REZEPT[s])) { const r = s.split('+'); let n = 0; for (const t of tags) { const i = r.indexOf(t); if (i >= 0) { r.splice(i, 1); n++; } } if (n === tags.length && !voll || voll && n === 2) { const b = { a: REZEPT[s], fehlt: r[0], n }; if (!nah || Z.rezepte[b.a] && !Z.rezepte[nah.a]) nah = b; } }
    return { a: a && baubar(a) ? a : null, zuFrueh: a && !baubar(a) ? a : null, nah, bekannt: a ? !!Z.rezepte[a] : false };
  }
  const anzahl = a => H.geraete.filter(g => g.a === a).length;
  const bauPreis = a => D.BAU[a].c * K() * mBau() * Math.pow(D.BAU[a].robo ? 1.75 : 1.9, anzahl(a));
  function bauen(keys, x, y) {
    const v = vorschau(keys); if (!v.a) return null; const p = bauPreis(v.a); if (!kann(p)) return null;
    const noetig = {}; for (const k of keys) noetig[k] = (noetig[k] || 0) + 1; for (const k in noetig) if ((Z.teile[k] || 0) < noetig[k]) return null;
    const robo = D.BAU[v.a].robo; if (!robo && stellbar(null, x, y, 0, [1, 1]) !== 'ja') return null;
    keys.forEach(k => nimmTeil(k)); buche('ausbau', -p);
    const g = { i: Z.naechste++, a: v.a, st: 1, teile: keys.map(tles), hitze: 0 };
    if (robo) { const c = randzellen('L')[0] || 0; g.px = x !== undefined ? x : c % GB; g.py = y !== undefined ? y : Math.floor(c / GB); g.w = 0; } else { g.x = x; g.y = y; g.d = 0; }
    if (D.BAU[v.a].aus || v.a === 'zwergomat') { g.ein = {}; g.aus = {}; }
    H.geraete.push(g); H.gebaut++; felderNeu(); zaehle('gebaut:' + v.a); zaehle('gebautGesamt');
    if (!Z.rezepte[v.a]) entdecke(v.a);
    melde('gebaut', g); return g;
  }
  const GEFUEHRT = ['greifkran', 'traeger', 'presse', 'ofen', 'laster'];
  function entdecke(a) { if (Z.rezepte[a]) return; Z.rezepte[a] = 1; if (!GEFUEHRT.includes(a)) { zaehle('entdeckt'); melde('entdeckt', a); } }
  function tauscheTeil(g, j, k) { if (!(Z.teile[k] > 0) || D.TEILE[tles(k).t].tag !== D.TEILE[g.teile[j].t].tag) return false; nimmTeil(k); const alt = g.teile[j]; g.teile[j] = tles(k); gibTeil(alt.t, alt.s, 1, true); g._wt = 0; melde('umbau', g); return true; }
  function versetze(id, x, y, d) { if (stellbar(id, x, y, d) !== 'ja') return false; const o = objekt(id); o.x = x; o.y = y; o.d = d; for (const g of H.geraete) { g.nx = undefined; if (g.job && g.job.ph !== undefined) g.job = null; } felderNeu(); melde('versetzt', id); return true; }
  function zerlegeGeraet(g) { const i = H.geraete.indexOf(g); if (i < 0) return 0; g.teile.forEach(p => gibTeil(p.t, p.s, 1, true)); const g0 = D.BAU[g.a].c * K() * mBau() * .5 + reihe(grundAusbau(g.a) * K() * mBau(), 1.15, 1, g.st - 1) * .5; H.geraete.splice(i, 1); for (const o of H.geraete) o.job = null; felderNeu(); buche('ausbau', g0); melde('abgebaut', g); return g0; }
  /* Kunst: drei Teile, die nicht zusammenpassen */
  const kunstWert = keys => { const e = Z.ereignis && D.EREIGNIS.find(x => x.id === Z.ereignis.id); const satt = Math.pow(.75, Z._kunst || 0); return Math.max(20 * F(), keys.reduce((s, k) => { const { t, s: st } = tles(k); return s + teilWert(t, st); }, 0) * 1.6) * (.4 + .6 * satt) * (e && e.kunst || 1); };
  function kunst(keys) { const w = kunstWert(keys); const noetig = {}; for (const k of keys) noetig[k] = (noetig[k] || 0) + 1; for (const k in noetig) if ((Z.teile[k] || 0) < noetig[k]) return null; keys.forEach(k => nimmTeil(k)); buche('kunst', w); zaehle('kunst'); Z._kunst = (Z._kunst || 0) + 1; const t = waehle(D.KUNSTTITEL); melde('kunst', { t, w }); return { t, w }; }
  const ersatzPreis = t => D.TEILE[t].p * 3 * F() * mBau();
  function ersatzKaufen(t) { const p = ersatzPreis(t); if (!kann(p)) return false; buche('ausbau', -p); gibTeil(t, 0, 1, true); melde('ersatz', t); return true; }
  const ERSATZ = Object.keys(D.TAG).map(g => Object.keys(D.TEILE).find(t => D.TEILE[t].tag === g && D.TEILE[t].s === 0));

  /* ---------- Kleinanzeigen und Auktionen ---------- */
  /* Postengröße richtet sich nach dem Einkommen: Wert in Sekunden Verdienst, mindestens der Grundwert */
  function posten(minS, maxS, grund, art) {
    const ziel = Math.max(grund * F() * zuf(.6, 1.5), massstab() / 60 * zuf(minS, maxS)) / (F() * mPreis());
    const l = ort().lots.filter(w => (D.WRACK[w].lv || 0) <= Z.stufe && rohwert(w) <= ziel * 1.7); if (!l.length) l.push(ort().lots.slice().sort((a, b) => rohwert(a) - rohwert(b))[0]);
    l.sort((a, b) => rohwert(a) - rohwert(b)); const w = Math.random() < .6 ? l[Math.max(0, l.length - 1 - Math.floor(zuf(Math.min(6, l.length))))] : waehle(l);
    return wrack(w, Math.max(1, Math.round(ziel / rohwert(w))), art);
  }
  const schaetz = w => rohwert(w.w) * w.n * F() * mPreis();
  function anzeige() { const w = posten(8, 26, 45), e = Z.ereignis && D.EREIGNIS.find(x => x.id === Z.ereignis.id), t = D.ANZEIGE[w.w] || D.ANZEIGE.std; return { w, p: schaetz(w) * zuf(.38, .66) * karte('kauf') * (e && e.anzeigen || 1), n: waehle(D.NAMEN), t: waehle(t), t0: 0, bleibt: zuf(60, 150) }; }
  function anzeigeKaufen(i) { const a = H.anzeigen[i]; if (!a || !kann(a.p) || H.warte.length >= warteKap()) return false; buche('einkauf', -a.p); liefere(a.w); H.anzeigen.splice(i, 1); H._az = 2; zaehle('gekauft'); melde('gekauft', a); return true; }
  function feilschen(i) { const a = H.anzeigen[i]; if (!a || a.gef) return null; a.gef = true; const r = Math.random(); if (r < .6) { a.p *= zuf(.66, .85); zaehle('gefeilscht'); return 'ja'; } if (r < .85) return 'nein'; H.anzeigen.splice(i, 1); H._az = 5; return 'weg'; }
  function neueAuktion() { const g = [0, 1, 2].find(x => !H.auktionen.some(a => a.g === x)) || 0, w = posten(...[[9, 20, 180], [26, 50, 320], [70, 130, 600]][g]); return { g, w, t: zuf(120, 320), start: schaetz(w) * zuf(.16, .26) * karte('kauf') }; }
  function angebote(dt) {
    if (Z.frei.einkauf) { H.anzeigen = H.anzeigen.filter(a => (a.bleibt -= dt) > 0); H._az = (H._az || 0) - dt; if (H.anzeigen.length < 4 && H._az <= 0) { H.anzeigen.push(anzeige()); H._az = H.anzeigen.length < 3 ? .5 : zuf(8, 18); } }
    if (Z.frei.auktion) { H.auktionen = H.auktionen.filter(a => (a.t -= dt) > 0 || bieten && bieten.a === a); if (H.auktionen.length < 3) H.auktionen.push(neueAuktion()); }
    if (Z.frei.auftrag) { H.auftraege = H.auftraege.filter(a => { a.t -= dt; if (a.t > 0) return true; if (a.an) melde('verpasst', a); return false; }); H._au = (H._au || 0) - dt; if (H.auftraege.length < 3 && H._au <= 0) { H.auftraege.push(auftrag()); H._au = 6; } }
    Z._kunst = Math.max(0, (Z._kunst || 0) - dt / 60);
  }
  const konkurrentName = () => { const k = Z.konkurrent.k, n = D.KONKURRENT; return n[k % n.length] + (k >= n.length ? ' ' + (Math.floor(k / n.length) + 1) : ''); };
  const BIETER = [{ n: null, f: '#b3261e', g: 1.06 }, { n: 'Kran-Kurt', f: '#2f6fd0', g: .92 }, { n: 'Frau Lind', f: '#7b3fa0', g: .84 }, { n: 'Siggi', f: '#3f7f3a', g: .72 }, { n: 'Der Sammler', f: '#8a5a1c', g: .98 }];
  function bieteStart(i) {
    const a = H.auktionen[i]; if (!a || bieten) return null; const s = schaetz(a.w), extra = a.w.beute.reduce((x, [t, st, n]) => x + teilWert(t, st) * n, 0), wahr = s * .82 + extra * .5;
    const leute = BIETER.slice().sort(() => Math.random() - .5).slice(0, 2 + (Math.random() < .5 ? 1 : 0)); if (!leute.some(x => !x.n) && Math.random() < .75) leute[0] = BIETER[0];
    bieten = { a, i, s, gebot: a.start, fuehrt: null, schritt: s * .055, leute: leute.map(x => ({ n: x.n || konkurrentName(), firma: !x.n, f: x.f, max: wahr * x.g * zuf(.52, .98) * karte('kauf'), t: 0 })), t: 1.2, phase: 0, verlauf: [], aus: null }; return bieten;
  }
  function biete(mehr = 1) {
    if (!bieten || bieten.aus || bieten.fuehrt === 'du') return false; const p = bieten.verlauf.length ? bieten.gebot + bieten.schritt * mehr : bieten.gebot; if (!kann(p)) return false;
    bieten.gebot = p; bieten.fuehrt = 'du'; bieten.phase = 0; bieten.t = zuf(.7, 1.5); bieten.verlauf.push({ w: 'du', p });
    if (mehr > 1) for (const l of bieten.leute) { const r = Math.random(); if (r < .5) l.max *= .86; else if (r > .88) l.max *= 1.06; }
    melde('gebot', { du: true, p }); return true;
  }
  function bieteSchritt(dt) {
    const b = bieten; if (!b || b.aus) return; b.t -= dt; if (b.t > 0) return;
    const naechst = b.verlauf.length ? b.gebot + b.schritt : b.gebot, l = b.leute.filter(x => x.n !== b.fuehrt && x.max >= naechst);
    if (l.length && (b.phase === 0 || Math.random() < .35)) { const w = waehle(l); b.gebot = naechst; b.fuehrt = w.n; b.phase = 0; b.verlauf.push({ w: w.n, f: w.f, p: naechst }); b.t = zuf(.7, 1.7); melde('gebot', { w, p: naechst }); return; }
    if (!b.verlauf.length) { b.t = .8; if (++b.leer > 14) { b.aus = 'niemand'; } b.leer = b.leer || 1; return; }
    b.phase++; b.t = 1.15; melde('hammer', b.phase);
    if (b.phase >= 4) {
      const j = H.auktionen.indexOf(b.a); if (j >= 0) H.auktionen.splice(j, 1);
      if (b.fuehrt === 'du') { b.aus = 'gewonnen'; buche('einkauf', -b.gebot); if (H.warte.length < warteKap() + 3) { H.warte.push(b.a.w); melde('unterwegs', b.a.w); } zaehle('auktion'); const letzter = b.verlauf.slice().reverse().find(x => x.w !== 'du'); if (letzter && letzter.w === konkurrentName()) { b.stoss = true; B.stoss(Z.boerse, 'KON', -.035); } }
      else b.aus = 'verloren';
      melde('auktionEnde', b);
    }
  }
  const bieteEnde = () => { const b = bieten; bieten = null; return b; };
  function scannerBlick() { let s = 0; for (const h of Z.hoefe) for (const g of h.geraete) if (g.a === 'scanner') s += 1 + Math.floor(Math.log2(1 + (h === H ? werte(g).leistung : 2))); return s; }

  /* ---------- Aufträge ---------- */
  function auftrag() {
    const K = D.KUNDE.filter(k => k.w <= H.w), k = waehle(K), liste = k.m.filter(m => H.geraete.some(g => (D.BAU[g.a].aus && Object.values(D.BAU[g.a].aus).some(x => x[0] === m)) || g.a === 'zwergomat' && m === 'zwerg') || D.MATERIAL[m].roh && Object.keys(H.vertraege).some(v => D.VERTRAG.find(x => x.id === v).v.some(w => D.WRACK[w].m[m])));
    const m = liste.length ? waehle(liste) : 'stahl', anteil = { stahl: .3, stahlballen: .32, kunststoff: .05, granulat: .09, alu: .12, alubarren: .14, kupfer: .2, kupferbarren: .22, elektronik: .1, edelmetall: .13, zwerg: .12, titan: .3, titanbarren: .3, mondstaub: .2, helium: .25 }[m];
    const e1 = D.MATERIAL[m].p * mPreis() * F(), kg = Math.min(massstab() / 60 * anteil * zuf(90, 180) / e1, lagerKap() * .3), treue = 1 + Math.min(1, (Z.kunden[k.id] || 0) * .03), wert = kg * e1;
    return { i: Z.naechste++, k: k.id, m, kg: m === 'zwerg' ? Math.ceil(kg) : kg, geld: wert * zuf(1.7, 2.6) * treue * (1 + museum('auftrag')) + massstab() * .15, t: zuf(150, 260), d: zuf(260, 420), an: false, kiste: Math.random() < .3 };
  }
  function auftragAn(i) { const a = H.auftraege.find(x => x.i === i); if (!a || a.an) return false; a.an = true; a.t = a.d; melde('auftragAn', a); return true; }
  function auftragAb(i) { const a = H.auftraege.find(x => x.i === i); if (!a || (H.lager[a.m] || 0) < a.kg - 1e-6) return false; H.lager[a.m] -= a.kg; if (H.lager[a.m] < 1e-6) delete H.lager[a.m]; H.auftraege = H.auftraege.filter(x => x !== a); H._au = 4; buche('auftrag', a.geld); Z.kunden[a.k] = (Z.kunden[a.k] || 0) + 1; zaehle('auftraege'); if (a.kiste) teilekiste(2); melde('auftragFertig', a); return true; }
  function auftragWeg(i) { H.auftraege = H.auftraege.filter(x => x.i !== i); H._au = 3; }
  function teilekiste(n = 3) { const l = FINDBAR(Math.max(...Z.hoefe.map(h => h.w))), r = []; for (let i = 0; i < n; i++) { let t = waehle(l); const s = D.TEILE[t].s; if (s >= 2 && Math.random() < .55 || s === 3 && Math.random() < .6) t = waehle(l); const st = Math.floor(Math.max(0, Math.log(Math.max(1, Z.stufe)) * .8 * Math.random())); gibTeil(t, st, 1, true); r.push({ t, s: st }); } melde('kiste', r); return r; }

  /* ---------- Bank ---------- */
  const rate = (P0, Rest, n, r) => { if (P0 <= 0) return 0; const i = Math.pow(1 + r / 100, 1 / 12) - 1; return i === 0 ? (P0 - Rest) / n : (P0 - Rest / Math.pow(1 + i, n)) * i / (1 - Math.pow(1 + i, -n)); };
  const kreditMax = () => Math.max(400 * F(), massstab() * 12);
  function kreditNehmen(betrag, n, schluss) { if (Z.kredit || betrag <= 0 || betrag > kreditMax() * 1.001) return false; const zins = 19.9, rest = betrag * (schluss ? .3 : 0), r = rate(betrag, rest, n, zins); Z.kredit = { betrag, n, bezahlt: 0, rate: r, rest, t: 60, zins, offen: betrag }; Z.geld += betrag; melde('kredit', Z.kredit); return true; }
  function kreditTilgen() { const k = Z.kredit; if (!k || !kann(k.offen)) return false; Z.geld -= k.offen; Z.kredit = null; melde('kreditFertig'); return true; }
  function bank(dt) {
    const k = Z.kredit; if (!k) return; k.t -= dt; if (k.t > 0) return; k.t += 60; const i = Math.pow(1 + k.zins / 100, 1 / 12) - 1, zins = k.offen * i, zahl = k.rate + (k.bezahlt + 1 >= k.n ? k.rest : 0);
    Z.geld -= zahl; Z.bilanz[0].zinsen = (Z.bilanz[0].zinsen || 0) - zins; k.offen = Math.max(0, k.offen + zins - zahl); k.bezahlt++; if (k.bezahlt >= k.n) { Z.kredit = null; melde('kreditFertig'); } else melde('rate', k);
  }
  const investorAngebot = () => ({ geld: massstab() * 20, anteil: .12, raus: massstab() * 20 * 1.45 });
  function investorNehmen() { if (Z.investor) return false; const a = investorAngebot(); Z.investor = { anteil: a.anteil, raus: a.raus, gezahlt: 0 }; Z.geld += a.geld; melde('investor'); return true; }
  function investorRaus() { if (!Z.investor || !kann(Z.investor.raus)) return false; Z.geld -= Z.investor.raus; Z.investor = null; melde('investorRaus'); return true; }

  /* ---------- Übernahme der Konkurrenz ---------- */
  const konkurrentWert = () => 14000 * Math.pow(9, Z.konkurrent.k);
  const anteilPreis = () => konkurrentWert() * .1 * Z.boerse.t.KON.p / 100;
  function anteilKaufen() { const p = anteilPreis(); if (!kann(p)) return false; buche('uebernahme', -p); Z.konkurrent.anteil += 10; zaehle('anteile'); if (Z.konkurrent.anteil >= 100) { const n = konkurrentName(); Z.konkurrent.k++; Z.konkurrent.anteil = 0; B.setzeKonkurrent(konkurrentName()); Z.boerse.t.KON.fair = 100; melde('uebernommen', n); ratenNeu(); } else melde('anteil', Z.konkurrent.anteil); return true; }

  /* ---------- Handy: Handel mit Hebel ---------- */
  const orakel = () => Z.hoefe.some(h => h.geraete.some(g => g.a === 'orakel'));
  const limit = () => Math.max(60, massstab() * 1.2) * karte('trading') * (1 + .05 * B.stufe(Z.boerse)) * (orakel() ? 1.25 : 1);
  const einsatzMax = () => Math.max(0, Math.min(Z.geld, limit() - B.gebunden(Z.boerse)));
  const POSMAX = 3;
  function handeln(s, r, einsatz, hebel, sl, tp) { if (Z.boerse.pos.length >= POSMAX || einsatz <= 0 || einsatz > einsatzMax() + .01) return null; Z.geld -= einsatz; const p = B.oeffnen(Z.boerse, s, r, einsatz, hebel, sl, tp); melde('position', p); return p; }
  const glattstellen = i => B.schliessen(Z.boerse, i);
  function nachschiessen(i) { const p = Z.boerse.pos.find(x => x.i === i); if (!p) return false; const x = p.einsatz * .5; if (!kann(x)) return false; Z.geld -= x; const g = B.gewinn(Z.boerse, p); p.hebel = p.einsatz * p.hebel / (p.einsatz + x); p.einsatz += x; p.warn = false; void g; return true; }
  B.setzeMelder((e, d) => {
    if (P) return;
    if (e === 'zu') { Z.geld += d.zurueck; Z.bilanz[0].trading = (Z.bilanz[0].trading || 0) + d.g; zaehle('trades'); zaehle('tradingGewinn', d.g); if (d.g > 0) { zaehle('tradingPlus', d.g); zaehle('tradesPlus'); if (d.squeeze && d.p.r < 0) zaehle('squeezeSieg'); } if (d.grund === 'liq') zaehle('liquidiert'); Z.spitze = Math.max(Z.spitze, Z.geld); melde('trade', d); }
    else melde('boerse:' + e, d);
  });

  /* ---------- Museum ---------- */
  function restauriert(id, behalten) { if (!Z.fundkiste[id]) return false; if (--Z.fundkiste[id] <= 0) delete Z.fundkiste[id]; zaehle('restauriert'); if (behalten) { Z.museum[id] = (Z.museum[id] || 0) + 1; H.geraete.forEach(g => { g._wt = 0; }); ratenNeu(); } else buche('funde', fundWert(id)); melde('restauriert', { id, behalten }); return true; }
  const fundWert = id => Math.max(D.FUND[id].p * 2, massstab() * 1.5);

  /* ---------- Rakete ---------- */
  const RMENGE = { stahlballen: 120000, alubarren: 26000, kupferbarren: 6000, granulat: 26000 };
  function raketeInfo() { const st = H.rakete; if (st >= D.RAKETE.length) return { st, fertig: true }; const R = D.RAKETE[st], m = {}, da = H.raketeDa = H.raketeDa || {}; let voll = true; for (const k in R.m) { m[k] = RMENGE[k] * Math.pow(4, H.w); if ((da[k] || 0) < m[k] - 1e-6) voll = false; } return { st, R, geld: R.geld * 60000 * K() * mBau(), m, da, voll, teil: R.teil }; }
  function raketeEinlagern() { const r = raketeInfo(); if (r.fertig) return 0; let n = 0; for (const m in r.m) { const kg = Math.min(H.lager[m] || 0, r.m[m] - (r.da[m] || 0)); if (kg > 0) { H.lager[m] -= kg; if (H.lager[m] < 1e-6) delete H.lager[m]; r.da[m] = (r.da[m] || 0) + kg; n += kg; } } return n; }
  function raketeBauen(teil) { raketeEinlagern(); const r = raketeInfo(); if (r.fertig || !r.voll || !kann(r.geld)) return false; if (r.teil) { if (!teil || !(Z.teile[teil] > 0) || D.TEILE[tles(teil).t].tag !== r.teil) return false; nimmTeil(teil); H.raketenTeile.push(teil); } buche('ausbau', -r.geld); H.raketeDa = {}; H.rakete++; zaehle('raketenstufe'); melde('rakete', H.rakete); return true; }
  const schub = () => H.raketenTeile.reduce((s, k) => { const { t, s: st } = tles(k); return s + .5 * D.TEILE[t].s + .4 * st; }, 1);
  const kannStarten = () => H.rakete >= D.RAKETE.length && H.w === Math.max(...Z.hoefe.map(h => h.w));
  function starten() { if (!kannStarten()) return null; const s = schub(), w = H.w + 1; H.rakete = 0; H.raketenTeile = []; Z.hoefe.push(neuerHof(w)); Z.wahl += 1 + Math.floor(s / 2); Z.turbo += 60 * s; zaehle('starts'); zaehle('startsGesamt'); melde('start', { w, schub: s }); return { w, schub: s }; }
  function wechsle(i) { if (i === Z.hof || !Z.hoefe[i]) return false; const alt = H; alt.rate = Math.max(0, probe(alt).geld); bieten = null; Z.hof = i; H = Z.hoefe[i]; H.rate = 0; Z.einkommen = 0; Z._fluss = 0; for (const g of H.geraete) { g.job = null; g.nx = undefined; g._wt = 0; } felderNeu(); if (!H.gebaut && !H.buchten[0].wrack && !H.warte.length) H.buchten[0].wrack = wrack(ort().lots.slice().sort((a, b) => rohwert(a) - rohwert(b))[0], 1); melde('hof', i); return true; }
  const hofUmbenennen = (i, n) => { Z.hoefe[i].name = n; };

  /* ---------- Firmenstufe und Karten ---------- */
  const stufeAb = n => 260 * Math.pow(1.85, n);
  const fortschritt = () => { const a = Z.stufe ? stufeAb(Z.stufe - 1) : 0, b = stufeAb(Z.stufe); return klemme((Z.umsatz - a) / (b - a), 0, 1); };
  function karten3() { if (Z._karten) return Z._karten; const l = Object.keys(D.KARTE).filter(k => (k !== 'trading' || Z.frei.handy) && (k !== 'liefer' || Z.frei.vertrag)).sort(() => Math.random() - .5).slice(0, 3); return Z._karten = l.map(k => { const r = Math.random(); return { k, r: r < .06 ? 2 : r < .28 ? 1 : 0 }; }); }
  const kartenProzent = c => D.KARTE[c.k].w * (D.KARTE[c.k].minus ? [1, 1.7, 2.8] : [1, 2, 4])[c.r];
  function karteNehmen(i) { const c = karten3()[i]; if (!c || Z.wahl <= 0) return false; const K = D.KARTE[c.k], p = kartenProzent(c) / 100; Z.karten[c.k] = (Z.karten[c.k] || 1) * (K.minus ? 1 - p : 1 + p); Z._karten = null; Z.wahl--; for (const g of H.geraete) g._wt = 0; if (Z.hoefe.length > 1) ratenNeu(); melde('karte', c); return true; }

  /* ---------- Ziele ---------- */
  function zielWert(id) { return Z.zaehler[id] || 0; }
  function zielStand(z) { return z.start !== undefined ? zielWert(z.id) - z.start : zielWert(z.z[0]); }
  const einstieg = () => D.ZIEL[Z.einstieg];
  function gib(g) {
    if (!g) return;
    if (g.teile) g.teile.forEach(t => gibTeil(t, 0, 1, true));
    if (g.wracks) g.wracks.forEach(([w, leicht, beute]) => H.warte.push(wrack(w, 1, { leicht, beute, geschenk: true })));
    if (g.fund) Z.fundkiste[g.fund] = (Z.fundkiste[g.fund] || 0) + 1;
  }
  function endlosZiel() {
    const da = Z.ziele.map(z => z.id), l = D.ENDLOS.filter(e => !da.includes(e.id) && e.id !== Z._letztes && (!e.frei || Z.frei[e.frei])), e = waehle(l), m = massstab();
    let soll = e.a(Z, m, kette().fluss || 10); if (e.art === 'geld' || e.art === 'kg') { const s = Math.pow(10, Math.floor(Math.log10(soll)) - 1); soll = Math.round(soll / s) * s; } else soll = Math.round(soll);
    return { id: e.id, start: zielWert(e.id), soll, geld: m * zuf(1.6, 3), turbo: 20, kiste: Math.random() < .35, w: Z.stufe };
  }
  function pruefeZiele() {
    if (Z.einstieg < D.ZIEL.length) {
      const z = einstieg(); if (!Z._zielAktiv) { Z._zielAktiv = true; if (!Z.zaehler['ziel' + Z.einstieg]) { zaehle('ziel' + Z.einstieg); (z.frei || []).forEach(f => { Z.frei[f] = 1; }); gib(z.gib); if (z.z[0].startsWith('gebaut:')) Z.rezepte[z.z[0].slice(7)] = 1; melde('zielNeu', z); if (z.skript === 'ersterShort') { Z._short = 3; Z.boerse.tn = 60; } } }
      if (z.skript === 'ersterShort') { Z._short = (Z._short || 0) - .5; if (Z._short <= 0 && !Z.boerse.pos.length) { B.nachricht(Z.boerse, { s: 'VLT', r: -1, q: 'blatt', wahr: true, st: .26 }); Z._short = 75; Z.boerse.tn = 80; } }
      if (z.z[0].startsWith('gebaut:') && !zielStand(z)) { const b = D.BAU[z.z[0].slice(7)]; for (const tag of b.z) if (!Object.keys(Z.teile).some(k => D.TEILE[tles(k).t].tag === tag)) gibTeil(ERSATZ[Object.keys(D.TAG).indexOf(tag)], 0, 1, true); }
      if (zielStand(z) >= z.z[1]) { Z.einstieg++; Z._zielAktiv = false; if (z.geld) { Z.geld += z.geld; } Z.turbo += 10; melde('zielFertig', { n: z.n, geld: z.geld }); }
      return;
    }
    if (!Z.frei.alles) { Z.frei.alles = 1; for (const f of ['handel', 'einkauf', 'werkbank', 'vertrag', 'ausbau', 'handy', 'auktion', 'grund', 'auftrag', 'firma', 'museum', 'uebernahme', 'bank', 'rakete']) Z.frei[f] = 1; }
    while (Z.ziele.length < 3) Z.ziele.push(endlosZiel());
  }
  function zielAbholen(i) { const z = Z.ziele[i]; if (!z || zielStand(z) < z.soll) return false; Z._letztes = z.id; Z.ziele.splice(i, 1); Z.geld += z.geld; Z.bilanz[0].ziele = (Z.bilanz[0].ziele || 0) + z.geld; Z.turbo += z.turbo * karte('turbo'); if (z.kiste) teilekiste(3); zaehle('ziele'); melde('zielFertig', { id: z.id, soll: z.soll, geld: z.geld, turbo: z.turbo, kiste: z.kiste }); Z.ziele.splice(i, 0, endlosZiel()); return true; }

  /* ---------- Goldene Schraube ---------- */
  function goldFang() { zaehle('gold'); const r = Math.random(), m = massstab(); let e; if (r < .5) { e = { art: 'geld', geld: m * zuf(.8, 1.8) }; Z.geld += e.geld; Z.bilanz[0].ziele = (Z.bilanz[0].ziele || 0) + e.geld; } else if (r < .8) { e = { art: 'turbo', s: Math.round(30 * karte('turbo')) }; Z.turbo += e.s; } else e = { art: 'kiste', teile: teilekiste(2) }; melde('gold', e); return e; }

  /* ---------- Hauptschritt ---------- */
  function schritt(dt) {
    if (!Z) return; if (gast) { Z.zeit += dt; Z.uhr = (Z.uhr + dt / TAG_S) % 1; markt(dt); hofSchritt(dt); return; }
    Z.zeit += dt; const u = Z.uhr; Z.uhr = (Z.uhr + dt / TAG_S) % 1; if (Z.uhr < u) { Z.tag++; Z.bilanz.unshift({}); if (Z.bilanz.length > 7) Z.bilanz.length = 7; melde('tag', Z.tag); }
    if (Z.turboAn) { Z.turbo -= dt; if (Z.turbo <= 0) { Z.turbo = 0; Z.turboAn = false; melde('turboAus'); } }
    markt(dt);
    H.wetter.rest -= dt; if (H.wetter.rest <= 0) { const w = ort().wetter, a = H.wetter.art; let n = gewichtet(w); if (n === a) n = gewichtet(w); H.wetter = { art: n, rest: zuf(90, 200) }; melde('wetter', n); if (a === 'sturm' || n === 'meteore') for (let i = 0; i < 1 + (n === 'meteore'); i++) if (H.warte.length < warteKap()) { const x = n === 'meteore' && H.w > 1 ? wrack('meteorit', 1) : posten(8, 25, 40); H.warte.push(x); melde('geschenkt', x); } }
    if (Z.ereignis) { Z.ereignis.rest -= dt; if (Z.ereignis.rest <= 0) { melde('ereignisEnde', Z.ereignis.id); Z.ereignis = null; Z.ereignisIn = zuf(120, 260); } } else if (Z.frei.auktion) { Z.ereignisIn -= dt; if (Z.ereignisIn <= 0) { const e = waehle(D.EREIGNIS); Z.ereignis = { id: e.id, rest: e.d }; melde('ereignis', e); } }
    hofSchritt(dt); angebote(dt); bieteSchritt(dt); bank(dt);
    if (H.raketeAuto) raketeEinlagern();
    if (Z.hoefe.length > 1) { const n = nebenhoefe() * dt * turbo(); if (n > 0) buche('filialen', n); }
    if (Z.frei.handy) B.schritt(Z.boerse, dt, Z.markt.kupfer.x * ereignisPreis('kupfer'));
    Z._ft = (Z._ft || 0) + dt; if (Z._ft >= 1) { const f = (Z._fluss || 0) / Z._ft, a = Math.min(1, Z._ft / (Z.zeit < 300 ? 25 : 45)); Z.einkommen += (f - Z.einkommen) * a; Z._fluss = 0; Z._ft = 0; }
    if (Z.einstieg > 5) { Z.gold -= dt; if (Z.gold <= 0) { Z.gold = zuf(55, 120); melde('goldDa'); } }
    Z._pz = (Z._pz || 0) + dt; if (Z._pz >= .5) { Z._pz = 0; pruefeZiele(); while (Z.umsatz >= stufeAb(Z.stufe)) { Z.stufe++; Z.wahl++; melde('stufe', Z.stufe); } for (const [id, n, x, f] of D.ERFOLG) if (!Z.erfolge[id] && f(Z)) { Z.erfolge[id] = Date.now(); Z.turbo += 30; melde('erfolg', { id, n, x }); } }
  }

  /* ---------- Clan-Auktionen ---------- */
  /* Geboten wird in Minuten des eigenen Verdiensts, so hat ein kleiner Hof die gleiche Chance wie ein Imperium.
     Der Einsatz liegt bis zum Ende bereit und kommt zurück, sobald jemand mehr bietet. */
  const clanKasse = () => Z.clan || (Z.clan = { bote: {}, da: {} });
  const clanPreis = (id, min) => min * massstab() - ((clanKasse().bote[id] || {}).geld || 0);     // was für dieses Gebot noch dazukommt
  function clanBieten(id, min, t, c) { const C = clanKasse(), alt = C.bote[id] || null, mehr = clanPreis(id, min); if (gast || !kann(mehr)) return null; Z.geld -= mehr; C.bote[id] = { min, geld: min * massstab(), t, c }; return { alt }; }
  function clanZurueck(id, alt) { const C = clanKasse(), b = C.bote[id]; if (!b) return 0; Z.geld += b.geld; delete C.bote[id]; if (alt) { Z.geld -= alt.geld; C.bote[id] = alt; } return b.geld; }
  function clanAbholen(id, los) {
    const C = clanKasse(), b = C.bote[id], schon = id + '|' + (b && b.c); if (gast || !b || C.da[schon]) return null; const jeKg = rohwert(los.w) / einheit(los.w) * F() * mPreis(), kg = klemme(Math.min(zerlegeRate() * 95, .35 * los.wert * massstab() / jeKg), 60, 1e15), q = kg / einheit(los.w), x = wrack(los.w, 1, { beute: [], leicht: q });
    x.beute = los.teile.map(t => t.slice()); x.anz = x.beute.length; if (los.fund && Z.frei.museum) x.fund = zufallsfund(); x.gold = Math.max(0, los.wert * massstab() - kg * jeKg); x.clan = 1;
    Z.bilanz[0].clan = (Z.bilanz[0].clan || 0) - b.geld; delete C.bote[id]; C.da[schon] = Date.now(); for (const k in C.da) if (Date.now() - C.da[k] > 15 * 864e5) delete C.da[k]; zaehle('clanSieg'); H.warte.unshift(x); melde('unterwegs', x); return x;
  }
  /* Ausschnitt für Freunde, die zuschauen: nur der offene Hof, ohne Kontostand, Lagerteile und Aktien */
  function schau(z) {
    const o = z.hoefe[z.hof], l = { v: 1, zeit: z.zeit, uhr: z.uhr, tag: z.tag, geld: 0, umsatz: 0, stufe: z.stufe, karten: z.karten, wahl: 0, turbo: 0, turboAn: false, teile: {}, rezepte: {}, versucht: {}, fundkiste: {}, museum: z.museum, hoefe: [o], hof: 0, naechste: z.naechste, markt: z.markt, ereignis: null, ereignisIn: 1e9, boerse: null, konkurrent: { k: 0, anteil: 0 }, kredit: null, investor: null, kunden: {}, einstieg: 99, ziele: [], zaehler: { zerlegt: 1 }, erfolge: {}, frei: z.frei, bilanz: [{}], einkommen: z.einkommen, gold: 1e9, einst: {}, spitze: 0 };
    return JSON.stringify(Object.assign(l, { markt: Object.fromEntries(Object.entries(z.markt).map(([k, m]) => [k, { x: m.x, d: m.d, h: [m.x] }])), hoefe: [Object.assign({}, o, { auktionen: [], anzeigen: [], auftraege: [] })] }), (k, v) => k[0] === '_' || k === 'job' || k === 'nx' || k === 'ny' ? undefined : typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(6) : v);
  }
  function zuschauen(z) { lade(z); gast = true; return Z; }

  /* ---------- Rückkehr nach einer Pause ---------- */
  const offlineMax = () => 3 * 3600 * karte('offline');
  function offline(sek) {
    if (sek < 60) return null; const t = Math.min(sek, offlineMax()), eff = .6, r = probe(H), erg = { sek, t, geld: 0, lager: {}, teile: [], fund: null };
    const van = H.geraete.some(g => g.a === 'laster');
    if (r.geld > 0) erg.geld += r.geld * t * eff;
    if (!van) for (const m in r.lager) { const n = insLager(m, r.lager[m] / r.sek * t * eff); if (n > .01) erg.lager[m] = n; }
    for (const h of Z.hoefe) if (h !== H) erg.geld += h.rate * t * eff;
    const l = Object.keys(r.teile); if (l.length) { const n = Math.min(12, 2 + Math.floor(t / 900)); for (let i = 0; i < n; i++) { const { t: tt, s } = tles(waehle(l)), st = s + (Math.random() < .3 ? 1 : 0) + (Math.random() < t / 40000 ? 1 : 0); erg.teile.push({ t: tt, s: st }); gibTeil(tt, st, 1, true); } }
    if (Z.frei.museum && Math.random() < Math.min(.75, t / 14000)) { erg.fund = zufallsfund(); Z.fundkiste[erg.fund] = (Z.fundkiste[erg.fund] || 0) + 1; }
    if (erg.geld > 0) { Z.geld += erg.geld; Z.umsatz += erg.geld; Z.bilanz[0].material = (Z.bilanz[0].material || 0) + erg.geld; }
    Z.turbo += Math.min(120, t / 60);
    return erg.geld > 0 || erg.teile.length || Object.keys(erg.lager).length ? erg : null;
  }

  const speichern = () => { Z.zuletzt = Date.now(); return JSON.stringify(Z, (k, v) => k[0] === '_' ? undefined : (k === 'job' || k === 'nx' || k === 'ny') ? undefined : typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(8) : v); };
  const firmenwert = () => { let s = Z.geld + B.wert(Z.boerse); if (Z.clan) for (const k in Z.clan.bote) s += Z.clan.bote[k].geld; for (const k in Z.teile) { const { t, s: st } = tles(k); s += teilWert(t, st) * Z.teile[k]; } for (const h of Z.hoefe) for (const g of h.geraete) s += D.BAU[g.a].c * K(h) + reihe(grundAusbau(g.a) * K(h), 1.15, 1, g.st - 1); for (const m in H.lager) s += H.lager[m] * preis(m); return s - (Z.kredit ? Z.kredit.offen : 0); };

  return {
    get Z() { return Z; }, get H() { return H; }, get bieten() { return bieten; }, D, GB, GH, TAG_S, FLAECHE, FERN,
    auf, neu, lade, schritt, speichern, clanKasse, clanPreis, clanBieten, clanZurueck, clanAbholen, schau, zuschauen, get gast() { return gast; }, offline, offlineMax, probe, ratenNeu,
    ort, F, preis, kurs, proMinute, massstab, nebenhoefe, buche, kann, summe, zaehle, karte, museum, nacht, luft, firmenwert, uebernahmeBonus, turbo,
    werte, rechneWerte, fahrwerte, stufenFaktor, sternFaktor, naechsteMeile, meilen, einKap, ausKap, nimmtAn, haufenKap, inReichweite, kranLeistung, zerlegeRate, engpass, kette, lasterDauer, lasterKap, sammlerBonus,
    besitzt, belegtAt: (x, y) => belegt[zelle(x, y)], kannStellen, stellbar, mass, objekt, mitte, gid, weg, versetze,
    schlag, schlagKg, aufheben, griffKg, loesche, lagerKap, lagerVoll, lagerFrei, verkaufe, verkaufeAlles, reserviert,
    tkey, tles, teilWert, gibTeil, nimmTeil, verkaufeTeil, verkaufeTeile, einschmelzen, verschmelze, verschmelzeAlles,
    wrack, einheit, rohwert, schaetz, warteKap, liefere, vertragInfo, vertragPreis, vertragAb,
    ausbauInfo, ausbauPreis, ausbauen, buchtPreis, buchtKaufen, grundPreis, grundKaufen,
    vorschau, rezeptFuer, baubar, anzahl, bauPreis, bauen, tauscheTeil, zerlegeGeraet, kunst, kunstWert, ERSATZ, ersatzPreis, ersatzKaufen,
    anzeigeKaufen, feilschen, bieteStart, biete, bieteEnde, scannerBlick, konkurrentName,
    auftragAn, auftragAb, auftragWeg, teilekiste, kreditRate: rate, kreditMax, kreditNehmen, kreditTilgen, investorAngebot, investorNehmen, investorRaus,
    konkurrentWert, anteilPreis, anteilKaufen, orakel, limit, einsatzMax, POSMAX, handeln, glattstellen, nachschiessen, restauriert, fundWert,
    raketeInfo, raketeEinlagern, raketeBauen, guete, K, schub, kannStarten, starten, wechsle, hofUmbenennen,
    stufeAb, fortschritt, karten3, kartenProzent, karteNehmen, einstieg, zielStand, zielAbholen, goldFang, darfVerkaufen,
  };
})();

if (typeof module !== 'undefined') module.exports = Spiel;
