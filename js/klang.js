/* Schrottgenie: alle Geräusche und die Werkstattmusik, live erzeugt. Keine Tondateien. */
const Klang = window.Klang = (() => {
  'use strict';
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- Klangmotor: läuft in jedem AudioContext, auch zum Prüfen ohne Lautsprecher ---------- */
  function Motor(c) {
    const aus = c.createDynamicsCompressor(); aus.threshold.value = -15; aus.ratio.value = 4; aus.attack.value = .004; aus.release.value = .18; aus.connect(c.destination);
    const fx = c.createGain(), mu = c.createGain(), tief = c.createBiquadFilter(); tief.type = 'lowpass'; tief.frequency.value = 9000; fx.connect(aus); mu.connect(tief); tief.connect(aus);
    const N = c.sampleRate * 2, ra = c.createBuffer(1, N, c.sampleRate), d = ra.getChannelData(0); let s = 7; for (let i = 0; i < N; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823.5 - 1; }
    /* kurzer Hallraum für Glocken und Musik */
    const L = Math.round(c.sampleRate * 1.1), ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); for (let i = 0; i < L; i++) { s = s * 16807 % 2147483647; e[i] = (s / 1073741823.5 - 1) * Math.pow(1 - i / L, 3.2); } }
    const hall = c.createConvolver(), hg = c.createGain(); hall.buffer = ir; hg.gain.value = .22; hall.connect(hg); hg.connect(aus);
    const huell = (t, a, dd, g, z) => { const v = c.createGain(); v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(Math.max(.0002, g), t + a); v.gain.exponentialRampToValueAtTime(.0001, t + a + dd); v.connect(z || fx); return v; };
    const o = (typ, f, f2, t, dd, g, op = {}) => { const x = c.createOscillator(), v = huell(t, op.a || .003, dd, g, op.z); x.type = typ; x.frequency.setValueAtTime(f, t); if (f2 && f2 !== f) x.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + (op.gl || dd)); let e = x; if (op.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(op.lp, t); if (op.lp2) l.frequency.exponentialRampToValueAtTime(op.lp2, t + dd); x.connect(l); e = l; } e.connect(v); if (op.h) { const q = c.createGain(); q.gain.value = op.h; v.connect(q); q.connect(hall); } x.start(t); x.stop(t + dd + .1); };
    const r = (t, dd, f, q, g, op = {}) => { const x = c.createBufferSource(), l = c.createBiquadFilter(), v = huell(t, op.a || .002, dd, g, op.z); x.buffer = ra; x.loop = true; l.type = op.typ || 'bandpass'; l.frequency.setValueAtTime(f, t); if (op.f2) l.frequency.exponentialRampToValueAtTime(op.f2, t + dd); l.Q.value = q; x.connect(l); l.connect(v); x.start(t, (t * 7.3) % 1.7); x.stop(t + dd + .1); };
    const metall = (t, f, dd, g, h = .3) => { [[1, 1], [1.52, .62], [2.31, .42], [3.17, .26], [4.4, .14]].forEach(([m, a]) => o('sine', f * m, 0, t, dd / Math.sqrt(m), g * a, { h })); };
    const glocke = (t, m, g, dd = .7) => { o('sine', hz(m), 0, t, dd, g, { h: .6 }); o('sine', hz(m) * 2.76, 0, t, dd * .4, g * .32, { h: .5 }); }, zf = (a, b) => a + Math.random() * (b - a);
    let combo = 0, cz = 0;

    const F = {
      klick: t => { o('triangle', 780, 520, t, .035, .24); }, nein: t => { o('square', 175, 160, t, .07, .07, { lp: 700 }); o('square', 131, 120, t + .09, .1, .07, { lp: 600 }); }, tasche: t => { r(t, .07, 1100, .8, .22); o('triangle', 420, 640, t + .02, .05, .12); },
      kasse: (t, a = 1) => { a = Math.min(1, a || 1); glocke(t, 88, .07 * a, .28); glocke(t + .055, 93, .08 * a, .4); r(t, .03, 5200, 1.5, .1 * a); }, order: t => { o('sine', 520, 0, t, .06, .2); o('sine', 780, 0, t + .07, .1, .2); r(t, .02, 3000, 1, .12); },
      schlag: t => { const f = zf(150, 270); metall(t, f, .22, .13, .15); r(t, .05, zf(1700, 2900), .9, .36); o('sine', 120, 60, t, .07, .32); }, tragen: t => { for (let i = 0; i < 4; i++) r(t + i * .028 + zf(0, .012), .045, zf(700, 1900), 1.6, .2); o('sine', 95, 55, t + .09, .09, .26); },
      teil: t => { metall(t, zf(620, 760), .16, .05); o('triangle', 660, 880, t, .08, .12); }, teilda: t => { o('sine', 480, 860, t, .07, .16); }, selten: t => { [74, 78, 81, 86].forEach((m, i) => glocke(t + i * .075, m, .11, .7)); r(t, .5, 7000, 1, .03, { typ: 'highpass' }); }, fund: t => { [69, 73, 76, 81, 85].forEach((m, i) => glocke(t + i * .08, m, .11, .9)); },
      kaputt: (t, kg = 100) => { const g = Math.min(1, .5 + Math.log10(1 + (kg || 1)) * .1); r(t, .5, 1500, .5, .42 * g, { f2: 240 }); for (let i = 0; i < 5; i++) metall(t + zf(0, .22), zf(110, 420), .3, .06 * g, .3); o('sine', 88, 36, t, .32, .5 * g); }, schleuder: t => { for (let i = 0; i < 7; i++) o('sawtooth', 90 + i * 16, 104 + i * 16, t + i * .1, .1, .09, { lp: 520 }); r(t, .8, 500, 2, .1); },
      alarm: t => { for (let i = 0; i < 3; i++) { o('square', 740, 0, t + i * .19, .08, .07, { lp: 2200 }); o('square', 555, 0, t + i * .19 + .09, .08, .07, { lp: 2200 }); } }, zisch: t => { r(t, .75, 5200, .6, .3, { f2: 2400, typ: 'highpass', a: .02 }); r(t, .4, 900, .8, .1); }, hupe: t => { for (const x of [0, .24]) for (const f of [294, 370, 440]) o('sawtooth', f, 0, t + x, x ? .28 : .13, .045, { lp: 1300, a: .012, h: .2 }); },
      ausbau: t => { combo = t - cz < .7 ? Math.min(14, combo + 1) : 0; cz = t; for (let i = 0; i < 3; i++) r(t + i * .024, .014, 2600 + i * 500, 3, .22); o('triangle', hz(64 + combo), 0, t + .06, .13, .17, { h: .2 }); }, meile: t => { [62, 69, 74, 78, 81].forEach((m, i) => glocke(t + i * .06, m, .13, .9)); o('sine', 73, 60, t, .3, .4); }, stufe: t => { [[0, 62], [.09, 66], [.18, 69], [.3, 74], [.3, 78], [.3, 81]].forEach(([d2, m]) => { o('sawtooth', hz(m), 0, t + d2, .5, .05, { lp: 2600, lp2: 700, h: .4 }); glocke(t + d2, m + 12, .05, .6); }); },
      stempel: t => { o('sine', 130, 58, t, .1, .55); r(t, .06, 420, .7, .4); r(t + .02, .12, 2600, .6, .07); }, gebaut: t => { o('sawtooth', 130, 260, t, .22, .06, { lp: 1500 }); r(t, .22, 3200, 3, .07); [0.26, .36, .46].forEach((x, i) => metall(t + x, 240 + i * 90, .2, .1, .3)); o('sine', 100, 50, t + .46, .2, .4); glocke(t + .54, 86, .1, .7); }, einbau: t => { r(t, .02, 2300, 2, .28); r(t + .05, .02, 2900, 2, .24); metall(t + .09, 520, .12, .06); },
      stern: t => { [81, 85, 88, 93, 97].forEach((m, i) => glocke(t + i * .045, m, .07, .5)); }, gewonnen: t => { [[0, 67], [.12, 67], [.24, 71], [.36, 74], [.36, 79], [.36, 71]].forEach(([x, m]) => o('sawtooth', hz(m), 0, t + x, x > .3 ? .7 : .13, .06, { lp: 2400, lp2: 800, h: .4 })); r(t + .36, .4, 6500, 1, .05, { typ: 'highpass' }); }, ziel: t => { glocke(t, 79, .13, .4); glocke(t + .1, 86, .14, .7); },
      klingel: t => { for (const x of [0, .34]) for (let i = 0; i < 6; i++) o('sine', i % 2 ? 1568 : 1319, 0, t + x + i * .038, .04, .1); }, nachricht: t => { glocke(t, 83, .09, .3); glocke(t + .09, 90, .09, .4); }, gebot: t => { glocke(t, 74 + Math.floor(zf(0, 4)), .09, .22); r(t, .025, 1500, 1, .2); }, tick: t => { o('sine', 330, 170, t, .06, .34); r(t, .025, 1300, 1, .22); }, hammer: t => { o('sine', 260, 82, t, .12, .7); r(t, .05, 1100, .8, .5); o('sine', 210, 76, t + .16, .16, .6); r(t + .16, .05, 900, .8, .4); },
      karte: t => { r(t, .09, 2400, .7, .2, { f2: 5000 }); glocke(t + .07, 83, .12, .6); }, start: t => { o('sawtooth', 48, 96, t, .7, .1, { lp: 420 }); r(t, .5, 300, 1, .14); [62, 69, 76].forEach((m, i) => glocke(t + .3 + i * .07, m, .1, .9)); }, turbo: t => { o('sawtooth', 110, 440, t, .4, .07, { lp: 900 }); for (let i = 0; i < 5; i++) r(t + i * .055, .03, 5200, 1.5, .12); glocke(t + .34, 81, .1, .5); }, wisch: t => { r(t, .07, zf(1400, 2600), 1.2, .2, { a: .01 }); },
      sprung: t => { o('sawtooth', 80, 170, t, .4, .06, { lp: 700 }); r(t, .4, 600, .8, .1, { f2: 1700, a: .05 }); }, plumps: (t, a = 1) => { a = Math.min(1.4, a || 1); o('sine', 92, 34, t, .24, .5 * a); r(t, .16, 420, .7, .3 * a); metall(t + .03, zf(140, 240), .28, .05 * a); }, gold: t => { [88, 92, 95].forEach((m, i) => glocke(t + i * .07, m, .06, .6)); },
      triebwerk: t => { r(t, 5.5, 180, .5, .8, { a: .5, typ: 'lowpass', f2: 900 }); r(t + .3, 5, 1400, .5, .16, { a: .8, f2: 400 }); o('sawtooth', 38, 62, t, 5, .16, { lp: 160, a: .6 }); },
    };
    F.schmelz = F.zisch;

    /* ---------- Musik: gemütlicher Werkstatt-Groove in d-dorisch ---------- */
    const AK = { d: [38, [65, 69, 72, 76]], g: [43, [65, 69, 71, 76]], b: [34, [62, 65, 69, 72]], c: [36, [64, 67, 69, 74]], a: [33, [64, 67, 72, 76]], s: [33, [62, 64, 67, 71]] };
    const TEILE = ['ddggddgg', 'bcddbcas', 'ddggddgg', 'bcdabcsd'], BASS = [[[0, 0, 3], [3, 0, 1], [6, 7, 2], [8, 0, 2], [11, 12, 1], [14, 10, 2]], [[0, 0, 4], [6, 0, 1], [7, 12, 1], [10, 7, 2], [13, 5, 1], [14, 7, 2]]];
    const MOT = [[[0, 74, 3], [3, 72, 3], [6, 69, 2], [8, 67, 5], [14, 65, 2], [16, 67, 6], [24, 69, 3], [28, 72, 4]], [[0, 69, 2], [2, 72, 2], [4, 74, 5], [10, 77, 2], [12, 74, 4], [18, 72, 2], [20, 69, 5], [26, 67, 2], [28, 69, 4]], [[0, 77, 4], [4, 74, 2], [6, 72, 5], [12, 74, 3], [16, 76, 4], [20, 74, 2], [22, 72, 2], [24, 67, 7]], [[0, 74, 2], [3, 74, 2], [6, 72, 2], [8, 69, 6], [16, 67, 2], [18, 69, 2], [20, 72, 5], [26, 69, 2], [28, 62, 4]]];
    const Z = { z: mu };
    const taste = (t, m, dd, g) => { o('sine', hz(m), 0, t, dd, g, { z: mu, h: .35 }); o('sine', hz(m) * 2, 0, t, dd * .5, g * .3, Z); o('triangle', hz(m) * 4, 0, t, .05, g * .2, Z); };
    const flasche = (t, m, dd, g) => { o('sine', hz(m), 0, t, dd + .1, g, { z: mu, a: .035, h: .55 }); o('triangle', hz(m), 0, t, dd, g * .22, { z: mu, a: .03, lp: 1800 }); r(t, .07, hz(m) * 1.5, 5, g * .7, { z: mu, a: .015 }); };
    function schritt(n, t, dd, w) { // n: Sechzehntel seit Start, w: Stimmung
      const takt = Math.floor(n / 16), i = n % 16, teil = Math.floor(takt / 8) % 4, k = AK[TEILE[teil][takt % 8]], leer = takt % 32 < 2, still = w.nacht ? .6 : 1; if (i % 2) t += dd * .24;
      if (!leer) { if (i === 0 || i === 8 || i === 10 && takt % 2) { o('sine', 118, 44, t, .16, .5 * still, Z); r(t, .02, 1800, .8, .07, Z); } if (i === 4 || i === 12) { r(t, .11, 1900, .7, .17 * still, Z); [312, 507, 846].forEach((f, j) => o('sine', f, 0, t, .1 - j * .02, .045 * still, Z)); } }
      if (i % 2 === 0) r(t, i % 4 === 2 ? .055 : .022, 8200, .8, (i % 4 === 2 ? .062 : .04) * still, { z: mu, typ: 'highpass' }); else if ((n * 7) % 5 === 0) r(t, .018, 7600, .8, .024 * still, { z: mu, typ: 'highpass' });
      for (const [p, j, l] of BASS[takt % 4 === 3 ? 1 : 0]) if (p === i) { const m = k[0] + j; o('triangle', hz(m), 0, t, l * dd * 1.15, .26, { z: mu, lp: 520, a: .006 }); o('sine', hz(m), 0, t, l * dd * 1.15, .2, Z); }
      const an = takt % 2 ? { 2: 2, 7: 3, 12: 2 } : { 0: 4, 6: 2, 10: 3 }; if (an[i]) k[1].forEach((m, j) => taste(t + j * .006, m, an[i] * dd * 1.8, .042));
      if (takt % 32 >= 4 && (teil % 2 || takt % 8 >= 4)) { const mt = MOT[(teil * 2 + Math.floor(takt % 8 / 4)) % 4], p = (takt % 2) * 16 + i; if (!(takt % 4 >= 2 && teil === 0)) for (const [q, m, l] of mt) if (q === p) flasche(t, m, l * dd * .95, .075); }
      if (w.turbo && i % 2 === 0) o('square', hz(k[1][(i / 2) % 4] + 12), 0, t, .05, .018, { z: mu, lp: 3000 });
    }
    return { F, fx, mu, tief, schritt };
  }

  /* ---------- Steuerung ---------- */
  let c = null, M = null, ton = .7, musik = .45, stumm = false, aus = false, n = 0, naechst = 0; const letzt = {}, RUHE = { schlag: .045, wisch: .06, kasse: .07, teil: .09, tragen: .08, zisch: .12, gebot: .05, plumps: .1, teilda: .04, sprung: .3 };
  const pegel = () => { if (!M) return; const t = c.currentTime; M.fx.gain.setTargetAtTime(stumm ? 0 : ton * ton * 2.4, t, .03); M.mu.gain.setTargetAtTime(stumm ? 0 : musik * musik * 1.35, t, .15); };
  function los() {
    if (!c) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; c = new A({ latencyHint: 'interactive' }); M = Motor(c); M.fx.gain.value = M.mu.gain.value = 0; pegel(); naechst = 0; } catch (e) { c = null; return; } }
    if (c.state !== 'running' && !aus) c.resume().catch(() => {});
  }
  function spiel(name, a) { if (!c || c.state !== 'running' || stumm || !ton) return; const f = M.F[name]; if (!f) return; const t = c.currentTime; if (t - (letzt[name] || -9) < (RUHE[name] || .02)) return; letzt[name] = t; f(t + .005, a); }
  function tick(w) {
    if (!c || c.state !== 'running' || !musik || stumm) { naechst = 0; return; } const dd = 60 / (w.turbo ? 104 : 92) / 4; if (!naechst || naechst < c.currentTime - .3) naechst = c.currentTime + .08;
    let k = 0; while (naechst < c.currentTime + .22 && k++ < 6) { M.schritt(n++, naechst, dd, w); naechst += dd; } M.tief.frequency.setTargetAtTime(w.handy ? 1500 : w.nacht ? 4200 : 9000, c.currentTime, .3);
  }
  const setze = (a, b) => { ton = a; musik = b; pegel(); }, pause = p => { aus = p; if (c) (p ? c.suspend() : c.resume()).catch(() => {}); }, stummUm = () => { stumm = !stumm; pegel(); return stumm; };
  return { los, spiel, tick, setze, pause, stummUm, Motor };
})();
