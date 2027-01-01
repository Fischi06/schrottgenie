/* Schrottgenie: wer du bist, deine Freunde, dein Clan und die Clan-Auktionen. Kennt keine Oberfläche und redet nur über Netz mit anderen.
   Im Netz steht je Spieler ein Eintrag in spieler, schau, gebot und, wer einen Clan gegründet hat, in clan. Jeder schreibt nur seine eigenen. */
const Leute = window.Leute = (() => {
  'use strict';
  const S = Spiel, D = S.D, MINUTE = 60000, STUNDE = 36e5, TAG = 864e5, MAX = 30;
  const horcher = {}, auf = (n, f) => { (horcher[n] = horcher[n] || []).push(f); }, melde = (n, d) => (horcher[n] || []).forEach(f => f(d));

  /* ---------- Name und Kennung ---------- */
  const ZEICHEN = 'BCDFGHJKLMNPQRSTVWXZ23456789', CODE = new RegExp('^[' + ZEICHEN + ']{5}$'), HEIKEL = /HJ|KZ|NS|SS|SD|KKK|88|28/, PFUI = /nazi|hitler|neger|nigg|fick|fotze|hure|nutte|wichs|schlampe|arschl|fuck|cunt|bitch|rape|porn/i;
  const putzName = t => String(t === undefined || t === null ? '' : t).normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
  const nameOk = n => [...putzName(n)].length >= 3 && !PFUI.test(putzName(n).replace(/[ _.-]/g, ''));
  function neuerCode() { for (;;) { const b = crypto.getRandomValues(new Uint32Array(5)); let c = ''; for (const x of b) c += ZEICHEN[x % ZEICHEN.length]; if (/[A-Z]/.test(c) && /[2-9]/.test(c) && !HEIKEL.test(c)) return c; } }
  const codeAus = t => { const m = String(t).toUpperCase().replace(/\s+/g, '').match(/#?([0-9A-Z]{5})$/); return m && CODE.test(m[1]) ? m[1] : ''; };

  let ich = null, bereit = false, da = false, gesperrt = false, vorschlag = ''; const t0 = Date.now();
  const leer = () => ({ name: '', code: '', freunde: [], clan: '', nein: [], namen: {}, z: { stufe: 0, ort: 0, hoefe: 1, proMin: 0, t: 0 } });
  const aus = k => { const x = Speicher.js(Speicher.lies('ich.' + k)); return x && nameOk(x.name) && CODE.test(x.code) ? Object.assign(leer(), x) : null; };
  const merk = () => { if (ich) Speicher.schreib('ich.' + (Netz.id || Speicher.konto), JSON.stringify(ich)); };
  const online = () => !!Netz.id, darf = () => online() && Netz.darf !== false && !gesperrt;
  const eintrag = () => Object.assign({ name: ich.name, code: ich.code, freunde: ich.freunde.slice(0, 200), clan: ich.clan || '' }, ich.z);

  /* Schreibt den eigenen Eintrag, ganz oder nur ein paar Felder. Ohne Netz wird es später nachgeholt. */
  let nochmal = null, eigenT = 0;
  async function sende(nur) {
    if (!darf() || !ich) return false; if (!nur || nur.freunde || nur.clan !== undefined || nur.name) eigenT = Date.now() + 15000;
    try { if (da && nur) try { await Netz.aendere('spieler', nur); } catch (e) { if (Netz.art(e) !== 'recht') throw e; da = false; } if (!da || !nur) { await Netz.setze('spieler', eintrag()); da = true; } eigenT = Math.min(eigenT, Date.now() + 4000); if (ich.offen) { delete ich.offen; merk(); } return true; } catch (e) {
      if (Netz.art(e) === 'recht') { gesperrt = true; return false; } ich.offen = 1; merk(); clearTimeout(nochmal); nochmal = setTimeout(() => sende(), 20000); return false;
    }
  }
  /* Kennungen sind einmalig: Ist eine schon vergeben, wird neu gewürfelt. */
  const frei = async (s, c, selbst) => { const l = await Netz.suche(s, 'code', '==', c, 5); return !l.some(x => x.id !== selbst); };
  async function pruefeCode() { if (!darf()) return; try { const l = (await Netz.suche('spieler', 'code', '==', ich.code, 5)).filter(x => x.id !== Netz.id); if (l.some(x => x.id < Netz.id)) { do ich.code = neuerCode(); while (!await frei('spieler', ich.code, Netz.id)); merk(); await sende({ code: ich.code }); melde('kennung', ich); } } catch (e) { /* beim nächsten Start */ } }
  const neueKennung = () => vorschlag || (vorschlag = neuerCode());
  async function benenne(n) {
    n = putzName(n); if (!nameOk(n)) return false; if (ich) { ich.name = n; merk(); sende({ name: n }); return true; }
    const c = neueKennung(); if (online()) try { if (!await frei('spieler', c, Netz.id)) vorschlag = neuerCode(); } catch (e) { /* ohne Netz zählt der Würfel */ }
    if (ich) return true; ich = leer(); ich.name = n; ich.code = vorschlag; merk(); sende().then(ok => { if (ok) pruefeCode(); }); return true;
  }

  async function start() {
    ich = aus(Speicher.konto); const id = await Netz.start(); if (!id) { bereit = true; return; }
    ich = aus(id) || aus('gast') || ich;
    for (let n = 0; n < 20; n++) {
      try {
        const r = await Netz.lies('spieler'); if (!r.da && !r.frisch) throw { code: 'zeit' };
        if (r.da && nameOk(r.d.name) && CODE.test(r.d.code)) { uebernimm(r.d); if (ich.offen) sende(); } else if (ich) { if (!await frei('spieler', ich.code, id)) ich.code = neuerCode(); await sende(); }
        break;
      } catch (e) { bereit = true; await new Promise(z => setTimeout(z, 15000)); }
    }
    merk(); bereit = true; Speicher.weg('ich.gast'); Netz.horcheEins('spieler', id, r => { if (r.da && r.frisch && nameOk(r.d.name) && CODE.test(r.d.code)) uebernimm(r.d); }); Netz.horche('spieler', 'freunde', 'array-contains', id, michDa, 200);
  }
  /* Derselbe Spieler auf einem zweiten Gerät: Name, Freunde und Clan kommen aus dem Konto, der Spielstand nicht. */
  function uebernimm(d) {
    if (ich && Date.now() < eigenT) { da = true; return; }     // gerade selbst geschrieben, das hier ist noch der alte Stand
    const o = ich, alt = o ? o.clan : ''; ich = Object.assign(o || leer(), { name: putzName(d.name), code: d.code }); const l = Array.isArray(d.freunde) ? d.freunde.filter(x => typeof x === 'string' && ID.test(x)) : []; da = true;
    if (!ich.offen) { ich.freunde = l; ich.clan = typeof d.clan === 'string' && ID.test(d.clan) ? d.clan : ''; } else ich.freunde = [...new Set(l.concat(ich.freunde))]; merk(); if (ich.clan !== (stopp.fuer || '') || ich.clan !== alt) clanHorchen();
  }

  /* ---------- Andere Spieler ---------- */
  const ID = /^[\w.~:@+-]{1,120}$/, leute = new Map(), mich = new Set(); let erst = true;
  const plus = x => typeof x === 'number' && isFinite(x) && x > 0 ? x : 0;
  function putz(d) { const n = putzName(d.name); if (!ID.test(d.id) || !nameOk(n) || !CODE.test(d.code)) return null; return { id: d.id, name: n, code: d.code, freunde: Array.isArray(d.freunde) ? d.freunde : [], clan: typeof d.clan === 'string' && ID.test(d.clan) ? d.clan : '', stufe: Math.floor(plus(d.stufe)), ort: Math.min(5000, Math.floor(plus(d.ort))), hoefe: Math.max(1, Math.floor(plus(d.hoefe))), proMin: plus(d.proMin), t: plus(d.t) }; }
  const merke = p => { leute.set(p.id, p); if (ich && (ich.freunde.includes(p.id) || ich.namen[p.id])) ich.namen[p.id] = [p.name, p.code]; return p; };
  const person = id => leute.get(id) || { id, name: (ich.namen[id] || ['…'])[0], code: (ich.namen[id] || ['', ''])[1], freunde: [], clan: '', stufe: 0, ort: 0, hoefe: 1, proMin: 0, t: 0, blass: true };
  function michDa(l) {
    const vorher = new Set(mich); mich.clear(); for (const d of l) { const p = putz(d); if (!p || p.id === Netz.id) continue; merke(p); mich.add(p.id); }
    if (!erst && ich) for (const id of mich) if (!vorher.has(id)) { if (ich.freunde.includes(id)) { schauT = 0; melde('freund', person(id)); } else if (!ich.nein.includes(id)) melde('anfrage', person(id)); } erst = false; if (ich) merk();
  }
  /* anfragen: wollen dein Freund sein, freunde: beide wollen, gesendet: du wartest noch auf die Antwort */
  function freunde() {
    const r = { anfragen: [], freunde: [], gesendet: [] }; if (!ich) return r; for (const id of mich) if (ich.freunde.includes(id)) r.freunde.push(person(id)); else if (!ich.nein.includes(id)) r.anfragen.push(person(id));
    for (const id of ich.freunde) if (!mich.has(id)) (darf() ? r.gesendet : r.freunde).push(person(id)); r.freunde.sort((a, b) => b.t - a.t); return r;
  }
  const spielt = p => p.t > 0 && Netz.jetzt() - p.t < 5.5 * MINUTE;
  async function hinzu(text) {
    const c = codeAus(text); if (!c) return 'form'; if (!online()) return 'aus'; if (c === ich.code) return 'selbst'; let p = null;
    try { p = (await Netz.suche('spieler', 'code', '==', c, 3)).map(putz).filter(Boolean)[0]; } catch (e) { return 'netz'; } if (!p) return 'keiner'; if (p.id === Netz.id) return 'selbst'; if (ich.freunde.includes(p.id)) return 'schon'; if (ich.freunde.length >= 150) return 'voll'; merke(p); nimmAuf(p.id); return p;
  }
  function nimmAuf(id) { if (!ich.freunde.includes(id)) ich.freunde.push(id); ich.nein = ich.nein.filter(x => x !== id); const p = person(id); ich.namen[id] = [p.name, p.code]; merk(); sende({ freunde: ich.freunde }); schauT = 0; if (!Main.spielt) setTimeout(() => zeigeStand(Speicher.lade()), 400); }
  function weg(id) { ich.freunde = ich.freunde.filter(x => x !== id); if (!ich.nein.includes(id)) ich.nein.push(id); delete ich.namen[id]; merk(); sende({ freunde: ich.freunde }); }
  const ablehnen = id => { ich.nein.push(id); merk(); };
  async function nachsehen() { if (online() && ich) for (const id of ich.freunde.concat(ich.clan && ich.clan !== Netz.id ? [ich.clan] : [])) if (!mich.has(id) && !clanLeute.has(id)) try { const r = await Netz.lies('spieler', id), p = r.da && putz(Object.assign(r.d, { id })); if (p) merke(p); } catch (e) { /* dann bleibt der alte Name stehen */ } }

  /* ---------- Den eigenen Hof zeigen, fremde ansehen ---------- */
  let schauT = 0, pulsT = 0, letzte = '';
  const publikum = () => mich.size > 0 && [...mich].some(x => ich.freunde.includes(x)) || clanLeute.size > 1;
  async function zeigeStand(z) { if (!darf() || !z || !publikum()) return; schauT = Date.now(); try { await Netz.setze('schau', { t: Date.now(), z: await Netz.packe(S.schau(z)) }); } catch (e) { /* beim nächsten Mal */ } }
  /* Ein fremder Hof kann manipuliert sein: keine Zeichen, aus denen Seitencode werden könnte, keine eingeschmuggelten Felder, keine Unmengen */
  function harmlos(x, tief = 0) {
    if (typeof x === 'string') return x.slice(0, 200).replace(/[<>&"'`]/g, ''); if (!x || typeof x !== 'object') return x; if (tief > 12) throw 0; if (Array.isArray(x)) { if (x.length > 3000) throw 0; return x.map(y => harmlos(y, tief + 1)); }
    const r = {}; for (const k of Object.keys(x)) if (!/[<>&"'`]|^(__proto__|constructor|prototype)$/.test(k)) r[k] = harmlos(x[k], tief + 1); return r;
  }
  const hat = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  async function auspacken(d) { if (!d || typeof d.z !== 'string') return null; try { const z = harmlos(JSON.parse(await Netz.entpacke(d.z, 4e6))), h = z && z.hoefe && z.hoefe[0]; return h && Array.isArray(h.geraete) && Array.isArray(h.buchten) && h.buchten.length && h.geraete.length < 600 && h.geraete.every(g => g && hat(D.BAU, g.a) && Array.isArray(g.teile) && g.teile.every(t => t && hat(D.TEILE, t.t))) ? { t: plus(d.t), z } : null; } catch (e) { return null; } }
  /* gib(hof) kommt bei jeder Änderung, gib(null), wenn es noch nichts zu sehen gibt */
  const zuschauen = (id, gib) => Netz.horcheEins('schau', id, async r => { if (r.da) gib(await auspacken(r.d)); else if (r.frisch) gib(null); });
  /* Läuft jede Sekunde mit */
  function tick() {
    if (!ich || !online()) return; const t = Date.now(); if (!Main.spielt) return; const Z = S.Z, z = { stufe: Z.stufe, ort: S.H.w, hoefe: Z.hoefe.length, proMin: Math.min(1e300, Math.round(S.proMinute())), t: Math.round(Netz.jetzt()) }, n = z.stufe + '|' + z.ort;
    if (t - pulsT > 4 * MINUTE || n !== letzte && t - pulsT > 15000) { pulsT = t; letzte = n; ich.z = z; merk(); sende(z); } if (t - schauT > MINUTE && publikum()) zeigeStand(Z); abgleich();
  }

  /* ---------- Clan ---------- */
  let clan = null, gebote = new Map(), geboteDa = false; const clanLeute = new Map(), stopp = {};
  const putzClan = (id, d) => { const n = putzName(d && d.name); return d && nameOk(n) && CODE.test(d.code) ? { id, name: n, code: d.code, seit: plus(d.seit), raus: Array.isArray(d.raus) ? d.raus.filter(x => typeof x === 'string' && ID.test(x)) : [] } : null; };
  function clanHorchen() {
    for (const k of ['clan', 'mit', 'gebot']) { if (stopp[k]) stopp[k](); stopp[k] = null; } clan = null; clanLeute.clear(); gebote = new Map(); geboteDa = false; stopp.fuer = ich ? ich.clan : ''; const c = stopp.fuer; if (!c || !online()) return; let erstes = true;
    stopp.clan = Netz.horcheEins('clan', c, async r => {
      if (stopp.fuer !== c) return; if (r.da) { clan = putzClan(c, r.d); if (clan && clan.raus.includes(Netz.id)) austritt('raus'); return; } if (!r.frisch) return;
      await new Promise(z => setTimeout(z, 2500)); try { const n = await Netz.lies('clan', c); if (stopp.fuer === c && !n.da && n.frisch) austritt('weg'); } catch (e) { /* nächstes Mal */ }
    });
    stopp.mit = Netz.horche('spieler', 'clan', '==', c, l => { const v = new Set(clanLeute.keys()); clanLeute.clear(); for (const d of l) { const p = putz(d); if (p) { merke(p); clanLeute.set(p.id, p); if (!erstes && !v.has(p.id) && p.id !== Netz.id) { schauT = 0; melde('mitglied', p); } } } erstes = false; }, MAX + 20);
    stopp.gebot = Netz.horche('gebot', 'clan', '==', c, (l, frisch) => { gebote = new Map(); for (const d of l) if (ID.test(d.id) && d.g && typeof d.g === 'object') gebote.set(d.id, d.g); if (frisch) geboteDa = true; abgleich(); }, MAX + 20); if (darf()) Netz.uhr();
  }
  const mitglieder = () => { const l = [...clanLeute.values()].filter(p => !clan || !clan.raus.includes(p.id)); if (ich && online() && !clanLeute.has(Netz.id)) l.push(Object.assign({ id: Netz.id, name: ich.name, code: ich.code }, ich.z)); return l.sort((a, b) => b.proMin - a.proMin); };
  function austritt(grund) { const c = clan; einsaetzeZurueck(); ich.clan = ''; merk(); sende({ clan: '' }); clanHorchen(); if (darf()) Netz.loesche('gebot').catch(() => {}); if (grund) melde('clanEnde', { grund, name: c ? c.name : '' }); }
  async function gruende(n) {
    n = putzName(n); if (!nameOk(n)) return 'form'; if (!darf()) return 'aus';
    try { let c; do c = neuerCode(); while (!await frei('clan', c)); await Netz.setze('clan', { name: n, code: c, seit: Date.now(), raus: [] }); } catch (e) { return Netz.art(e) === 'recht' ? 'aus' : 'netz'; } ich.clan = Netz.id; merk(); sende({ clan: ich.clan }); clanHorchen(); return true;
  }
  async function sucheClan(text) { const c = codeAus(text); if (!c) return 'form'; if (!online()) return 'aus'; try { const d = (await Netz.suche('clan', 'code', '==', c, 2))[0]; return d && putzClan(d.id, d) || 'keiner'; } catch (e) { return 'netz'; } }
  async function beitreten(text) {
    const c = typeof text === 'string' ? await sucheClan(text) : text; if (typeof c === 'string') return c; if (!darf()) return 'aus'; if (c.raus.includes(Netz.id)) return 'raus';
    try { if ((await Netz.suche('spieler', 'clan', '==', c.id, MAX + 5)).filter(x => !c.raus.includes(x.id)).length >= MAX) return 'voll'; } catch (e) { return 'netz'; } ich.clan = c.id; merk(); sende({ clan: c.id }); clanHorchen(); return true;
  }
  async function verlassen() { const chef = ich.clan === Netz.id; if (chef) try { await Netz.loesche('clan'); } catch (e) { return false; } austritt(); return true; }
  async function entfernen(id, zurueck) { if (!clan || clan.id !== Netz.id) return false; const r = clan.raus.filter(x => x !== id); if (!zurueck) r.push(id); try { await Netz.setze('clan', { name: clan.name, code: clan.code, seit: clan.seit, raus: r.slice(-200) }); clan.raus = r; return true; } catch (e) { return false; } }
  /* Clans, in denen deine Freunde sind */
  let freundesClans = []; async function clansDerFreunde() { const ids = [...new Set(freunde().freunde.map(p => p.clan).filter(Boolean))].slice(0, 6), l = []; for (const id of ids) try { const r = await Netz.lies('clan', id), c = r.da && putzClan(id, r.d); if (c && !c.raus.includes(Netz.id)) l.push(c); } catch (e) { /* weiter */ } freundesClans = l; }

  /* ---------- Clan-Auktionen ---------- */
  /* Alle im Clan sehen dieselben Posten, ohne dass sie jemand verteilt: Sie ergeben sich aus Clan, Art und Uhrzeit. */
  const ART = {
    a: { n: ['Kurzer Posten', 'Short lot'], h: 3, ab: 1, wert: 12, typ: ['rennwagen', 'supercomputer', 'dampflok'], teile: 2, stern: 1 },
    b: { n: ['Großer Posten', 'Big lot'], h: 8, ab: 3, wert: 25, typ: ['geldtransporter', 'dampflok', 'supercomputer'], teile: 4, stern: 2 },
    c: { n: ['Tagesposten', 'Daily lot'], h: 24, ab: 19, wert: 60, typ: ['goldwagen', 'riesenroboter', 'geldtransporter'], teile: 6, stern: 3, fund: true },
  };
  const NACH = 3 * MINUTE, RUHE = 45000;     // ein Gebot kurz vor Schluss verlängert, danach wird kurz gewartet, bis alle Gebote da sind
  const streu = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h = h + 0x6d2b79f5 | 0; let x = Math.imul(h ^ h >>> 15, 1 | h); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
  const nummer = (a, t) => Math.floor((t / STUNDE - ART[a].ab) / ART[a].h), beginn = (a, n) => (n * ART[a].h + ART[a].ab) * STUNDE;
  function typ(c, a, n) { const T = ART[a].typ; let i = (n + Math.floor(streu(c + a)() * T.length)) % T.length; const m = { a: 'b', b: 'c' }[a]; if (m && T[i] === typ(c, m, nummer(m, beginn(a, n)))) i = (i + 1) % T.length; return T[i]; }
  const alle = {};
  function los(id) {
    const c = ich ? ich.clan : '', k = c + '|' + id; if (alle[k]) return alle[k]; const a = id[0], n = +id.slice(1), A = ART[a]; if (!A || !c || !Number.isInteger(n)) return null;
    const r = streu(k), w = typ(c, a, n), l = D.WRACK[w].l.map(x => x[0]), wert = Math.round(A.wert * (.85 + r() * .3)); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return alle[k] = { id, a, n: A.n, w, wert, start: Math.max(1, Math.round(wert * .35)), teile: l.slice(0, A.teile).map(t => [t, A.stern + (r() < .35 ? 1 : 0), 1]), fund: !!A.fund, von: beginn(a, n), bis: beginn(a, n + 1) };
  }
  const naechstes = m => m + Math.max(1, Math.round(m * .05));
  /* Geht alle Gebote der Reihe nach durch. Jedes Gerät kommt so auf dasselbe Ergebnis. */
  function auswerten(L) {
    const l = [], jetzt = Netz.jetzt(); for (const [wer, g] of gebote) { if (clan && clan.raus.includes(wer)) continue; const b = g[L.id]; if (Array.isArray(b)) for (let i = 0; i + 1 < b.length && i < 200; i += 2) if (plus(b[i]) && plus(b[i + 1]) && b[i] < jetzt + 20000) l.push({ wer, t: b[i], m: b[i + 1] }); }
    l.sort((x, y) => x.t - y.t || (x.wer < y.wer ? -1 : 1)); let ende = L.bis, top = null, zahl = 0; for (const b of l) { if (b.t < L.von - 20000 || b.t > ende || b.m > 1e6 || b.m < (top ? naechstes(top.m) : L.start)) continue; top = b; zahl++; if (ende - b.t < NACH) ende = b.t + NACH; }
    return { top, zahl, ende, mindest: top ? naechstes(top.m) : L.start, laeuft: jetzt < ende, vorbei: jetzt >= ende + RUHE };
  }
  const stand = id => { const L = los(id); return L ? Object.assign({}, L, auswerten(L)) : null; };
  function offene() { const t = Netz.jetzt(), l = []; if (!ich || !ich.clan) return l; for (const a of 'cba') { const n = nummer(a, t); for (const k of [n - 1, n]) { const s = stand(a + k); if (s && !s.vorbei) l.push(s); } } return l; }
  function ergebnisse() { const t = Netz.jetzt(), l = []; if (!ich || !ich.clan) return l; for (const [a, z] of [['a', 12], ['b', 5], ['c', 2]]) { const n = nummer(a, t); for (let k = 1; k <= z; k++) { const s = stand(a + (n - k)); if (s && s.vorbei && s.top) l.push(s); } } return l.sort((x, y) => y.ende - x.ende).slice(0, 5); }
  const bote = () => S.Z && S.Z.clan && S.Z.clan.bote || {};
  const gewonnen = () => Main.spielt ? Object.keys(bote()).filter(id => bote()[id].g) : [];
  const genug = () => mitglieder().length > 1;

  let bietet = false;
  async function biete(id, m) {
    const s = stand(id); if (bietet || !s || !Main.spielt || !darf()) return 'aus'; if (!genug()) return 'allein'; if (!s.laeuft) return 'zu'; m = Math.round(m); if (m < s.mindest) return 'wenig'; if (s.top && s.top.wer === Netz.id) return 'fuehrt'; const t = Math.round(Netz.jetzt()), r = S.clanBieten(id, m, t, ich.clan); if (!r) return 'geld';
    bietet = true; Main.sichere(true); const alt = gebote.get(Netz.id) || {}, g = {}; for (const k in alt) { const L = los(k); if (L && L.bis > t - 12 * TAG) g[k] = alt[k]; } g[id] = (g[id] || []).slice(-160).concat([t, m]); gebote.set(Netz.id, g);
    try { await Netz.setze('gebot', { clan: ich.clan, g }); bietet = false; return true; } catch (e) { bietet = false; gebote.set(Netz.id, alt); if (Main.spielt) { const b = bote()[id]; if (b && b.t === t) { S.clanZurueck(id, r.alt); Main.sichere(true); } } return Netz.art(e) === 'recht' ? 'aus' : 'netz'; }
  }
  /* Vergleicht die eigenen Einsätze mit den Geboten: überboten heißt Geld zurück, gewonnen heißt abholen. */
  function abgleich() {
    if (!Main.spielt || S.gast || !ich) return; const B = bote(), t = Netz.jetzt(); let neu = false;
    for (const id of Object.keys(B)) {
      const b = B[id], fremd = b.c !== ich.clan, s = fremd ? null : stand(id); if (!fremd && (!geboteDa || !s)) continue;
      if (fremd || t > s.ende + 7 * TAG) { S.clanZurueck(id); neu = true; continue; } if (s.top && s.top.wer === Netz.id && s.top.t === b.t) { if (s.vorbei && !b.g) { b.g = 1; neu = true; melde('gewonnen', s); } continue; }
      if (b.g || bietet || t - b.t < 60000 && !(s.top && s.top.t > b.t)) continue; const geld = S.clanZurueck(id); neu = true; melde('ueberboten', { s, geld });
    }
    if (neu) Main.sichere(true);
  }
  function einsaetzeZurueck() { if (Main.spielt) { for (const id of Object.keys(bote())) S.clanZurueck(id); Main.sichere(true); } }
  function abholen(id) { const L = los(id), b = bote()[id]; if (!L || !b || !b.g || !Main.spielt) return null; const x = S.clanAbholen(id, L); if (x) Main.sichere(true); return x; }

  const marke = () => ich ? freunde().anfragen.length + gewonnen().length : 0;
  return { auf, start, tick, putzName, nameOk, codeAus, neueKennung, benenne, freunde, person, spielt, hinzu, nimmAuf, weg, ablehnen, nachsehen, zuschauen, zeigeStand, gruende, beitreten, verlassen, entfernen, clansDerFreunde, mitglieder, los, stand, offene, ergebnisse, biete, abgleich, abholen, gewonnen, genug, naechstes, marke, online, darf, MAX,
    get ich() { return ich; }, get clan() { return clan; }, get freundesClans() { return freundesClans; }, get bietet() { return bietet; }, get brauchtName() { return !ich && (bereit || Date.now() - t0 > 7000); }, get sucht() { return !ich && !bereit && Date.now() - t0 < 7000; } };
})();
