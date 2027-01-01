/* Schrottgenie: Start, Hauptschleife, Laden und Speichern */
const Main = window.Main = (() => {
  'use strict';
  const S = Spiel, $ = id => document.getElementById(id), PAUSE = { menue: 1, einst: 1, notiz: 1 };
  const ruhe = matchMedia('(prefers-reduced-motion: reduce)'); let spielt = false, eigen = null, letzte = 0, sTakt = 0, lTakt = 0, wegSeit = 0, kreis = .6, mess = [], gebremst = false, laeuft = false, ohneBild = 0;

  /* Hinter dem Titel arbeitet dein letzter Hof, beim ersten Mal ein Beispielhof. Davon wird nichts gespeichert. */
  function hintergrund() {
    const i = Speicher.info(); let z = i && i.stufe >= 4 ? Speicher.lade() : null; if (!z) z = JSON.parse(JSON.stringify(window.DEMO)); z.ereignis = null; z.einstieg = 99; z.boerse.pos = [];
    try { S.lade(z); } catch (e) { S.lade(JSON.parse(JSON.stringify(window.DEMO))); }
  }
  const liegt = () => { const r = $('welt').getBoundingClientRect(); return r.width > r.height; };
  const totale = () => { const g = S.H.geraete.filter(x => x.x !== undefined).concat(S.H.buchten), m = [0, 0]; for (const x of g) { m[0] += x.x / g.length; m[1] += x.y / g.length; } Welt.fokusPunkt(Welt.wx(m[0]), Welt.wz(m[1]), liegt() ? 30 : 38); };
  function frisch() { UI.leeren(); Welt.neuLaden(); Welt.bild(0); }
  function sichere(sofort) { if (!spielt || !S.Z) return; const Z = S.Z; Speicher.sichere(S.speichern(), { w: S.H.w, stufe: Z.stufe, geld: Z.geld, zeit: Math.round(Z.zeit), erstellt: Z.erstellt }, sofort); sTakt = 0; }
  function starte() {
    if (spielt) return; let e = null; const z = Speicher.lade();
    try { if (z) { S.lade(z); e = S.offline((Date.now() - z.zuletzt) / 1000); } else S.neu(); } catch (f) { console.error(f); UI.toast(_('Dieser Spielstand lässt sich nicht öffnen.', 'This save cannot be opened.'), 'schlecht'); hintergrund(); frisch(); return; }
    spielt = true; const neu = !z; UI.st.titel = null; UI.layout(); frisch(); Welt.zeigHof(true); if (!S.Z.zaehler.zerlegt) Welt.fokus('b0', 27); UI.layout(); UI.zeichne(); if (e) { UI.willkommen(e); UI.zeichne(); } sichere(); Treff.tick(); if (neu) { Tour.auf(); UI.zeichne(); }
  }
  function titel() { sichere(true); spielt = false; kulisse(); UI.zeichne(); }
  function kulisse() { hintergrund(); UI.st.titel = UI.st.titel || 'menue'; UI.layout(); const f = UI.st.fenster; frisch(); UI.st.fenster = f; Welt.zeigHof(true); totale(); kreis = Welt.ziel.azi; }
  function vergiss() { Speicher.loesche(); kulisse(); UI.zeichne(); }

  /* Nach allem, was wehtäte, wenn es weg wäre, wird gleich gespeichert. */
  for (const e of ['gebaut', 'vertrag', 'stufe', 'karte', 'auktionEnde', 'trade', 'ausgebaut', 'zielFertig', 'restauriert', 'verkauf', 'abgebaut', 'versetzt']) S.auf(e, () => { if (spielt) sTakt = Math.max(sTakt, 12); });

  /* Zu Besuch läuft hier der fremde Hof. Der eigene Stand ist gesichert und wartet, die Zeit wird danach nachgeholt. */
  function besuchen(z) {
    if (!eigen) { sichere(true); eigen = { text: spielt ? S.speichern() : '', seit: Date.now() }; spielt = false; Welt.markiere(null); S.zuschauen(z); UI.st.titel = null; const b = UI.st.besuch; frisch(); UI.st.besuch = b; UI.layout(); Welt.zeigHof(true); } else { S.zuschauen(z); Welt.neuLaden(); }
    UI.zeichne();
  }
  function heim() {
    const e = eigen; eigen = null; Treff.ende(); if (!e || !e.text) { UI.st.titel = 'menue'; kulisse(); UI.zeichne(); return; }
    S.lade(JSON.parse(e.text)); spielt = true; const w = nachholen((Date.now() - e.seit) / 1000); frisch(); UI.layout(); Welt.zeigHof(true); if (w) UI.willkommen(w); sichere(); UI.zeichne();
  }
  function nachholen(s) { if (s > 1800) return S.offline(s); const t = s > 240 ? .25 : .1; for (let r = s; r > 0; r -= t) S.schritt(Math.min(t, r)); return null; }

  /* Kurz weg: die Zeit wird nachgespielt. Länger weg: wie eine Rückkehr nach der Pause. */
  function weg() { if (wegSeit) return; wegSeit = Date.now(); sichere(true); Klang.pause(true); }
  function wieder() { if (!wegSeit) return; const s = (Date.now() - wegSeit) / 1000; wegSeit = 0; Klang.pause(false); if (!spielt) return; if (s >= 60) { const e = S.offline(s); Welt.neuLaden(); if (e) UI.willkommen(e); } else nachholen(s); UI.zeichne(); }

  /* Das 3D-Bild ist weg und kommt nicht von allein wieder: dann hilft nur neu laden. Der Hof ist gesichert. */
  UI.A.neuLaden = () => { sichere(true); location.reload(); };
  function bildWache(dt) {
    ohneBild = Welt.verloren ? ohneBild + dt : 0; const f = UI.st.fenster, i = f.findIndex(x => x.id === 'bildweg');
    if (ohneBild > 4 && i < 0) UI.fenster({ id: 'bildweg', weg: false, html: () => `<h2>${_('Das Bild ist weg', 'The picture is gone')}</h2><p>${_('Dein Gerät hat das 3D-Bild verworfen, meist weil der Speicher knapp ist. Dein Hof ist gesichert.', 'Your device dropped the 3D picture, usually because memory is low. Your yard is saved.')}</p>${UI.kn('neuLaden', _('Neu laden', 'Reload'), 'haupt voll')}` }); else if (!ohneBild && i >= 0) { f.splice(i, 1); UI.zeichne(); }
  }

  function rahmen(t) {
    requestAnimationFrame(rahmen); const roh = Math.max(0, (t - letzte) / 1000); letzte = t; if (document.hidden) return; const dt = Math.min(.1, roh), still = !UI.st.titel && UI.st.fenster.some(f => PAUSE[f.id]);
    if (!still) for (let r = Math.min(1.5, roh); r > 1e-4; r -= .05) S.schritt(Math.min(.05, r));
    if (UI.st.titel) { kreis += dt * (ruhe.matches ? 0 : .055); Welt.ziel.azi = kreis; } else UI.hofTick(dt);
    Welt.bild(still ? 0 : dt); bildWache(dt); UI.tick(dt, t / 1000); Klang.tick({ turbo: S.Z.turboAn, nacht: S.nacht(), titel: !!UI.st.titel, handy: !!UI.st.handy });
    if (spielt && (sTakt += dt) > 15) sichere(); if ((lTakt += roh) > 1) { lTakt = 0; Leute.tick(); Treff.tick(); }
    if (!gebremst && spielt && roh < .5) { mess.push(roh); if (mess.length > 240) { const m = mess.slice().sort((a, b) => a - b)[120]; mess = []; if (m > .042 && Speicher.einst.grafik > 0) { gebremst = true; Speicher.setze('grafik', Speicher.einst.grafik - 1); UI.toast(_('Grafik etwas sparsamer gestellt, damit es flüssig läuft.', 'Graphics turned down a bit to keep it smooth.')); } } }
  }

  /* Drehen und Fenstergröße. iOS meldet beim Drehen oft noch die alte Größe, deshalb zählt die Spielfläche selbst, und es wird ein paar Mal nachgesehen. */
  let mass = '', quer = null;
  function passe() { const m = UI.mass(); if (m === mass) return; mass = m; UI.layout(); Welt.groesse(); const q = liegt(); if (UI.st.titel && quer !== null && q !== quer) totale(); quer = q; UI.zeichne(); }
  function nachsehen() { passe(); for (const t of [60, 250, 600, 1200]) setTimeout(passe, t); }

  function los() {
    if (laeuft) return; laeuft = true; setzeSprache(Speicher.einst.sprache); hintergrund(); Welt.init($('bild')); UI.st.titel = 'start'; Speicher.anwenden(); UI.verdrahte(); UI.leeren(); Welt.bild(0); Welt.zeigHof(true); totale(); kreis = Welt.ziel.azi; UI.zeichne();
    for (const e of ['resize', 'orientationchange']) addEventListener(e, nachsehen); if (window.ResizeObserver) new ResizeObserver(passe).observe($('welt')); nachsehen(); document.addEventListener('visibilitychange', () => { if (document.hidden) weg(); else { wieder(); nachsehen(); } });
    addEventListener('focusout', () => setTimeout(() => { if (!/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) { scrollTo(0, 0); nachsehen(); } }, 80));     // nach der Tastatur bleibt die Seite auf dem iPhone sonst verschoben
    addEventListener('pagehide', weg); addEventListener('pageshow', () => { if (!document.hidden) wieder(); });
    letzte = performance.now(); requestAnimationFrame(rahmen); document.body.classList.remove('laedt'); const l = $('lader'); l.classList.add('weg'); setTimeout(() => l.remove(), 400);
    const heiss = window.claude && window.claude.hot, weiter = d => { if (d && (d.spielt || +d.slot) && !spielt && Speicher.info()) starte(); };     // neue Version der Seite: gleich im laufenden Spiel weitermachen
    if (heiss) try { if (heiss.snapshot) heiss.snapshot(() => { sichere(true); return { spielt: spielt || !!(eigen && eigen.text) }; }); if (heiss.ready) heiss.ready(weiter); else weiter(heiss.data); } catch (e) { /* dann eben über den Titel */ }
    Speicher.start(vergleich, () => { if (eigen) heim(); if (spielt) titel(); }).then(neu => { if (neu && UI.st.titel && !spielt) { kulisse(); UI.zeichne(); } }); Leute.start();
  }
  /* Im Konto liegt eine Sicherung, die weiter ist als das Gerät. Fragen, wenn hier schon etwas anderes läuft. */
  async function vergleich(k, l) {
    if (!l || !spielt && !eigen && k.info.erstellt === l.erstellt) return true; if (eigen) heim();
    return new Promise(ok => {
      const zeile = i => `<small>${_('Stufe', 'Level')} ${+i.stufe || 0} · ${Zahl.zeit(+i.zeit || 0)} ${_('gespielt', 'played')}</small>`, x = 'style="flex-direction:column;gap:.1rem;min-height:3.6rem"';
      UI.A.standKonto = () => { const lief = spielt; spielt = false; UI.fensterZu(); ok(true); setTimeout(() => { if (lief) starte(); UI.zeichne(); }, 60); }; UI.A.standHier = () => { UI.fensterZu(); ok(false); };
      UI.fenster({ id: 'konflikt', weg: false, html: () => `<h2>${_('Welcher Spielstand?', 'Which save?')}</h2><p>${_('In deinem Konto liegt noch eine Sicherung von diesem Gerät. Behalten kannst du nur einen Spielstand.', 'Your account still holds a backup from this device. You can only keep one save.')}</p>${UI.kn('standKonto', `<span>${_('Die Sicherung', 'The backup')}</span>${zeile(k.info)}`, 'haupt voll', false, x)}${UI.kn('standHier', `<span>${_('Den von jetzt', 'The current one')}</span>${zeile(Speicher.info() || l)}`, 'hell voll', false, x)}` });
    });
  }
  return { los, starte, titel, sichere, vergiss, besuchen, heim, get spielt() { return spielt; } };
})();
try { Main.los(); } catch (e) { console.error(e); const t = document.getElementById('laderText'); if (t) t.textContent = 'Das Spiel konnte nicht starten: ' + (e && e.message || e) + '. Lade die Seite neu.'; }
