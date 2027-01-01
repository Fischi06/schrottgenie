/* Schrottgenie: Maschinen und Roboter, zusammengesetzt aus den Teilen, die wirklich eingebaut sind */
(() => {
  'use strict';
  const { Bau, C, teil, daten, rad, streifen, nieten } = Modelle, PI = Math.PI, HP = PI / 2;
  const grp = (fn, x = 0, y = 0, z = 0) => { const b = new Bau(); fn(b); const g = b.fertig(); g.position.set(x, y, z); return g; };
  const leer = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
  /* Glühende Fläche mit eigener Farbe, damit sie pulsieren kann */
  function glut(geo, x, y, z, farbe = '#ff6a1a') { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(farbe).convertSRGBToLinear(), toneMapped: false })); m.position.set(x, y, z); m.userData.f = m.material.color.clone(); return m; }
  const pulsieren = (m, k) => m.material.color.copy(m.userData.f).multiplyScalar(k);

  /* Räder unter ein Fahrgestell setzen. Fahrtrichtung +x. Gibt die Höhe zurück, auf der das Fahrgestell sitzt. */
  function raeder(b, id, L, W) {
    const v = teil(id), w = v.max[2] - v.min[2], l = v.max[0] - v.min[0];
    if (id === 'autoachse') { const s = W / w; for (const x of [-L * .31, L * .31]) b.setze(v, x, 0, 0, W, { nach: 2 }); return .42 * s; }
    if (id === 'fahrwerk') { for (const x of [-L * .3, L * .3]) for (const z of [-W * .3, W * .3]) b.auf(x, 0, z).setze(v, 0, 0, 0, .62, { nach: 1 }).ab(); return .56; }
    const s = Math.min(L * .98 / l, W * 1.05 / w * 1.15), hoch = { einkaufswagen: .44, skateboard: .25, kette: .42, sportfelgen: .46, roverrad: .52 }[id] || .4;
    b.setze(v, 0, 0, 0, l * s, { nach: 0 }); return hoch * s;
  }
  const DREH = { maehmesser: 'y', rotorblatt: 'y', saegeblatt: 'z', haecksler: 'x' };
  /* Klinge als eigene Gruppe, Drehachse zeigt nach oben */
  function klinge(id, gr) { const v = teil(id, true), k = leer(), a = DREH[id] || 'y', i = grp(b => b.setze(v, 0, 0, 0, gr, { mitte: 1 })); if (a === 'z') i.rotation.x = HP; else if (a === 'x') i.rotation.z = HP; k.add(i); return k; }
  const sockel = (b, w = 1.6, d = 1.6, f = '#3c4854') => { b.q(w, .16, d, 0, .08, 0, f); streifen(b, w - .1, 0, .08, d / 2 + .005, { h: .1 }); };
  const ladung = (n, r, hoehe) => { const b = new Bau(); let s = 5; const z = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) b.q(.12 + z() * .16, .08 + z() * .12, .12 + z() * .16, (z() - .5) * r * 2, .05 + z() * hoehe, (z() - .5) * r * 1.6, '#ffffff', 'l', { rx: z() * 3, ry: z() * 3, rz: z() * 3, f: 0 }); const L = b.s.l, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); return g; };
  let ladGeo = null;
  function ladungsNetz(sk = 1) { ladGeo = ladGeo || ladung(16, .3, .26); const m = new THREE.Mesh(ladGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3 })); m.scale.setScalar(sk); m.visible = false; m.castShadow = true; return m; }

  const B = {
    greifkran(g, [arm, motor, en]) {
      g.add(grp(b => { b.q(1.62, .2, 1.62, 0, .1, 0, '#3c4854'); for (const [x, z] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) { b.z(.13, .1, x, .05, z, C.stahl, 'm'); b.z(.06, .3, x, .2, z, C.hell, 'm'); } streifen(b, 1.2, 0, .1, .815); streifen(b, 1.2, .815, .1, 0, { ry: HP }); b.z(.56, .14, 0, .27, 0, C.dunkel, 'm'); nieten(b, 16, .03, .345, .49); }));
      const t = leer(0, .36, 0), hub = leer(.34, .16, .2); g.add(t);
      t.add(grp(b => { b.q(1.34, .13, 1.06, -.04, .06, 0, C.blau); b.q(.46, .58, .44, .26, .42, -.28, C.ecru); b.q(.48, .05, .5, .26, .73, -.28, C.blau); b.q(.02, .32, .34, .495, .48, -.28, C.glas, 'x', { f: 0 }); b.q(.34, .32, .02, .26, .48, -.505, C.glas, 'x', { f: 0 }); b.q(.34, .32, .02, .26, .48, -.055, C.glas, 'x', { f: 0 }); b.z(.05, .08, .16, .79, -.28, '#ffb02e', 'e'); b.setze(teil(motor), -.38, .12, .2, .74, { ry: HP }); b.setze(teil(en), -.42, .12, -.3, .5); b.r([[-.4, .5, -.2], [-.1, .7, .05], [.2, .4, .2]], .025, C.schwarz); b.q(.2, .22, .34, .34, .2, .2, C.dunkel, 'm'); }));
      hub.add(grp(b => b.setze(teil(arm), 0, .06, 0, 1.75, { anker: 1 }))); t.add(hub); g.userData.hoehe = 1.9; g.userData.mund = [1.4, .6];
      return (z, dt, a, d) => { const ziel = d.winkel || 0; g.userData.w = g.userData.w === undefined ? ziel : g.userData.w; let df = ((ziel + Math.sin(z * 2.1) * .3 * a - g.userData.w + PI * 3) % (2 * PI)) - PI; g.userData.w += df * Math.min(1, dt * 5); t.rotation.y = g.userData.w; hub.rotation.z = -.1 + Math.sin(z * 4.2) * .17 * a; t.position.y = .36 + Math.abs(Math.sin(z * 8.4)) * .012 * a; };
    },
    magnetkran(g, [arm, mag, motor]) {
      g.add(grp(b => { sockel(b, 1.3, 1.3); for (const [x, z] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) b.strebe([x, .1, z], [x * .7, 1.5, z * .7], .045, C.blau, 'l'); for (let i = 0; i < 4; i++) { const y = .2 + i * .34, k = .3 - i * .022, n = .3 - (i + 1) * .022; b.strebe([-k, y, k], [n, y + .32, n], .022, C.blau, 'l'); b.strebe([k, y, -k], [-n, y + .32, -n], .022, C.blau, 'l'); b.strebe([k, y, k], [n, y + .32, -n], .022, C.blau, 'l'); b.strebe([-k, y, -k], [-n, y + .32, n], .022, C.blau, 'l'); } b.z(.34, .1, 0, 1.52, 0, C.dunkel, 'm'); }));
      const t = leer(0, 1.58, 0), seil = leer(1.5, .1, 0), last = ladungsNetz(.8); g.add(t);
      t.add(grp(b => { b.q(1, .1, .5, -.2, .05, 0, C.blau); b.setze(teil(motor), -.5, .1, 0, .6); b.setze(teil(arm), .1, .08, 0, 1.2, { anker: 1 }); b.strebe([0, .1, .16], [1.52, .42, .16], .035, C.gelb, 'l'); b.strebe([0, .1, -.16], [1.52, .42, -.16], .035, C.gelb, 'l'); b.q(.16, .1, .5, 1.5, .42, 0, C.dunkel, 'm'); }));
      const kabel = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1, 5), Modelle.materialien().g); kabel.geometry.translate(0, -.5, 0); kabel.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(kabel.geometry.attributes.position.count * 3).fill(.02), 3)); kabel.position.set(1.5, .4, 0); t.add(kabel);
      const m = grp(b => b.setze(teil(mag), 0, -.35, 0, .66)); seil.add(m); last.position.y = -.55; seil.add(last); t.add(seil); g.userData.hoehe = 2.1;
      return (z, dt, a, d) => { const p = z * .75 % 1, hin = p < .5, w0 = d.winkel || 0, w1 = d.winkel2 === undefined ? w0 + 1.6 : d.winkel2, s = .5 - .5 * Math.cos(p * 2 * PI), ab = Math.max(0, Math.cos(p * 4 * PI)) * .75 * a; let df = ((w0 + (((w1 - w0 + 3 * PI) % (2 * PI)) - PI) * s * (a > .1 ? 1 : 0) - (g.userData.w || 0) + PI * 3) % (2 * PI)) - PI; g.userData.w = (g.userData.w || 0) + df * Math.min(1, dt * 6); t.rotation.y = g.userData.w; seil.position.y = .1 - .25 - ab; kabel.scale.y = .35 + ab + .1; last.visible = hin && a > .15; if (d.farbe) last.material.color.set(d.farbe).convertSRGBToLinear(); };
    },
    presse(g, [druck, motor, en]) {
      g.add(grp(b => { sockel(b, 1.7, 1.2); for (const [x, z] of [[-.4, -.34], [.4, -.34], [-.4, .34], [.4, .34]]) b.q(.12, 1.25, .12, x, .76, z, C.blau); b.q(1.02, .2, .86, 0, 1.44, 0, C.blau); streifen(b, 1, 0, 1.44, .435, { h: .12 }); b.q(.7, .06, .6, 0, .2, 0, C.stahl, 'm'); b.setze(teil(druck), 0, 1.54, 0, .74); b.setze(teil(motor), -.66, .16, .1, .5, { ry: HP }); b.setze(teil(en), .66, .16, .1, .46, { ry: HP }); b.r([[-.66, .6, 0], [-.62, 1.3, -.1], [-.3, 1.6, 0]], .025, C.schwarz); b.q(.24, .34, .08, .66, .74, -.4, C.ecru); b.z(.03, .03, .62, .8, -.35, C.gruen, 'l', { a: 'z' }); b.z(.03, .03, .7, .8, -.35, C.rot, 'l', { a: 'z' }); }));
      const st = grp(b => { b.q(.68, .12, .6, 0, 0, 0, C.dunkel, 'm'); b.z(.09, .7, 0, .4, 0, C.hell, 'm'); streifen(b, .64, 0, 0, .305, { h: .08 }); }, 0, 1.1, 0), ba = grp(b => { b.q(.54, .34, .46, 0, .17, 0, C.grau, 'm'); for (let i = 0; i < 9; i++) b.q(.12, .06, .04, -.2 + (i % 3) * .2, .06 + Math.floor(i / 3) * .11, .23, [C.rot, C.blau, C.hell, C.gelb, C.gruen, C.stahl][i % 6], 'r', { rz: i }); }, 0, .23, 0); g.add(st, ba); g.userData.hoehe = 2.2;
      return (z, dt, a) => { const p = z * .9 % 1, h = p < .55 ? Math.pow(p / .55, 3) : 1 - (p - .55) / .45, k = h * a; st.position.y = 1.12 - k * .44; ba.scale.y = 1.35 - .5 * k; ba.visible = a > .05; ba.position.z = p > .92 ? (p - .92) * 4 * a : 0; };
    },
    ofen(g, [hitze, beh, en]) {
      g.add(grp(b => { sockel(b, 1.6, 1.6); for (let i = 0; i < 6; i++) b.z(.6 - i * .004, .148, 0, .24 + i * .15, -.1, i % 2 ? '#a5543a' : '#b8644a', 'g', { n: 16 }); for (const y of [.3, .66, 1.02]) b.t(.61, .03, 0, y, -.1, C.dunkel, 'm', { n: 16 }); b.setze(teil(beh), 0, 1.02, -.1, .82, { nach: 0 }); b.q(.5, .42, .14, 0, .4, .5, C.dunkel, 'm'); b.setze(teil(hitze), -.02, .16, .56, .46, { ry: -HP }); b.setze(teil(en), -.62, .16, .52, .36); b.z(.13, 1.9, .5, 1.05, -.56, C.stahl, 'm'); b.t(.14, .03, .5, 1.98, -.56, C.dunkel, 'm'); b.q(.34, .1, .5, .62, .21, .42, C.dunkel, 'm'); b.r([[.3, .9, .2], [.5, .7, .4], [.6, .4, .42]], .05, C.dunkel, 'm'); }));
      const gl = glut(new THREE.PlaneGeometry(.36, .22), 0, .5, .575), sch = glut(new THREE.CircleGeometry(.24, 18), 0, 1.6, -.1, '#ffa03a'), ba = [0, 1, 2].map(i => glut(new THREE.BoxGeometry(.24, .05, .1), .62, .28, .26 + i * .16, '#ff8a3a')); sch.rotation.x = -HP; const v = teil(beh), s = .82 / (v.max[0] - v.min[0]); sch.position.y = 1.02 + (v.max[1] - v.min[1]) * s * .86; g.add(gl, sch, ...ba); g.userData.hoehe = 2.2; g.userData.rauch = [.5, 2.05, -.56, .9];
      return (z, dt, a) => { const f = .8 + Math.sin(z * 9) * .08 + Math.sin(z * 23) * .06; pulsieren(gl, .12 + a * f); pulsieren(sch, .1 + a * f * .9); ba.forEach((m, i) => pulsieren(m, .06 + a * Math.max(0, 1 - ((z * .6 + i * .33) % 1)))); };
    },
    schredder(g, [kl, motor, beh]) {
      g.add(grp(b => { sockel(b, 1.7, 1.3); b.setze(teil(beh), .08, .16, .24, .66); for (const [x, z] of [[-.52, -.5], [.52, -.5], [-.52, .5], [.52, .5]]) b.q(.09, .96, .09, x, .6, z, C.blau); b.q(1.14, .3, 1.1, 0, 1.12, 0, C.blau); streifen(b, 1.1, 0, 1.12, .555, { h: .12 }); for (const s of [-1, 1]) { b.q(1.36, .5, .05, 0, 1.46, s * .6, C.orange, 'r', { rx: s * .34, f: 0 }); b.q(.05, .5, 1.3, s * .63, 1.46, 0, C.orange, 'r', { rz: -s * .34, f: 0 }); } b.q(.96, .02, .92, 0, 1.28, 0, C.schwarz, 'g', { f: 0 }); b.setze(teil(motor), -.6, .16, -.05, .56, { ry: HP }); b.r([[-.6, .7, 0], [-.7, 1, 0], [-.55, 1.15, 0]], .03, C.schwarz); }));
      const k = klinge(kl, .86); k.position.set(0, 1.36, 0); g.add(k); g.userData.hoehe = 2; g.userData.funken = [0, 1.5, 0];
      let w = 0; return (z, dt, a) => { w += dt * (.4 + 13 * a); k.rotation.y = w; g.children[0].position.y = Math.sin(z * 60) * .008 * a; };
    },
    luefter(g, [kl, motor, en]) {
      g.add(grp(b => { sockel(b, 1.3, 1.1); b.q(.14, .7, .14, 0, .5, -.12, C.blau); b.t(.7, .06, 0, 1.2, 0, C.blau, 'l', { a: 'z', n: 28 }); b.t(.7, .03, 0, 1.2, .2, C.hell, 'm', { a: 'z', n: 28 }); b.t(.42, .014, 0, 1.2, .23, C.hell, 'm', { a: 'z' }); b.t(.2, .014, 0, 1.2, .24, C.hell, 'm', { a: 'z' }); for (let i = 0; i < 16; i++) { const x = Math.sin(i * PI / 8), y = Math.cos(i * PI / 8); b.strebe([x * .1, 1.2 + y * .1, .25], [x * .7, 1.2 + y * .7, .2], .01, C.hell); } b.setze(teil(motor), 0, .98, -.4, .5); b.q(.3, .06, .5, 0, .95, -.36, C.dunkel, 'm'); b.setze(teil(en), .36, .16, .14, .42); b.r([[.36, .5, .1], [.3, .8, -.1], [.1, 1, -.3]], .022, C.schwarz); }));
      const h = leer(0, 1.2, .06), k = klinge(kl, 1.2); h.rotation.x = HP; h.add(k); g.add(h); g.userData.hoehe = 2; let w = 0; return (z, dt, a) => { w += dt * (2 + 20 * a); k.rotation.y = w; };
    },
    laster(g, [rd, motor, beh]) {
      const w = leer(), last = ladungsNetz(1.15); g.add(w); let h = 0;
      w.add(grp(b => { h = Math.max(.24, Math.min(.5, raeder(b, rd, 1.74, 1.02))); b.q(1.84, .1, .62, 0, h, 0, C.dunkel, 'm'); b.q(.98, .06, .96, -.42, h + .1, 0, C.blau); for (const s of [-1, 1]) b.q(.98, .2, .04, -.42, h + .22, s * .47, C.blau); b.q(.04, .2, .96, -.9, h + .22, 0, C.blau); b.q(.5, .34, .94, .34, h + .24, 0, C.ecru); b.q(.4, .34, .88, .3, h + .56, 0, C.ecru); b.q(.44, .04, .92, .3, h + .75, 0, C.blau); b.q(.02, .26, .74, .505, h + .57, 0, C.glas, 'x', { f: 0 }); for (const s of [-1, 1]) { b.q(.28, .24, .02, .3, h + .57, s * .445, C.glas, 'x', { f: 0 }); b.k(.06, .95, h + .1, s * .34, '#fff1b8', 'e', { x: .5 }); } b.q(.06, .14, .92, .92, h + .02, 0, C.hell, 'm'); b.setze(teil(motor), .72, h + .06, 0, .5); b.setze(teil(beh), -.44, h + .13, 0, .66, { ry: HP }); }));
      last.position.set(-.44, h + .5, 0); w.add(last); g.userData.wagen = w; g.userData.hoehe = 1.5; g.userData.fahrzeug = true;
      return (z, dt, a, d) => { w.position.y = d.faehrt ? Math.abs(Math.sin(z * 17)) * .02 : 0; last.visible = d.voll > .05; last.scale.setScalar(.6 + .7 * Math.min(1, d.voll || 0)); if (d.farbe) last.material.color.set(d.farbe).convertSRGBToLinear(); };
    },
    sammler(g, [sau, mag, en]) {
      g.add(grp(b => { sockel(b, 1.5, 1.5); b.setze(teil(sau), -.24, .16, .24, 1); b.setze(teil(en), .48, .16, .42, .46); b.z(.18, .7, .2, .5, -.42, C.blau); b.z(.22, .08, .2, .88, -.42, C.dunkel, 'm'); b.r([[-.2, .7, .1], [-.05, 1.2, -.2], [.18, 1, -.4]], .07, C.grau, 'g', { s: 24 }); }));
      const t = leer(.2, .96, -.42); t.add(grp(b => { b.strebe([0, 0, 0], [.95, .26, 0], .05, C.gelb, 'l'); b.r([[0, .04, .06], [.5, .26, .1], [.98, .2, .06], [1.02, -.2, 0]], .055, C.grau, 'g', { s: 24 }); b.setze(teil(mag), .98, -.44, 0, .48); b.k(.1, 0, 0, 0, C.dunkel, 'm'); })); g.add(t); g.userData.hoehe = 1.6;
      return (z, dt, a, d) => { t.rotation.y = (d.winkel || 0) + Math.sin(z * 1.7) * .8 * (a > .05 ? 1 : .15); t.position.y = .96 + Math.sin(z * 5) * .03 * a; };
    },
    roester(g, [hitze, el, beh]) {
      g.add(grp(b => { sockel(b, 1.6, 1.4); for (const [x, z] of [[-.46, -.4], [.3, -.4], [-.46, .4], [.3, .4]]) b.q(.08, .62, .08, x, .46, z, C.blau); b.q(.9, .06, .9, -.08, .76, 0, C.stahl, 'm'); b.setze(teil(hitze), -.1, .16, .04, .52); b.setze(teil(beh), -.08, .79, 0, .8); b.setze(teil(el), .56, .16, .3, .56, { ry: .3 }); b.z(.1, 1.3, .5, 1.1, -.44, C.stahl, 'm'); b.z(.15, .08, .5, 1.78, -.44, C.dunkel, 'm'); for (let i = 0; i < 5; i++) b.q(.2, .02, .14, -.3 + i * .1, 1.5 - Math.abs(i - 2) * .02, .06 * (i % 3 - 1), C.gruen, 'l', { rz: i * .4 - .8, ry: i, f: 0 }); }));
      const gl = glut(new THREE.BoxGeometry(.6, .03, .6), -.08, .73, 0, '#ff6a2a'); g.add(gl); g.userData.hoehe = 2; g.userData.rauch = [.5, 1.85, -.44, .5]; return (z, dt, a) => pulsieren(gl, .08 + a * (.8 + Math.sin(z * 12) * .12));
    },
    scanner(g, [sen, el, en]) {
      g.add(grp(b => { sockel(b, 1.3, 1.3); b.z(.09, 1.3, 0, .8, 0, C.blau); for (let i = 0; i < 3; i++) b.strebe([Math.sin(i * 2.09) * .5, .16, Math.cos(i * 2.09) * .5], [0, 1.1, 0], .025, C.hell); b.setze(teil(el), -.34, .16, .3, .58); b.setze(teil(en), .38, .16, .32, .42); b.z(.16, .08, 0, 1.46, 0, C.dunkel, 'm'); b.r([[.3, .4, .2], [.1, .8, .1], [.05, 1.4, 0]], .02, C.schwarz); }));
      const t = grp(b => b.setze(teil(sen), 0, 0, 0, .78), 0, 1.5, 0), ring = glut(new THREE.TorusGeometry(.5, .018, 6, 30), 0, 1.5, 0, '#4bd0ff'); ring.rotation.x = HP; g.add(t, ring); g.userData.hoehe = 2.3; return (z, dt) => { t.rotation.y = z * .9; const p = z * .6 % 1; ring.scale.setScalar(.4 + p * 1.3); pulsieren(ring, 1 - p); };
    },
    zwergomat(g, [druck, hitze, el]) {
      g.add(grp(b => { sockel(b, 1.6, 1.4); b.q(1, 1.24, .74, 0, .78, -.2, C.rot); b.q(1.06, .1, .8, 0, 1.44, -.2, C.weiss); b.q(.62, .5, .03, -.12, 1, .175, C.glas, 'x', { f: 0 }); b.q(.7, .05, .04, -.12, 1.28, .18, C.gold, 'm'); b.q(.7, .05, .04, -.12, .72, .18, C.gold, 'm'); b.q(.5, .28, .04, -.12, .46, .18, C.schwarz, 'g'); b.q(.5, .05, .7, -.12, .3, .46, C.dunkel, 'm', { rx: .12 }); b.setze(teil(druck), .1, 1.49, -.2, .56); b.setze(teil(hitze), -.62, .16, -.2, .44, { ry: HP }); b.setze(teil(el), .58, .16, .4, .5, { ry: -.3 }); }));
      const zw = zwerg(.36); zw.position.set(-.12, .34, .3); g.add(zw); const z2 = zwerg(.3); z2.position.set(-.28, .76, .27); g.add(z2); const z3 = zwerg(.3, C.blau); z3.position.set(.04, .76, .27); g.add(z3); g.userData.hoehe = 2.1;
      return (z, dt, a) => { const p = z * .7 % 1; zw.visible = a > .06; zw.position.set(-.12, .37 - p * .1, .22 + p * .56); zw.scale.setScalar(.4 + .6 * Math.min(1, p * 3)); zw.rotation.y = Math.sin(z * 5) * .2; z2.rotation.y = Math.sin(z * 2) * .4; z3.rotation.y = Math.sin(z * 2 + 1) * .4; };
    },
    orakel(g, [el, sen, mag]) {
      g.add(grp(b => { sockel(b, 1.4, 1.3); b.q(1.1, .62, .9, 0, .47, 0, C.tuerkis); b.q(1.16, .06, .96, 0, .8, 0, C.gold, 'm'); for (const [x, z] of [[-.5, -.4], [.5, -.4], [-.5, .4], [.5, .4]]) b.z(.035, .96, x, 1.28, z, C.gold, 'm'); b.p([[-.66, 0], [.66, 0], [.4, .2], [-.4, .2]], 1.1, 0, 1.76, 0, C.mennige); streifen(b, 1.24, 0, 1.79, .56, { h: .08 }); b.setze(teil(sen), 0, .83, .12, .62); b.setze(teil(el), .02, .83, -.26, .62); b.setze(teil(mag), 0, 1.96, 0, .5); b.q(.8, .4, .03, 0, .46, .455, C.schwarz, 'x', { f: 0 }); }));
      const k = [], n = 9; for (let i = 0; i < n; i++) { const m = glut(new THREE.BoxGeometry(.055, 1, .02), -.32 + i * .08, .46, .48, '#3fd47a'); g.add(m); k.push(m); } g.userData.hoehe = 2.4; const gr = new THREE.Color('#3fd47a').convertSRGBToLinear(), ro = new THREE.Color('#ff5a4d').convertSRGBToLinear();
      return z => k.forEach((m, i) => { const s = Math.sin((Math.floor(z * 1.6) + i) * 12.9898) * 43758.5453, r = s - Math.floor(s), r2 = Math.sin((Math.floor(z * 1.6) + i) * .9) * .1; m.scale.y = .05 + r * .16; m.position.y = .46 + r2; m.material.color.copy(r > .5 ? gr : ro); });
    },
    lichtbogen(g, [hitze, en, mag]) {
      g.add(grp(b => { sockel(b, 1.7, 1.6); b.d([[.0, .16], [.52, .2], [.64, .46], [.66, .86], [.6, .86], [.54, .5], [0, .4]], 0, 0, 0, C.dunkel, 'm', { n: 22 }); b.t(.66, .05, 0, .86, 0, C.blau); for (const s of [-1, 1]) b.q(.12, 1.9, .12, s * .74, 1.1, -.4, C.blau); b.q(1.6, .14, .14, 0, 2.02, -.4, C.blau); b.q(.16, .12, .6, 0, 2.0, -.14, C.blau); b.setze(teil(mag), 0, .86, 0, .1); b.setze(teil(mag), -.56, .16, .56, .46); b.setze(teil(hitze), .56, .16, .56, .46); b.setze(teil(en), 0, 2.08, -.4, .6); for (let i = 0; i < 3; i++) b.r([[-.3 + i * .3, 2.08, -.3], [-.26 + i * .26, 2.3, -.05], [Math.sin(i * 2.09) * .22, 1.9, Math.cos(i * 2.09) * .22]], .03, C.kupfer, 'm'); }));
      const e = grp(b => { for (let i = 0; i < 3; i++) b.z(.07, 1.2, Math.sin(i * 2.09) * .22, 0, Math.cos(i * 2.09) * .22, C.dunkel, 'g'); b.z(.34, .1, 0, .5, 0, C.stahl, 'm'); }, 0, 1.3, 0), s = glut(new THREE.CircleGeometry(.52, 22), 0, .62, 0, '#ffb35a'), bl = glut(new THREE.SphereGeometry(.2, 8, 6), 0, .74, 0, '#cfeaff'); s.rotation.x = -HP; g.add(e, s, bl); g.userData.hoehe = 2.6; g.userData.rauch = [0, 1.2, 0, .6]; g.userData.funken = [0, .8, 0];
      return (z, dt, a) => { const f = Math.random() < .5 * a; bl.visible = f; bl.position.x = (Math.random() - .5) * .5; bl.position.z = (Math.random() - .5) * .5; pulsieren(s, .1 + a * (.7 + (f ? .7 : 0))); e.position.y = 1.36 - .08 * a + (f ? Math.random() * .02 : 0); };
    },
    zentrifuge(g, [beh, motor, mag]) {
      g.add(grp(b => { sockel(b, 1.6, 1.6); for (let i = 0; i < 3; i++) { const x = Math.sin(i * 2.09 + .5), z = Math.cos(i * 2.09 + .5); b.strebe([x * .7, .16, z * .7], [x * .62, 1.3, z * .62], .05, C.blau, 'l'); } b.t(.64, .07, 0, 1.24, 0, C.blau); b.t(.64, .05, 0, .5, 0, C.dunkel, 'm'); b.setze(teil(motor), 0, .16, 0, .5); b.setze(teil(mag), .58, .16, .56, .46); }));
      const k = leer(0, .62, 0), i = grp(b => b.setze(teil(beh), 0, 0, 0, .9)); i.rotation.z = .12; k.add(i); g.add(k); const r = glut(new THREE.TorusGeometry(.54, .02, 6, 30), 0, 1.24, 0, '#8fe3ff'); r.rotation.x = HP; g.add(r); g.userData.hoehe = 1.9; let w = 0; return (z, dt, a) => { w += dt * (.5 + 17 * a); k.rotation.y = w; pulsieren(r, .15 + a * (.6 + .4 * Math.sin(z * 20))); };
    },
    traeger(g, [rd, motor, sen]) {
      const k = leer(), last = ladungsNetz(1); k.rotation.y = -HP; g.add(k); let h = .3; const kopf = leer();
      k.add(grp(b => { h = Math.max(.2, Math.min(.46, raeder(b, rd, 1.06, .78))); b.q(1.02, .14, .6, 0, h + .05, 0, C.blau); b.q(.66, .05, .72, .02, h + .15, 0, C.ecru); for (const s of [-1, 1]) b.q(.66, .16, .035, .02, h + .25, s * .35, C.ecru); b.q(.035, .16, .72, -.3, h + .25, 0, C.ecru); b.q(.035, .16, .72, .34, h + .25, 0, C.ecru); b.setze(teil(motor), -.48, h + .1, 0, .4, { ry: HP }); b.q(.1, .3, .22, .44, h + .2, 0, C.blau); for (const s of [-1, 1]) b.k(.035, .52, h + .08, s * .2, '#fff1b8', 'e'); }));
      kopf.position.set(.44, h + .34, 0); const sk = grp(b => b.setze(teil(sen), 0, 0, 0, .44, { ry: HP })); kopf.add(sk); k.add(kopf); last.position.set(.02, h + .18, 0); last.scale.setScalar(1); k.add(last); g.userData.hoehe = 1.1; g.userData.robo = true;
      return (z, dt, a, d) => { kopf.rotation.y = Math.sin(z * 1.3 + g.id) * .35; k.position.y = d.faehrt ? Math.abs(Math.sin(z * 14 + g.id)) * .025 : 0; k.rotation.z = d.faehrt ? Math.sin(z * 14 + g.id) * .012 : 0; last.visible = d.voll > .02; if (last.visible) { last.scale.set(.95, .45 + .8 * Math.min(1, d.voll), 1); if (d.farbe) last.material.color.set(d.farbe).convertSRGBToLinear(); } };
    },
    schrauber(g, [arm, rd, sen]) {
      const k = leer(); k.rotation.y = -HP; g.add(k); let h = .3; const aH = leer(), kopf = leer();
      k.add(grp(b => { h = Math.max(.2, Math.min(.46, raeder(b, rd, .96, .7))); b.q(.86, .2, .54, 0, h + .07, 0, C.gelb); streifen(b, .8, 0, h + .07, .275, { h: .1 }); b.q(.3, .16, .4, -.26, h + .24, 0, C.dunkel, 'l'); b.z(.17, .1, .12, h + .2, 0, C.dunkel, 'm'); for (const s of [-1, 1]) b.k(.035, .44, h + .08, s * .18, '#fff1b8', 'e'); }));
      aH.position.set(.12, h + .24, 0); aH.add(grp(b => b.setze(teil(arm), 0, 0, 0, .95, { anker: 1 }))); kopf.position.set(-.26, h + .32, 0); kopf.add(grp(b => b.setze(teil(sen), 0, 0, 0, .36, { ry: HP }))); k.add(aH, kopf); g.userData.hoehe = 1.3; g.userData.robo = true; g.userData.werkzeug = [.8, h + .6];
      return (z, dt, a, d) => { aH.rotation.y = Math.sin(z * 2.2) * .5 * a; aH.rotation.z = -.1 + Math.sin(z * 6) * .16 * a; kopf.rotation.y = Math.sin(z * 1.1) * .5; k.position.y = d.faehrt ? Math.abs(Math.sin(z * 14)) * .025 : 0; };
    },
  };

  /* Gartenzwerg */
  function zwerg(gr = .5, muetze = C.rot) { const v = daten('z', muetze, b => { b.d([[0, 0], [.24, 0], [.27, .14], [.2, .4], [.1, .48]], 0, 0, 0, '#3f6fb5', 'l'); b.t(.24, .025, 0, .2, 0, C.dunkel, 'l'); b.q(.08, .07, .03, 0, .2, .25, C.gold, 'm'); b.k(.17, 0, .56, 0, '#e9b48f', 'g'); b.k(.17, 0, .46, .08, C.weiss, 'g', { y: 1.15, z: .8 }); b.k(.045, 0, .57, .17, '#d98a6a', 'g'); b.d([[.19, .62], [.17, .7], [.07, .98], [0, 1.12]], 0, 0, 0, muetze, 'l'); for (const s of [-1, 1]) { b.k(.02, s * .065, .61, .155, C.schwarz, 'l'); b.k(.08, s * .1, .03, .12, C.dunkel, 'g', { z: 1.5 }); b.k(.07, s * .25, .3, .06, '#3f6fb5', 'l', { y: 1.6 }); } }); const g = grp(b => b.setze(v, 0, 0, 0, gr, { nach: 1 })); return g; }

  /* Beispielteile je Bauart, für Vorschau und Baupläne */
  function maschine(id, teile) {
    const g = new THREE.Group(), z = Daten.BAU[id].z, t = z.map((tag, i) => (teile || []).find((x, j) => Daten.TEILE[x] && Daten.TEILE[x].tag === tag && (z.filter(y => y === tag).length === 1 || i === j)) || Object.keys(Daten.TEILE).find(x => Daten.TEILE[x].tag === tag));
    const tick = B[id](g, t); g.userData.tick = tick; tick(0, 0, 0, {}); return g;
  }

  /* ---------- Rakete aus Schrott, Stufe 0 bis 5 ---------- */
  function rakete(stufe, teile = []) {
    const g = new THREE.Group(), r = new THREE.Group(); g.add(grp(b => { b.z(2.1, .16, 0, .08, 0, '#9b9d98', 'g', { n: 30 }); b.t(1.9, .03, 0, .17, 0, C.gelb, 'l', { n: 40 }); }));
    if (stufe >= 1) g.add(grp(b => { for (let i = 0; i < 6; i++) b.q(2.3, .1, .3, 0, .24, -.9 + i * .36, C.holz, 'g'); for (const s of [-1, 1]) b.q(.24, .12, 2.3, s * .8, .34, 0, C.dunkel, 'm'); for (const [x, z] of [[-1.25, -.5], [-1.25, .5], [-1.9, -.5], [-1.9, .5]]) b.strebe([x, .2, z], [x, 5.6, z], .05, C.mennige, 'l'); for (let i = 0; i < 9; i++) { const y = .3 + i * .6; for (const z of [-.5, .5]) { b.strebe([-1.25, y, z], [-1.9, y + .6, z], .025, C.mennige, 'l'); b.strebe([-1.25, y, z], [-1.9, y, z], .025, C.mennige, 'l'); } b.strebe([-1.25, y, -.5], [-1.25, y + .6, .5], .025, C.mennige, 'l'); } b.q(.9, .06, 1.2, -1.57, 5.6, 0, C.dunkel, 'm'); }));
    if (stufe >= 2) r.add(grp(b => { const f = teil('oelfass'); for (let e = 0; e < 3; e++) for (let i = 0; i < 4; i++) b.setze(f, Math.sin(i * HP + e * .4) * .36, .95 + e * .92, Math.cos(i * HP + e * .4) * .36, .92, { nach: 1 }); for (const y of [1.1, 1.9, 2.8, 3.6]) b.t(.74, .05, 0, y, 0, C.dunkel, 'm'); for (let i = 0; i < 3; i++) { b.auf(0, 1.1, 0, 0, i * 2.09 + .5, 0); b.p([[.6, 0], [1.35, -.55], [1.4, .1], [.68, 1.1]], .07, 0, 0, 0, C.rot, 'r'); b.ab(); } }));
    if (stufe >= 3) r.add(grp(b => { b.setze(teil(teile[0] ? teile[0].split(':')[0] : 'kessel'), 0, 3.7, 0, 1.5, { nach: 1 }); b.t(.62, .07, 0, 3.74, 0, C.blau); b.z(.2, 1.6, 0, 4.4, 0, C.stahl, 'm'); b.t(.62, .07, 0, 5.2, 0, C.blau); for (let i = 0; i < 4; i++) b.strebe([Math.sin(i * HP) * .62, 3.74, Math.cos(i * HP) * .62], [Math.sin(i * HP) * .62, 5.2, Math.cos(i * HP) * .62], .05, C.blau, 'l'); }));
    if (stufe >= 4) r.add(grp(b => { b.setze(teil(teile[1] ? teile[1].split(':')[0] : 'turbine'), 0, .36, 0, .7, {}); b.d([[.3, .55], [.42, .42], [.56, .3]], 0, .2, 0, C.dunkel, 'm'); for (const s of [-1, 1]) { b.setze(teil('abwurftank'), s * .98, 1.05, 0, 1.9, { rz: HP, nach: 0 }); b.t(.3, .04, s * .98, 2, 0, C.dunkel, 'm'); } }));
    if (stufe >= 5) r.add(grp(b => { b.d([[.6, 5.2], [.66, 5.4], [.64, 6], [.46, 6.6], [.2, 7.05], [0, 7.2]], 0, 0, 0, C.ecru, 'r', { n: 24 }); b.t(.65, .05, 0, 5.4, 0, C.rot); b.z(.24, .06, 0, 5.85, .62, C.glas, 'x', { a: 'z', rx: 1.4 }); b.t(.25, .04, 0, 5.85, .64, C.gold, 'm', { a: 'z' }); b.setze(teil(teile[2] ? teile[2].split(':')[0] : 'steuerung'), .62, 5.5, 0, .5, { ry: HP }); b.strebe([0, 7.1, 0], [0, 7.6, 0], .02, C.hell); b.k(.06, 0, 7.62, 0, C.rot); b.q(.5, .3, .02, .3, 6.4, .5, C.rot, 'l', { rz: .3, f: 0 }); }));
    g.add(r); g.userData.rakete = r; return g;
  }

  Object.assign(Modelle, { maschine, zwerg, rakete, grp, glut, pulsieren, ladungsNetz, raeder });
})();
