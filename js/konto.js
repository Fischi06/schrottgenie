/* Schrottgenie im Web: Anmeldung mit Google und die Datenbank bei Firebase.
   Nach außen sieht Konto aus wie die Datenbank, die js/netz.js erwartet. Die Anmeldung läuft als normale Weiterleitung zu Google und zurück,
   ohne Pop-up, weil das auch in der App auf dem Home-Bildschirm zuverlässig geht. */
const Konto = window.Konto = (() => {
  'use strict';
  if (window.top !== window.self) document.documentElement.style.display = 'none';     // keine fremde Seite soll das Spiel einbetten und Spieler damit täuschen
  const E = window.EINRICHTUNG || {}, moeglich = !!(E.apiKey && E.projectId && E.googleClientId), K = 'schrottgenie.login';
  const hol = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, leg = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const zufall = () => [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join(''), hier = () => new URL('./', location.href).href;
  let wer = null, db = null, auth = null, F = null, fehler = '', zweck = '', fertig = false;

  /* Antwort von Google: steht hinter dem # und verschwindet sofort aus der Adresszeile */
  const antwort = (() => {
    if (!/[#&](id_token|error)=/.test(location.hash)) return null; const p = new URLSearchParams(location.hash.slice(1)); history.replaceState(null, '', location.pathname); let m = null; try { m = JSON.parse(hol(K)); } catch (e) { /* nichts da */ } leg(K, null);
    if (!m || m.state !== p.get('state') || Date.now() - m.t > 9e5) return { fehler: 'alt' }; if (p.get('error')) return { fehler: p.get('error') === 'access_denied' ? 'ab' : 'google' };
    try { const t = p.get('id_token'), d = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); if (d.nonce !== m.nonce) return { fehler: 'alt' }; return { t, zweck: m.zweck || '' }; } catch (e) { return { fehler: 'google' }; }
  })();
  function anmelden(z = '') {
    if (!moeglich) return false; const m = { state: zufall(), nonce: zufall(), t: Date.now(), zweck: z }; if (!leg(K, JSON.stringify(m))) { fehler = 'speicher'; return false; }
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: E.googleClientId, redirect_uri: hier(), response_type: 'id_token', scope: 'openid email', state: m.state, nonce: m.nonce, prompt: 'select_account' })); return true;
  }

  const laden = () => new Promise((ok, nein) => { if (window.FB) return ok(window.FB); const s = document.createElement('script'); s.src = 'lib/firebase.js'; s.onload = () => ok(window.FB); s.onerror = nein; document.head.appendChild(s); });
  const warEin = () => hol('schrottgenie.angemeldet') === '1';
  const bereit = (async () => {
    if (antwort && antwort.fehler) fehler = antwort.fehler; if (!moeglich || !(antwort && antwort.t) && !warEin()) return null;
    try {
      F = await laden(); const app = F.initializeApp({ apiKey: E.apiKey, projectId: E.projectId, appId: E.appId, authDomain: E.projectId + '.firebaseapp.com' });
      auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] }); db = F.initializeFirestore(app, { ignoreUndefinedProperties: true });
      if (E.probe) { F.connectAuthEmulator(auth, E.probe.auth, { disableWarnings: true }); F.connectFirestoreEmulator(db, ...E.probe.db); }
      if (antwort && antwort.t) { try { await F.signInWithCredential(auth, F.GoogleAuthProvider.credential(antwort.t)); zweck = antwort.zweck; } catch (e) { console.warn('Anmeldung', e.code); fehler = /network/.test(e.code) ? 'netz' : 'google'; } }
      await auth.authStateReady(); wer = auth.currentUser; leg('schrottgenie.angemeldet', wer ? '1' : null); return wer;
    } catch (e) { console.warn('Anmeldung', e && e.code || e); fehler = fehler || 'netz'; return null; }
  })().finally(() => { fertig = true; });

  /* ---------- Datenbank in der Form, die netz.js kennt ---------- */
  const CODE = { 'permission-denied': 'denied', unauthenticated: 'revoked', 'not-found': 'removed', 'invalid-argument': 'invalid_argument', 'resource-exhausted': 'exhausted' }, um = e => { throw { code: CODE[e && e.code] || 'unavailable', message: e && e.message }; };
  const bild = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: { fromCache: s.metadata.fromCache } }), liste = q => ({ docs: q.docs.map(bild), metadata: { fromCache: q.metadata.fromCache } });
  const GENAU = { includeMetadataChanges: true };     // sonst fehlt die Meldung, wenn der Server nur bestätigt
  /* Wurde das Konto auf einem anderen Gerät gelöscht, darf dieses hier nichts neu anlegen */
  let geprueft = 0; async function nochDa() { if (Date.now() - geprueft < 20000) return; try { await auth.currentUser.reload(); geprueft = Date.now(); } catch (e) { if (!auth.currentUser || /user-not-found|user-token-expired|user-disabled|invalid-user-token/.test(e.code)) { vergessen(); raus(); throw { code: 'revoked' }; } } }
  const doc = p => { const r = F.doc(db, p); return {
    get: () => F.getDoc(r).then(bild, um), set: v => nochDa().then(() => F.setDoc(r, v).catch(um)), update: v => F.updateDoc(r, v).catch(um), delete: () => F.deleteDoc(r).catch(um), onSnapshot: (f, e) => F.onSnapshot(r, GENAU, s => { if (!s.metadata.hasPendingWrites) f(bild(s)); }, e),
    acquire: async o => { try { await F.setDoc(r, { t: F.serverTimestamp() }); const s = await F.getDocFromServer(r); return { acquired: true, version: 1, expiresAt: new Date(s.data().t.toMillis() + o.ttlMs).toISOString() }; } catch (e) { return um(e); } } }; };
  const frage = (c, t) => { const q = () => F.query(F.collection(db, c), ...t); return { where: (f, o, v) => frage(c, t.concat(F.where(f, o, v))), limit: n => frage(c, t.concat(F.limit(n))), get: () => F.getDocs(q()).then(liste, um), onSnapshot: (f, e) => F.onSnapshot(q(), GENAU, s => { if (!s.metadata.hasPendingWrites) f(liste(s)); }, e) }; };
  async function use(n) { const w = await bereit; if (!w) return null; return n === 'db' ? { doc, collection: c => frage(c, []) } : n === 'user' ? { id: async () => w.uid, can: async () => true } : null; }

  /* ---------- Abmelden und Konto löschen ---------- */
  function vergessen() { const u = wer && wer.uid; for (const k of ['stand.' + u, 'stand.' + u + '.info', 'ich.' + u, 'ok.' + u, 'tot.' + u]) leg('schrottgenie.' + k, null); }
  const raus = () => { leg('schrottgenie.angemeldet', null); leg('schrottgenie.konto', 'gast'); leg('schrottgenie.gastOk', null); location.reload(); };
  async function abmelden() { try { await F.signOut(auth); } catch (e) { /* lokal reicht */ } raus(); }
  const frisch = () => !!wer && Date.now() - Date.parse(wer.metadata.lastSignInTime) < 240000;     // löschen darf nur, wer sich gerade angemeldet hat
  async function loeschen() {
    const u = wer.uid; try { await F.setDoc(F.doc(db, 'geloescht', u), { t: F.serverTimestamp() }); for (const s of ['clan', 'gebot', 'schau']) await F.deleteDoc(F.doc(db, s, u)); const q = await F.getDocs(F.collection(db, 'data', 'users', u)); for (const d of q.docs) await F.deleteDoc(d.ref); await F.deleteDoc(F.doc(db, 'spieler', u)); await F.deleteUser(auth.currentUser); } catch (e) { console.warn('Löschen', e.code); return false; }
    vergessen(); raus(); return true;
  }
  return { use, anmelden, abmelden, loeschen, frisch, moeglich, bereit, hier, get wer() { return wer; }, get mail() { return wer ? wer.email || '' : ''; }, get fertig() { return fertig; }, get fehler() { return fehler; }, set fehler(v) { fehler = v; }, get zweck() { return zweck; }, set zweck(v) { zweck = v; }, get gast() { return hol('schrottgenie.gastOk') === '1'; }, alsGast() { leg('schrottgenie.gastOk', '1'); }, hol, leg };
})();
