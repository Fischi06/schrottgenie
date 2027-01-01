/* Schrottgenie – Börse „BLITZ“
   Kurse, Nachrichten, Short- und Long-Positionen mit Hebel.
   Kein Zugriff auf die Oberfläche: läuft auch im Testlauf unter Node. */
'use strict';

const Boerse = (() => {
  const zuf = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const normal = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * Math.random()); };
  const waehle = a => a[Math.floor(Math.random() * a.length)];
  const KERZE = 4;            // Sekunden je Kerze
  const KERZEN = 72;          // so viele Kerzen bleiben gespeichert

  /* vol: Schwankung je Sekunde, si: übliche Short-Quote */
  const TITEL = {
    VLT: { n: ['Voltaro Motors', 'Voltaro Motors'], x: ['E-Autos', 'Electric cars'], f: '#ff7a59', p: 84, vol: .0040, si: .16 },
    KWN: { n: ['Kupferwerke Nord', 'Northern Copper'], x: ['Folgt dem Kupferpreis auf deinem Hof', 'Follows the copper price in your yard'], f: '#e09a4f', p: 62, vol: .0026, si: .10 },
    PXL: { n: ['Pixelfon', 'Pixelfon'], x: ['Handys', 'Phones'], f: '#6fa8ff', p: 147, vol: .0033, si: .12 },
    DED: { n: ['Drei-Euro-Döner', 'Three-Euro-Kebab'], x: ['Systemgastronomie', 'Fast food'], f: '#ffd166', p: 3, vol: .0038, si: .20 },
    MND: { n: ['Mondreise', 'Moontrip'], x: ['Weltraumtourismus. Sehr nervös.', 'Space tourism. Very jumpy.'], f: '#b79cff', p: 219, vol: .0062, si: .26 },
    KON: { n: null, x: ['Dein Konkurrent. Fällt, wenn du ihn bei Auktionen schlägst.', 'Your competitor. Falls when you beat them at auctions.'], f: '#7ad3a8', p: 100, vol: .0034, si: .14 },
  };
  const KUERZEL = Object.keys(TITEL);

  const QUELLE = {
    blatt: { n: ['Kurszettel', 'Price Sheet'], wahr: .86, gew: 4 },
    foren: { n: ['Aktien-Forum', 'Stock forum'], wahr: .58, gew: 3 },
    flo:   { n: ['Rendite-Ronny', 'Returns Ronny'], wahr: .34, gew: 3 },
  };

  /* Nachrichten: [Richtung, Deutsch, Englisch] */
  const MELDUNG = {
    VLT: [[-1, 'Voltaro ruft 80.000 Autos zurück: Hupe spielt nur noch Schlager', 'Voltaro recalls 80,000 cars: horn only plays schlager'], [-1, 'Voltaro-Akku verliert bei Kälte die Lust', 'Voltaro battery loses motivation in the cold'], [-1, 'Voltaro-Chef postet Firmengeheimnis als Urlaubsfoto', 'Voltaro boss posts trade secret as holiday photo'], [1, 'Voltaro lädt jetzt in vier Minuten voll', 'Voltaro now charges in four minutes'], [1, 'Stadt bestellt 2.000 Voltaro-Busse', 'City orders 2,000 Voltaro buses']],
    KWN: [[-1, 'Riesiges Kupfervorkommen unter Freibad entdeckt', 'Huge copper deposit found under public pool'], [-1, 'Kupferwerke Nord: Ofen drei Wochen kalt', 'Northern Copper: furnace cold for three weeks'], [1, 'Kabeldiebe treiben Kupferpreis nach oben', 'Cable thieves push copper price up'], [1, 'Kupferwerke Nord ergattern Großauftrag der Bahn', 'Northern Copper lands huge railway order']],
    PXL: [[-1, 'Neues Pixelfon biegt sich in der Hosentasche', 'New Pixelfon bends in your pocket'], [-1, 'Pixelfon streicht Ladekabel, Akku und Humor', 'Pixelfon drops charger, battery and humour'], [-1, 'Pixelfon-Update macht alle Fotos quadratisch', 'Pixelfon update makes all photos square'], [1, 'Pixelfon-Schlange reicht bis zur Autobahn', 'Pixelfon queue reaches the motorway'], [1, 'Pixelfon faltet jetzt sechsmal', 'Pixelfon now folds six times']],
    DED: [[-1, 'Drei-Euro-Döner kostet jetzt acht Euro', 'Three-Euro-Kebab now costs eight euros'], [-1, 'Drei-Euro-Döner: Soße „mit scharf“ war nur rot', 'Three-Euro-Kebab: "spicy" sauce was just red'], [-1, 'Gericht: Drei Euro müssen drei Euro sein', 'Court: three euros must be three euros'], [1, 'Drei-Euro-Döner eröffnet Filiale im Fitnessstudio', 'Three-Euro-Kebab opens branch inside a gym'], [1, 'Kanzler mit Döner gesehen, Aktie knuspert', 'Chancellor seen with kebab, stock crisps up']],
    MND: [[-1, 'Mondreise: Rakete steht falsch herum', 'Moontrip: rocket was upside down'], [-1, 'Mondreise-Tickets gelten doch nur für den Bahnhof', 'Moontrip tickets only valid to the station'], [-1, 'Mondreise verschiebt Start auf „bald“', 'Moontrip delays launch to "soon"'], [1, 'Mondreise verkauft Fensterplätze', 'Moontrip sells window seats'], [1, 'Milliardär bucht Rückseite des Mondes', 'Billionaire books the far side of the moon']],
    KON: [[-1, 'Razzia bei {}: Bilanz war aus Pappe', 'Raid at {}: balance sheet was made of cardboard'], [-1, '{} verliert Großkunden', '{} loses key customer'], [-1, 'Kran von {} liegt im Kanal', 'Crane of {} is lying in the canal'], [1, '{} meldet Rekordquartal', '{} reports record quarter'], [1, '{} kauft neuen Superkran', '{} buys new super crane']],
  };
  const FLO = [['Alles rein! Nicht drüber nachdenken!', 'All in! Do not think about it!'], ['Diese EINE Aktie macht dich reich', 'This ONE stock will make you rich'], ['Ich habe meine Oma beliehen. Kauft!', 'I mortgaged my grandma. Buy!']];

  function neu() {
    const t = {};
    for (const k of KUERZEL) {
      const T = TITEL[k], h = []; let p = T.p;
      for (let i = 0; i < KERZEN; i++) { const o = p; let hi = p, lo = p; for (let j = 0; j < KERZE; j++) { p *= Math.exp(normal() * T.vol + Math.log(T.p / p) * .01); hi = Math.max(hi, p); lo = Math.min(lo, p); } h.push([o, hi, lo, p]); }
      t[k] = { p, fair: T.p, h, mom: 0, si: T.si, wirk: 0, wt: 0, sq: null };
    }
    return { t, pos: [], news: [], uhr: 0, kt: 0, tn: 8, nr: 1, xp: 0, serie: 0, gewinn: 0, best: 0, alt: [] };
  }

  const stufe = b => 1 + Math.floor(Math.pow(b.xp / 3, .62));
  const HEBEL = [[1, 1], [2, 1], [5, 2], [10, 5], [20, 9]];
  const RANG = [['Kiosk-Spekulant', 'Kiosk speculator'], ['Kellerhändler', 'Basement trader'], ['Kurvenleser', 'Chart whisperer'], ['Hinterhof-Hai', 'Backyard shark'], ['Leerverkäufer', 'Short seller'], ['Bärenmarkt-Bändiger', 'Bear market tamer'], ['Wolf vom Wertstoffhof', 'Wolf of Waste Street'], ['Börsenlegende', 'Market legend']];
  const rang = b => RANG[Math.min(RANG.length - 1, Math.floor((stufe(b) - 1) / 2))];

  let melde = () => {};
  let konName = 'Rostfrei Recycling';
  const name = k => k === 'KON' ? konName : _B(TITEL[k].n);
  const _B = a => (typeof _ === 'function' ? _(a) : a[0]);

  /* ---------- Nachricht ---------- */
  function nachricht(b, opt = {}) {
    const s = opt.s || waehle(KUERZEL), liste = MELDUNG[s].filter(m => !opt.r || m[0] === opt.r);
    let m = waehle(liste);
    if (b.news[0] && b.news[0].de === m[1]) m = waehle(liste);
    let q = opt.q;
    if (!q) { let g = zuf(10); for (const [k, v] of Object.entries(QUELLE)) { g -= v.gew; if (g <= 0) { q = k; break; } } }
    const wahr = opt.wahr !== undefined ? opt.wahr : Math.random() < QUELLE[q].wahr;
    const T = b.t[s], staerke = (opt.st || zuf(.09, .24)) * (TITEL[s].vol / .0036) * m[0];
    // Ein Teil steckt sofort im Kurs, der Rest folgt, oder alles dreht um.
    T.p *= Math.exp(staerke * .4);
    T.wirk = wahr ? staerke * .6 : -staerke * zuf(.4, .7);
    T.wt = zuf(34, 52);
    T.fair *= Math.exp(wahr ? staerke * .8 : 0);
    const n = { i: b.nr++, s, r: m[0], q, wahr, t: b.uhr, de: m[1].replace('{}', konName), en: m[2].replace('{}', konName) };
    if (q === 'flo' && Math.random() < .5) { const f = waehle(FLO); n.zde = f[0]; n.zen = f[1]; }
    b.news.unshift(n); if (b.news.length > 14) b.news.length = 14;
    melde('news', n);
    return n;
  }

  /* ---------- Kurse, einmal je Sekunde ---------- */
  function sekunde(b, kupfer) {
    b.uhr++;
    const neueKerze = b.uhr % KERZE === 0;
    for (const k of KUERZEL) {
      const T = b.t[k], S = TITEL[k];
      if (k === 'KWN' && kupfer) T.fair += (S.p * Math.pow(kupfer, .9) - T.fair) * .02;
      else T.fair *= Math.exp(normal() * S.vol * .35 + Math.log(S.p / T.fair) * .0008);
      let d = normal() * S.vol + Math.log(T.fair / T.p) * .006 + T.mom * .12;
      if (T.wt > 0) { const teil = T.wirk / T.wt; d += teil; T.wirk -= teil; T.wt--; }
      if (T.sq) {
        T.sq.t++;
        if (T.sq.t <= T.sq.auf) d += T.sq.h / T.sq.auf;
        else if (T.sq.t <= T.sq.auf + T.sq.ab) { if (T.sq.bleibt && T.sq.t === T.sq.auf + 1) T.fair = T.p * 1.04; d -= T.sq.h * (T.sq.bleibt ? .06 : .9) / T.sq.ab; }     // manchmal bleibt der Kurs oben
        else { T.sq = null; T.si = S.si * .6; }
      }
      d = Math.max(-.12, Math.min(.12, d));
      T.p = Math.max(S.p * .02, T.p * Math.exp(d));
      T.mom = T.mom * .82 + d * .18;
      // Fällt der Kurs, steigt die Short-Quote. Viele Shorts machen den Squeeze möglich.
      T.si = Math.max(.03, Math.min(.55, T.si + (S.si - T.si) * .005 - d * .3 + normal() * .0025));
      if (!T.sq && T.si > .24 && T.wt <= 0 && Math.random() < (T.si - .22) * .075) {
        T.sq = { t: 0, auf: Math.round(zuf(12, 36)), ab: Math.round(zuf(24, 48)), h: zuf(.32, .72), bleibt: Math.random() < .38 };
        melde('squeeze', { s: k });
      }
      const c = T.h[T.h.length - 1];
      if (neueKerze) { T.h.push([T.p, T.p, T.p, T.p]); if (T.h.length > KERZEN) T.h.shift(); }
      else { c[1] = Math.max(c[1], T.p); c[2] = Math.min(c[2], T.p); c[3] = T.p; }
    }
    b.tn--;
    if (b.tn <= 0) { nachricht(b); b.tn = zuf(24, 46); }
  }

  /* ---------- Positionen ---------- */
  const leihe = (b, p) => p.r < 0 ? (.004 + b.t[p.s].si * .022) : .002;       // Anteil je Minute auf den gehebelten Betrag
  const gewinn = (b, p) => p.einsatz * p.hebel * p.r * (b.t[p.s].p - p.k0) / p.k0 - p.geb;
  const liqKurs = p => p.k0 * (1 - p.r * (1 - p.geb / p.einsatz) / p.hebel);
  const gebunden = b => b.pos.reduce((s, p) => s + p.einsatz, 0);
  const wert = b => b.pos.reduce((s, p) => s + Math.max(0, p.einsatz + gewinn(b, p)), 0);

  function oeffnen(b, s, r, einsatz, hebel, sl, tp) {
    const T = b.t[s];                                        // kleiner Aufschlag auf den Kurs: der Spread
    const p = { i: b.nr++, s, r, einsatz, hebel, k0: r > 0 ? T.p * 1.0012 : T.p * .9988, sl: sl || 0, tp: tp || 0, t0: b.uhr, geb: 0, warn: false, sq: false };
    b.pos.push(p);
    T.si = Math.min(.55, T.si + (r < 0 ? .004 : -.002));
    return p;
  }

  function schliessen(b, i, grund) {
    const j = b.pos.findIndex(p => p.i === i); if (j < 0) return null;
    const p = b.pos[j]; b.pos.splice(j, 1);
    let g = grund === 'liq' ? -p.einsatz : Math.max(-p.einsatz, gewinn(b, p));
    const erg = { p, g, zurueck: p.einsatz + g, grund: grund || 'hand', kurs: b.t[p.s].p, proz: g / p.einsatz, squeeze: !!b.t[p.s].sq };
    b.xp += g > 0 ? 3 : 1; b.serie = g > 0 ? b.serie + 1 : 0; b.gewinn += g; b.best = Math.max(b.best, g);
    b.alt.unshift({ s: p.s, r: p.r, g, h: p.hebel }); if (b.alt.length > 12) b.alt.length = 12;
    melde('zu', erg);
    return erg;
  }

  function pruefen(b) {
    for (const p of b.pos.slice()) {
      p.geb += p.einsatz * p.hebel * leihe(b, p) / 60;
      const g = gewinn(b, p), q = g / p.einsatz;
      if (q <= -1) schliessen(b, p.i, 'liq');
      else if (p.sl && q <= -p.sl) schliessen(b, p.i, 'sl');
      else if (p.tp && q >= p.tp) schliessen(b, p.i, 'tp');
      else if (q < -.7 && !p.warn) { p.warn = true; melde('margin', p); }
      else if (q > -.45) p.warn = false;
    }
  }

  function schritt(b, dt, kupfer) {
    b.kt += dt; let n = 0;
    while (b.kt >= 1 && n++ < 30) { b.kt -= 1; sekunde(b, kupfer); pruefen(b); }
    if (n >= 30) b.kt = 0;
  }

  /* Von außen: Ereignisse auf dem Hof bewegen Kurse */
  const stoss = (b, s, r) => { const T = b.t[s]; T.p *= Math.exp(r); T.fair *= Math.exp(r * .7); };

  return { TITEL, KUERZEL, QUELLE, HEBEL, KERZE, KERZEN, neu, schritt, nachricht, oeffnen, schliessen, gewinn, liqKurs, leihe, gebunden, wert, stufe, rang, stoss, name,
    setzeMelder: f => { melde = f; }, setzeKonkurrent: n => { konName = n; } };
})();

if (typeof module !== 'undefined') module.exports = Boerse;
