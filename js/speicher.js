/* Schrottgenie: Einstellungen und der Spielstand. Jedes Konto hat genau einen, und jedes Gerät hat seinen eigenen.
   Es zählt, was auf dem Gerät liegt. Im Konto liegt nur eine Sicherung davon, falls der Browser seinen Speicher leert. */
const Speicher = window.Speicher = (() => {
  'use strict';
  const K = 'schrottgenie.', RAM = {};
  const lies = k => { try { const v = localStorage.getItem(K + k); return v === null ? (RAM[k] === undefined ? null : RAM[k]) : v; } catch (e) { return RAM[k] === undefined ? null : RAM[k]; } };
  const schreib = (k, v) => { RAM[k] = v; try { localStorage.setItem(K + k, v); return true; } catch (e) { return false; } };
  const weg = k => { delete RAM[k]; try { localStorage.removeItem(K + k); } catch (e) { /* egal */ } };
  const js = t => { try { return t ? JSON.parse(t) : null; } catch (e) { return null; } };
  const klein = Math.min(screen.width || 999, screen.height || 999) < 600;
  const einst = Object.assign({ ton: 70, musik: 45, hud: 100, grafik: klein ? 1 : 2, schatten: true, sprache: /^de/i.test(navigator.language || 'de') ? 'de' : 'en' }, js(lies('einst')) || {});

  function anwenden(k) {
    if (!k || k === 'sprache') { setzeSprache(einst.sprache); document.documentElement.lang = einst.sprache; }
    if (!k || k === 'ton' || k === 'musik') Klang.setze(einst.ton / 100, einst.musik / 100);
    if (!k || k === 'hud') UI.layout();
    if (!k || k === 'grafik' || k === 'schatten') Welt.einstellen(einst.grafik, einst.schatten);
  }
  function setze(k, v) { einst[k] = v; schreib('einst', JSON.stringify(einst)); anwenden(k); }

  /* ---------- Der Spielstand auf diesem Gerät ---------- */
  let konto = lies('konto') || 'gast', letzterFehler = false;
  const platz = (k = konto) => 'stand.' + k, info = (k = konto) => js(lies(platz(k) + '.info'));
  const zahlen = i => ({ w: Math.max(0, Math.floor(+i.w || 0)), stufe: +i.stufe || 0, geld: +i.geld || 0, zeit: +i.zeit || 0, t: +i.t || 0, erstellt: +i.erstellt || 0 });
  function lade() { const z = js(lies(platz())); return z && z.hoefe && z.boerse ? z : null; }
  const legAb = (text, i) => { const a = schreib(platz(), text), b = schreib(platz() + '.info', JSON.stringify(i)); letzterFehler = !(a && b); };
  function sichere(text, i, sofort) { i.t = Date.now(); legAb(text, i); merke(text, i, sofort); }
  function loesche() { weg(platz()); weg(platz() + '.info'); offen = null; if (Netz.id) { schreib('tot.' + konto, '1'); raeumeBald(0); } }
  /* Bis Version 1.0 gab es drei Plätze. Der mit der meisten Spielzeit wird zum Spielstand, die anderen bleiben unberührt liegen. */
  function umzug() {
    if (!lies('umzug')) { const b = [1, 2, 3].map(n => [n, js(lies(n + '.info')), js(lies(String(n)))]).filter(x => x[1] && x[2] && x[2].hoefe).sort((x, y) => (+y[1].zeit || 0) - (+x[1].zeit || 0))[0]; if (b && !info()) legAb(lies(String(b[0])), zahlen(Object.assign({ erstellt: b[2].erstellt }, b[1]))); schreib('umzug', '1'); }
    if (info() && !lade()) { weg(platz()); weg(platz() + '.info'); }     // kaputt: dann hilft die Sicherung
  }

  /* ---------- Sicherung im eigenen Konto, eine je Art von Gerät ---------- */
  const GERAET = (() => { const a = navigator.userAgent || '', tipp = navigator.maxTouchPoints > 1; return /iPhone|iPod/.test(a) ? 'iphone' : /iPad/.test(a) || /Macintosh/.test(a) && tipp ? 'ipad' : /Android/.test(a) ? (/Mobile/.test(a) ? 'android' : 'androidtablet') : /CrOS/.test(a) ? 'chromebook' : /Macintosh/.test(a) ? 'mac' : /Windows/.test(a) ? 'windows' : 'pc'; })();
  const t0 = Date.now(); let fertig = false, zustand = 'aus', bereit = false, offen = null, schreibt = false, zuletzt = 0, versuch = 0, frage = null;
  function merke(text, i, sofort) { if (!bereit || lies('tot.' + konto)) return; offen = { t: i.t, info: i, z: text }; if (sofort || Date.now() - zuletzt > (letzterFehler ? 20000 : 60000)) sende(); }
  async function sende() {
    // Kein Recht oder kein Platz im Konto: dann nur noch auf dem Gerät. Netz weg: beim nächsten Mal noch einmal.
    if (schreibt || !offen) return; const d = offen; offen = null; schreibt = true; zuletzt = Date.now();
    try { await Netz.sicherung.schreib(GERAET, { t: d.t, info: d.info, z: await Netz.packe(d.z) }); zustand = 'an'; } catch (e) { zustand = 'fehler'; if (Netz.art(e) !== 'netz') bereit = false; else if (!offen) offen = d; }
    schreibt = false; if (offen && zustand === 'an') setTimeout(sende, 1500);
  }
  async function raeume() { await Netz.sicherung.weg(GERAET); weg('tot.' + konto); }
  const raeumeBald = n => raeume().catch(() => { if (n < 6) setTimeout(() => raeumeBald(n + 1), 20000); });
  const auspacken = async d => { if (!d || typeof d.z !== 'string' || !d.info) return null; const z = await Netz.entpacke(d.z), s = js(z); return s && s.hoefe ? { z, info: zahlen(Object.assign({}, d.info, { t: d.t, erstellt: d.info.erstellt || s.erstellt })) } : null; };
  const nimm = k => { legAb(k.z, k.info); };

  /* Sucht Konto und Sicherung. wahl(sicherung, hier) fragt nach, wenn beide etwas Eigenes haben, und liefert true für die Sicherung.
     wechsel() meldet, dass jetzt ein anderes Konto spielt. */
  async function start(wahl, wechsel) {
    frage = wahl; const alt = lies(platz() + '.info'), i = await Netz.start();
    if (i) {
      if (i !== konto) {
        if (konto === 'gast' && info() && !info(i)) { const z = lies(platz()), f = info(); weg(platz()); weg(platz() + '.info'); konto = i; legAb(z, f); } else { wechsel(); konto = i; umzug(); }
        schreib('konto', konto);
      }
      await pruefe();
    }
    fertig = true; return lies(platz() + '.info') !== alt;     // true: es ist ein anderer Stand da als beim Laden
  }
  async function pruefe() {
    try {
      if (lies('tot.' + konto)) await raeume();
      else {
        const r = await Netz.sicherung.lies(GERAET); if (!r.da && !r.frisch) throw { code: 'zeit' }; let k = await auspacken(r.d); const l = info();
        if (!k && !l) for (const n of [1, 2, 3]) { const a = await Netz.sicherung.lies('slot' + n).then(x => auspacken(x.d), () => null); if (a && (!k || a.info.zeit > k.info.zeit)) k = a; }     // Stände aus Version 1.0
        const hier = info(), gleich = k && hier && k.info.erstellt === hier.erstellt, geprueft = hier && lies('ok.' + konto) === String(hier.erstellt);     // dieses Spiel wurde schon einmal mit dem Konto verglichen
        if (k && (!hier || k.info.zeit - hier.zeit > 20 && (gleich || !geprueft)) && await frage(k, hier)) nimm(k);
      }
      const l = info(); if (l) schreib('ok.' + konto, String(l.erstellt)); bereit = true; zustand = 'an'; if (l) merke(lies(platz()), l, true);
    } catch (e) { zustand = 'fehler'; if (Netz.art(e) === 'netz' && ++versuch < 8) setTimeout(pruefe, 15000); }
  }
  const status = () => letzterFehler && bereit ? _('Dieser Browser erlaubt keinen Speicher. Dein Spiel wird in deinem Konto gesichert.', 'This browser allows no storage. Your game is backed up in your account.') : letzterFehler ? _('Speichern geht gerade nicht. Lass das Spiel offen, solange du spielst.', 'Saving does not work right now. Keep the game open while you play.') : bereit ? _('Dein Spielstand gehört zu diesem Gerät und speichert von allein. In deinem Konto liegt eine Sicherung davon.', 'Your save belongs to this device and is stored automatically. Your account keeps a backup of it.') : _('Dein Spielstand gehört zu diesem Gerät und speichert von allein.', 'Your save belongs to this device and is stored automatically.');
  umzug();
  return { einst, setze, anwenden, info, lade, sichere, loesche, start, status, lies, schreib, weg, js, get konto() { return konto; }, get sucht() { return !fertig && Date.now() - t0 < (Netz.id ? 12000 : 5000); }, get zustand() { return zustand; }, get bereit() { return bereit; }, geraet: GERAET };
})();
