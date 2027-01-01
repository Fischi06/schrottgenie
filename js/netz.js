/* Schrottgenie: die Verbindung nach draußen.
   Nur diese Datei kennt den Server. Für eine eigene App wird genau sie ausgetauscht, alles andere bleibt, wie es ist. */
const Netz = window.Netz = (() => {
  'use strict';
  const schlaf = ms => new Promise(r => setTimeout(r, ms)), frist = (p, ms) => Promise.race([p, schlaf(ms).then(() => { throw { code: 'zeit' }; })]);
  const kopie = x => JSON.parse(JSON.stringify(x === undefined ? null : x));
  let db = null, id = null, darf = null, versatz = 0, zustand = 'sucht', anlauf = null;     // zustand: sucht, an oder aus

  /* Findet heraus, wer spielt. Liefert null, wenn niemand angemeldet ist. */
  function start() {
    return anlauf || (anlauf = (async () => {
      try {
        const q = window.Konto || window.claude; if (!q || !q.use) return null;     // Webseite: js/konto.js, sonst die Datenbank von Claude
        const [d, u] = await Promise.all([q.use('db'), q.use('user')]); if (!d || !u) return null;
        const i = await u.id(); if (!i) return null; try { darf = await u.can('data.write'); } catch (e) { darf = null; }
        db = d; id = String(i); return id;
      } catch (e) { return null; } finally { zustand = id ? 'an' : 'aus'; }
    })());
  }
  /* recht = nicht erlaubt, voll = kein Platz mehr, netz = später noch einmal */
  const art = e => { const c = String(e && e.code || ''); return /invalid|not_granted|revoked|disabled|removed|denied/.test(c) ? 'recht' : /quota/.test(c) ? 'voll' : 'netz'; };
  async function nochmal(f) { try { return await frist(f(), 12000); } catch (e) { if (!e || !/unavailable|exhausted/.test(e.code)) throw e; await schlaf(1600); return frist(f(), 12000); } }

  /* ---------- Einträge: sammlung/<wer>, jeder schreibt nur seinen eigenen ---------- */
  const kette = {}, nach = (k, f) => { const p = (kette[k] || Promise.resolve()).then(f, f); kette[k] = p.catch(() => {}); return p; };     // je Eintrag nie zwei Zugriffe zugleich
  const ort = (s, wer) => db.doc(s + '/' + (wer || id)), bild = x => ({ da: !!x.exists, frisch: !(x.metadata && x.metadata.fromCache), d: x.exists ? kopie(x.data()) : null });
  const lies = async (s, wer) => bild(await nochmal(() => ort(s, wer).get()));
  const schreibe = (s, f) => nach(s, async () => { try { const r = await nochmal(f); if (darf === null) darf = true; return r; } catch (e) { if (art(e) === 'recht' && darf === null) darf = false; throw e; } });
  const setze = (s, d) => schreibe(s, () => ort(s).set(d)), aendere = (s, d) => schreibe(s, () => ort(s).update(d)), loesche = s => schreibe(s, () => ort(s).delete());
  const zeilen = q => q.docs.map(x => Object.assign(kopie(x.data()) || {}, { id: x.id }));
  const suche = async (s, feld, op, wert, n = 60) => zeilen(await nochmal(() => db.collection(s).where(feld, op, wert).limit(n).get()));

  /* Meldet jede Änderung. Geht das live nicht, wird alle 30 Sekunden nachgesehen. */
  function folge(quelle, gib) {
    let aus = null, zu = false, takt = null; const g = x => { if (!zu) try { gib(x); } catch (e) { console.error(e); } }, hol = () => quelle.get().then(g, () => {}), ersatz = () => { if (zu || takt) return; takt = setInterval(hol, 30000); hol(); };
    try { aus = quelle.onSnapshot(g, ersatz); } catch (e) { ersatz(); }
    return () => { zu = true; clearInterval(takt); try { if (aus) aus(); } catch (e) { /* egal */ } };
  }
  const horche = (s, feld, op, wert, f, n = 60) => folge(db.collection(s).where(feld, op, wert).limit(n), q => f(zeilen(q), !(q.metadata && q.metadata.fromCache))), horcheEins = (s, wer, f) => folge(ort(s, wer), x => f(bild(x)));

  /* ---------- Sicherung im eigenen Konto, für niemanden sonst lesbar ---------- */
  const privat = n => db.doc('data/users/' + id + '/' + n);
  const sicherung = { lies: async n => bild(await nochmal(() => privat(n).get())), schreib: (n, d) => nach('p' + n, () => nochmal(() => privat(n).set(d))), weg: n => nach('p' + n, () => nochmal(() => privat(n).delete())) };

  /* Uhren auf Handys gehen falsch. Für Auktionen zählt die Zeit des Servers. */
  let gestellt = false;
  async function uhr() { if (gestellt || !id) return; gestellt = true; try { const a = Date.now(), r = await frist(privat('uhr').acquire({ holder: 'uhr' + a, ttlMs: 1000 }), 8000), b = Date.now(), s = Date.parse(r.expiresAt); if (r.acquired && s > 0 && b - a < 5000) { const v = s - 1000 - (a + b) / 2; if (Math.abs(v) > 1500) versatz = v; } } catch (e) { /* dann zählt die Uhr des Geräts */ } }

  /* Ein Eintrag darf höchstens 256 KB haben. Gepackt passt auch ein Imperium mit 50 Standorten hinein. */
  async function packe(t) {
    try { const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let x = ''; for (let i = 0; i < b.length; i += 8192) x += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return 'gz:' + btoa(x); } catch (e) { return t; }
  }
  async function entpacke(t, max = Infinity) {     // max schützt vor fremden Daten, die sich beim Auspacken riesig aufblähen
    if (t.slice(0, 3) !== 'gz:') return t; const r = atob(t.slice(3)), b = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) b[i] = r.charCodeAt(i);
    const l = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), d = new TextDecoder(); let x = '', n = 0;
    for (;;) { const { done, value } = await l.read(); if (done) return x + d.decode(); n += value.length; if (n > max) { l.cancel().catch(() => {}); throw { code: 'zu_gross' }; } x += d.decode(value, { stream: true }); }
  }
  return { start, lies, setze, aendere, loesche, suche, horche, horcheEins, sicherung, uhr, packe, entpacke, art, jetzt: () => Date.now() + versatz, get id() { return id; }, get darf() { return darf; }, get zustand() { return zustand; } };
})();
