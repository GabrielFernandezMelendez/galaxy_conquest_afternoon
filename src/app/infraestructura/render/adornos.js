import { suelda } from './mallas.js';
import { creaFaro } from './faro.js';
import { creaReliquias } from './reliquias.js';

// Adornos que se ganan con los encargos. Se diseñan en «metros», como los edificios, y cada uno acaba en una malla (más las partes que se mueven).
const CREMA = '#fff3e2', HUESO = '#e9dccb', TINTA = '#2c3f63', CORAL = '#ff7a59', MIEL = '#ffbf3f', MENTA = '#35c4b5', ROSA = '#ef6fa8', LILA = '#9a7be0', CIELO = '#58b7ef', MADERA = '#c98a5a', VERDE = '#4fbf82', PIEDRA = '#a99fb8', ORO = '#f2bd4b';

export function creaAdornos(T) {
  const uL = { value: .3 }, C = (c) => new T.Color(c), V = (x, y, z) => new T.Vector3(x, y, z);
  // El color y la luz propia van en los vértices; de noche `uL` sube y brillan más
  const mate = new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }); mate.onBeforeCompile = (s) => { s.uniforms.uL = uL; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float emi;varying float vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=emi;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uL;varying float vE;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor*vE*uL;'); };
  const agua = new T.MeshStandardMaterial({ color: '#8fe9f7', roughness: .1, emissive: '#3fb6d8', emissiveIntensity: .3, transparent: true, opacity: .85 });
  const cil = (a, b, h, n = 18) => new T.CylinderGeometry(a, b, h, n), bola = (r, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, 18, 12).scale(sx, sy, sz), torno = (p, n = 32) => new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(Math.max(.0001, x), y)), n), aro = (r, g, n = 40) => new T.TorusGeometry(r, g, 8, n);
  const caja = (w, h, d, r = .06) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, 1.5708); s.absarc(-a, b, r, 1.5708, 3.1416); s.absarc(-a, -b, r, 3.1416, 4.7124); s.absarc(a, -b, r, 4.7124, 6.2832); const q = Math.max(.01, d - 1.2 * r); return new T.ExtrudeGeometry(s, { depth: q, bevelEnabled: true, bevelSize: r * .6, bevelThickness: r * .6, bevelOffset: -r * .6, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -q / 2); };
  const tubo = (pts, r, n = 20) => new T.TubeGeometry(pts.length === 2 ? new T.LineCurve3(...pts) : pts.length === 3 ? new T.QuadraticBezierCurve3(...pts) : new T.CatmullRomCurve3(pts), n, r, 7);

  /** Junta piezas de colores en una sola malla */
  function obra() {
    const P = [], N = [], K = [], E = [], M = new T.Matrix4(), a = new T.Vector3(), nm = new T.Matrix3();
    const o = { pon(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, emi = 0) { M.makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z); return o.con(geo, color, M, emi); },
      con(geo, color, m, emi = 0) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, c = C(color); nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); P.push(a.x, a.y, a.z); a.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(a.x, a.y, a.z); K.push(c.r, c.g, c.b); E.push(emi); } return o; },
      malla() { const g = new T.BufferGeometry(); for (const [k, l, s] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ['emi', E, 1]]) g.setAttribute(k, new T.Float32BufferAttribute(l, s)); const x = new T.Mesh(suelda(T, g), mate); x.castShadow = x.receiveShadow = true; return x; } }; return o;
  }
  const liquida = (geo, x, y, z) => { const o = new T.Mesh(geo, agua); o.position.set(x, y, z); o.receiveShadow = true; return o; };
  const junta = (...l) => { const g = new T.Group(); g.add(...l); return g; };

  const HAZ = {
    farolillos() {
      const o = obra(), P = [[-3, 0], [0, .9], [3, 0]], cs = [CORAL, MIEL, MENTA, ROSA, CIELO, MIEL, LILA, CORAL];
      for (const [x, z] of P) { o.pon(torno([[0, 0], [.42, 0], [.42, .16], [.3, .26], [0, .26]], 20), HUESO, x, 0, z); o.pon(cil(.075, .1, 3.3, 12), TINTA, x, 1.75, z); o.pon(bola(.17), MIEL, x, 3.48, z, 0, 0, 0, 1); }
      for (let s = 0; s < 2; s++) { const a = V(P[s][0], 3.35, P[s][1]), b = V(P[s + 1][0], 3.35, P[s + 1][1]), c = new T.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).setY(2.45), b); o.pon(new T.TubeGeometry(c, 18, .025, 5), TINTA); for (let i = 0; i < 4; i++) { const q = c.getPoint((i + .7) / 4.4); o.pon(bola(.27, 1, 1.12, 1), cs[s * 4 + i], q.x, q.y - .34, q.z, 0, 0, 0, .8); o.pon(cil(.12, .12, .07, 12), TINTA, q.x, q.y - .04, q.z); o.pon(cil(.1, .1, .06, 12), TINTA, q.x, q.y - .65, q.z); } }
      return junta(o.malla());
    },
    fuente() {
      const o = obra(); o.pon(torno([[0, 0], [2.05, 0], [2.15, .12], [2.15, .55], [2.02, .68], [1.8, .68], [1.75, .56], [1.75, .4], [0, .4]], 40), CREMA); o.pon(torno([[2.16, .22], [2.2, .24], [2.2, .4], [2.16, .42]], 40), CORAL); o.pon(torno([[0, 0], [.34, 0], [.26, .4], [.24, .9], [.4, 1.05], [0, 1.05]]), HUESO, 0, .5, 0); o.pon(torno([[0, 0], [.5, .02], [1, .24], [1.05, .36], [.95, .38], [.86, .3], [0, .22]], 36), CREMA, 0, 1.45, 0); o.pon(bola(.3), MIEL, 0, 2.25, 0, 0, 0, 0, .7); o.pon(cil(.12, .2, .4), HUESO, 0, 1.92, 0);
      const g = junta(o.malla(), liquida(cil(1.76, 1.76, .06, 40), 0, .52, 0), liquida(cil(.86, .8, .05, 32), 0, 1.74, 0)), ch = new T.Group(); for (let i = 0; i < 7; i++) { const a = i * .8976, u = (r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r); ch.add(liquida(tubo([u(.92, 1.78), u(1.4, 1.8), u(1.45, .55)], .055, 12), 0, 0, 0)); } g.add(ch); g.userData.tic = (t) => { ch.rotation.y = t * .25; ch.scale.y = 1 + Math.sin(t * 3.1) * .025; }; return g;
    },
    telescopio() {
      const o = obra(), t = new T.Matrix4().compose(V(0, 2.05, 0), new T.Quaternion().setFromEuler(new T.Euler(-.55, 1.15, 0, 'YXZ')), V(1, 1, 1)), en = (geo, c, z, emi = 0) => o.con(geo, c, t.clone().multiply(new T.Matrix4().makeRotationX(1.5708).setPosition(0, 0, z)), emi);
      o.pon(torno([[0, 0], [1.3, 0], [1.36, .1], [1.36, .26], [1.24, .36], [0, .36]], 36), CREMA); o.pon(torno([[1.37, .1], [1.4, .12], [1.4, .22], [1.37, .24]], 36), MENTA); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .5; o.pon(tubo([V(Math.cos(a) * .72, .34, Math.sin(a) * .72), V(Math.cos(a) * .1, 1.95, Math.sin(a) * .1)], .08, 2), MADERA); }
      en(cil(.36, .36, 1.7, 24), CORAL, .3); en(cil(.44, .44, .34, 24), CREMA, 1.22); en(cil(.37, .37, .05, 24), '#8fe9f7', 1.4, .8); en(cil(.28, .28, .5, 20), TINTA, -.75); en(cil(.17, .17, .3, 16), MIEL, -1.1); o.pon(bola(.24), TINTA, 0, 1.95, 0); return junta(o.malla());
    },
    columpio() {
      const o = obra(), a = obra(); for (const s of [-1, 1]) for (const z of [-1, 1]) o.pon(tubo([V(s * 1.75, 0, z * .85), V(s * 1.62, 1.5, z * .42), V(s * 1.5, 2.9, 0), V(s * 1.5, 2.95, 0)], .1, 14), MADERA); o.pon(cil(.11, .11, 3.5), MADERA, 0, 2.9, 0, 0, 0, 1.5708); for (const s of [-1, 1]) o.pon(bola(.2), MIEL, s * 1.75, 2.9, 0);
      for (const s of [-1, 1]) a.pon(tubo([V(s * .72, 0, 0), V(s * .72, -2, 0)], .03, 2), TINTA); a.pon(caja(1.75, .16, .7, .07), CORAL, 0, -2.05, 0); a.pon(caja(1.75, .62, .13, .06), CORAL, 0, -1.68, -.36, -.18); for (const s of [-.55, 0, .55]) a.pon(bola(.2, 1.3, .8, 1), s ? CREMA : MIEL, s, -1.86, 0); const m = a.malla(); m.position.y = 2.88; const g = junta(o.malla(), m); g.userData.tic = (t) => { m.rotation.x = Math.sin(t * 1.5) * .2; }; return g;
    },
    hoguera() {
      const o = obra(), f = obra(); for (let i = 0; i < 9; i++) { const a = i * .698; o.pon(bola(.27, 1.15, .8, 1), i % 3 ? PIEDRA : '#8d84a0', Math.cos(a) * .92, .16, Math.sin(a) * .92, 0, a, 0); } for (let i = 0; i < 4; i++) { const a = i * .785 + .2; o.pon(tubo([V(Math.cos(a) * .62, .12, Math.sin(a) * .62), V(-Math.cos(a) * .3, .62, -Math.sin(a) * .3)], .1, 2), i % 2 ? MADERA : '#a86f48'); }
      for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .6; o.pon(cil(.27, .27, 1.7, 14), MADERA, Math.cos(a) * 2.1, .27, Math.sin(a) * 2.1, 1.5708, 0, a); }
      f.pon(new T.ConeGeometry(.5, 1.35, 12), CORAL, 0, .68, 0, 0, 0, 0, 1.5); f.pon(new T.ConeGeometry(.33, 1.05, 12), MIEL, .06, .58, .05, 0, 0, 0, 2); f.pon(new T.ConeGeometry(.26, .8, 10), CORAL, -.27, .42, .12, 0, 0, .25, 1.5); f.pon(new T.ConeGeometry(.24, .7, 10), CORAL, .28, .38, -.12, 0, 0, -.3, 1.5); const m = f.malla(); m.castShadow = false; m.position.y = .15; const g = junta(o.malla(), m); g.userData.tic = (t) => { const k = Math.sin(t * 7.3) * .5 + Math.sin(t * 11.9) * .5; m.scale.set(1 - k * .06, 1 + k * .13, 1 - k * .06); m.rotation.y = t * .9; }; return g;
    },
    molinillos() {
      const o = obra(), g = new T.Group(), giran = []; [[-1.5, .2, 1.9, CORAL, MIEL], [-.7, -.6, 2.5, MENTA, CREMA], [.1, .4, 2.1, ROSA, MIEL], [.9, -.4, 2.8, CIELO, CREMA], [1.6, .3, 2, LILA, MIEL]].forEach(([x, z, h, c, d], k) => {
        o.pon(cil(.045, .055, h, 10), CREMA, x, h / 2, z); o.pon(bola(.16, 1, .5, 1), VERDE, x, .05, z); const a = obra(); for (let i = 0; i < 4; i++) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(.62, .06); s.quadraticCurveTo(.5, .44, .12, .5); s.closePath(); const p = new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }).rotateY(.32); a.pon(p, i % 2 ? d : c, 0, 0, 0, 0, 0, i * 1.5708); } a.pon(bola(.1), MIEL, 0, 0, .06); const m = a.malla(); m.position.set(x, h, z + .1); g.add(m); giran.push([m, 1.6 + k * .35]); });
      g.add(o.malla()); g.userData.tic = (t) => { for (const [m, v] of giran) m.rotation.z = -t * v; }; return g;
    },
    picnic() {
      const o = obra(); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) o.pon(caja(.62, .06, .62, .025), (i + j) % 2 ? CORAL : CREMA, (i - 2) * .6, .05, (j - 1.5) * .6 + .3);
      o.pon(cil(.07, .07, 3.1, 12), CREMA, -1.5, 1.55, -.7, 0, 0, -.08); for (let i = 0; i < 8; i++) o.pon(new T.ConeGeometry(1.55, .72, 4, 1, true, i * .7854, .7854), i % 2 ? MENTA : CREMA, -1.38, 3, -.7, 0, 0, -.08); o.pon(bola(.12), MIEL, -1.35, 3.42, -.7);
      o.pon(torno([[0, 0], [.36, 0], [.45, .4], [.4, .42], [0, .36]], 18), MADERA, .75, .08, .1); o.pon(aro(.34, .035, 20), '#a86f48', .75, .5, .1); for (const [x, z, c] of [[.68, .05, CORAL], [.86, .16, MIEL], [.72, .22, VERDE]]) o.pon(bola(.14), c, x, .56, z); for (const [x, z, c] of [[-.5, .9, CIELO], [.2, 1.1, ROSA]]) { o.pon(cil(.12, .1, .2, 14), c, x, .18, z); } o.pon(cil(.32, .3, .05, 22), CREMA, -.35, .11, .3); o.pon(bola(.2, 1, .55, 1), '#e8a25e', -.35, .18, .3); o.pon(bola(.42, 1.25, .5, .9), LILA, 1.05, .22, 1.05, 0, .5, 0); return junta(o.malla());
    },
    globo() {
      const o = obra(), P = [[.32, 0], [.7, .45], [1.25, 1.1], [1.6, 1.9], [1.62, 2.55], [1.35, 3.2], [.8, 3.65], [.02, 3.8]], cs = [CORAL, CREMA, MIEL, CREMA]; for (let i = 0; i < 12; i++) o.pon(new T.LatheGeometry(P.map(([x, y]) => new T.Vector2(x, y)), 3, i * .5236, .5236), cs[i % 4], 0, 2.1, 0, 0, 0, 0, .18); o.pon(aro(.34, .06, 24), TINTA, 0, 2.1, 0, 1.5708);
      for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; o.pon(tubo([V(Math.cos(a) * .38, 1.25, Math.sin(a) * .38), V(Math.cos(a) * .32, 2.1, Math.sin(a) * .32)], .022, 2), TINTA); } o.pon(caja(.8, .6, .8, .12), MADERA, 0, .95, 0); o.pon(caja(.9, .14, .9, .06), '#a86f48', 0, 1.24, 0); o.pon(bola(.13), MIEL, 0, 1.72, 0, 0, 0, 0, 2); for (const s of [-1, 1]) o.pon(bola(.15, 1, 1.15, 1), HUESO, s * .5, .92, .2);
      const m = o.malla(), b = obra(); b.pon(cil(.5, .6, .14, 20), PIEDRA, 0, .07, 0); b.pon(tubo([V(0, .1, 0), V(0, .75, 0)], .02, 2), TINTA); const g = junta(m, b.malla()); g.userData.tic = (t) => { m.position.y = .14 + Math.sin(t * .9) * .12; m.rotation.z = Math.sin(t * .6) * .035; }; return g;
    },
    estatua() {
      const o = obra(), D = '#d99e35'; o.pon(torno([[0, 0], [1.05, 0], [1.05, .22], [.85, .3], [.8, 1], [.95, 1.1], [.95, 1.25], [0, 1.25]], 6), CREMA); o.pon(caja(.8, .3, .05, .03), CORAL, 0, .65, .7);
      o.pon(new T.CapsuleGeometry(.42, .55, 6, 18), ORO, 0, 2.35, 0); o.pon(bola(.44), ORO, 0, 3.25, 0); o.pon(bola(.33, 1, .82, .6), D, 0, 3.27, .31); o.pon(caja(.68, .85, .3, .1), D, 0, 2.42, -.42); for (const s of [-1, 1]) { o.pon(new T.CapsuleGeometry(.17, .5, 5, 12), ORO, s * .2, 1.6, 0); o.pon(bola(.2, 1, .65, 1.4), D, s * .2, 1.32, .08); }
      o.pon(new T.CapsuleGeometry(.14, .62, 5, 12), ORO, -.6, 2.3, .06, 0, 0, -.35); o.pon(new T.CapsuleGeometry(.14, .75, 5, 12), ORO, .62, 3, .04, 0, 0, -.42); const e = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * .6283 + 1.5708, r = i % 2 ? .17 : .38; i ? e.lineTo(Math.cos(a) * r, Math.sin(a) * r) : e.moveTo(Math.cos(a) * r, Math.sin(a) * r); } e.closePath(); o.pon(new T.ExtrudeGeometry(e, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), MIEL, .86, 3.78, 0, 0, 0, -.2, 1.2); return junta(o.malla());
    },
    estanque() {
      const o = obra(); for (let i = 0; i < 17; i++) { const a = i * .3696, r = 1.95 + Math.sin(a * 3) * .16; o.pon(bola(.27 + (i * 7 % 3) * .05, 1.2, .72, 1), i % 4 ? PIEDRA : '#8d84a0', Math.cos(a) * r * 1.2, .1, Math.sin(a) * r, 0, a, 0); }
      for (const [x, z, r] of [[-.9, .5, .42], [.6, -.7, .36], [1.2, .4, .3]]) { o.pon(new T.CylinderGeometry(r, r, .04, 20, 1, false, .4, 5.6), VERDE, x, .22, z); } o.pon(bola(.15, 1, .8, 1), ROSA, -.9, .32, .5); o.pon(bola(.08), MIEL, -.9, .42, .5); for (let i = 0; i < 5; i++) { const x = -1.9 + i * .16, h = 1.1 + (i * 3 % 4) * .18; o.pon(tubo([V(x, 0, -1.1 + i % 2 * .2), V(x + .06, h, -1.15 + i % 2 * .2)], .03, 2), VERDE); o.pon(new T.CapsuleGeometry(.075, .24, 4, 10), '#8a5a4c', x + .06, h + .1, -1.15 + i % 2 * .2); }
      const p = obra(); p.pon(bola(.34, 1.25, .75, 1), MIEL, 0, .2, 0); p.pon(bola(.21), MIEL, .32, .52, 0); p.pon(new T.ConeGeometry(.08, .2, 8), CORAL, .57, .5, 0, 0, 0, -1.5708); for (const s of [-1, 1]) p.pon(bola(.03), TINTA, .46, .59, s * .13); p.pon(bola(.16, 1, .6, .7), ORO, -.42, .28, 0); const m = p.malla(); m.position.y = .12; const g = junta(o.malla(), liquida(cil(1.95, 1.95, .12, 40).scale(1.2, 1, 1), 0, .14, 0), m); g.userData.tic = (t) => { const a = t * .3; m.position.set(Math.cos(a) * .85, .14 + Math.sin(t * 2) * .02, Math.sin(a) * .7); m.rotation.y = -a - 1.5708; }; return g;
    },
    tiovivo() {
      const b = obra(), o = obra(), cs = [CORAL, MENTA, MIEL, ROSA, CIELO, LILA]; b.pon(torno([[0, 0], [2.3, 0], [2.36, .12], [2.3, .3], [0, .34]], 40), CREMA); b.pon(aro(2.34, .06, 44), CORAL, 0, .16, 0, 1.5708); for (let i = 0; i < 14; i++) { const a = i * .4488; b.pon(bola(.08), MIEL, Math.cos(a) * 2.32, .3, Math.sin(a) * 2.32, 0, 0, 0, 1.4); }
      o.pon(cil(.34, .4, 2.6, 20), CREMA, 0, 1.6, 0); for (let i = 0; i < 12; i++) o.pon(new T.ConeGeometry(2.3, .95, 3, 1, true, i * .5236, .5236), i % 2 ? CREMA : CORAL, 0, 3.4, 0); o.pon(cil(2.28, 2.28, .16, 36), MIEL, 0, 2.88, 0); o.pon(bola(.2), MIEL, 0, 3.95, 0, 0, 0, 0, 1); for (let i = 0; i < 12; i++) { const a = i * .5236; o.pon(bola(.08), CREMA, Math.cos(a) * 2.26, 2.76, Math.sin(a) * 2.26, 0, 0, 0, 1.6); }
      for (let i = 0; i < 6; i++) { const a = i * 1.0472, x = Math.cos(a) * 1.55, z = Math.sin(a) * 1.55, y = 1.15 + (i % 2) * .4; o.pon(cil(.04, .04, 2.5, 8), ORO, x, 1.6, z); const m = new T.Matrix4().makeRotationY(-a).setPosition(x, y, z); o.con(new T.CapsuleGeometry(.24, .5, 6, 14).rotateX(1.5708), cs[i], m); o.con(new T.ConeGeometry(.24, .35, 14).rotateX(1.5708).translate(0, 0, .62), CREMA, m); o.con(bola(.15, 1, .8, 1.2).translate(0, .2, .1), '#bff1ff', m, .3); for (const s of [-1, 1]) o.con(caja(.3, .06, .28, .025).translate(s * .3, -.08, -.28), cs[(i + 2) % 6], m); }
      const m = o.malla(), g = junta(b.malla(), m); m.position.y = .05; g.userData.tic = (t) => { m.rotation.y = t * .45; }; return g;
    },
    noria() {
      const b = obra(), r = obra(), cs = [CORAL, MIEL, MENTA, ROSA, CIELO, LILA, CORAL, MIEL], Y = 2.75, R = 2.15; for (const z of [-.62, .62]) { for (const s of [-1, 1]) b.pon(tubo([V(s * 1.35, 0, z * 1.35), V(0, Y, z)], .1, 2), CREMA); b.pon(bola(.24), MIEL, 0, Y, z * 1.12, 0, 0, 0, .8); } b.pon(caja(3.4, .18, 2.3, .08), HUESO, 0, .09, 0);
      r.pon(cil(.14, .14, 1.3, 14), TINTA, 0, 0, 0, 1.5708); for (const z of [-.4, .4]) { r.pon(aro(R, .065, 48), CREMA, 0, 0, z); r.pon(aro(R * .55, .035, 36), CORAL, 0, 0, z); for (let i = 0; i < 8; i++) r.pon(tubo([V(0, 0, z), V(Math.cos(i * .7854) * R, Math.sin(i * .7854) * R, z)], .035, 2), CREMA); } for (let i = 0; i < 8; i++) { const a = i * .7854 + .3927; for (const z of [-.42, .42]) r.pon(bola(.075), MIEL, Math.cos(a) * R, Math.sin(a) * R, z, 0, 0, 0, 1.8); }
      for (let i = 0; i < 8; i++) { const a = i * .7854; r.pon(cil(.045, .045, .95, 8), TINTA, Math.cos(a) * R, Math.sin(a) * R, 0, 1.5708); r.pon(bola(.34), cs[i], Math.cos(a) * R, Math.sin(a) * R, 0); r.pon(aro(.34, .05, 20), CREMA, Math.cos(a) * R, Math.sin(a) * R, 0); } const m = r.malla(); m.position.y = Y; const g = junta(b.malla(), m); g.userData.tic = (t) => { m.rotation.z = t * .22; }; return g;
    },
  };
  // Las reliquias comparten piezas y material con los adornos: `reliquia-puerta`, por ejemplo
  const antigua = creaReliquias(T, { obra, junta, cil, bola, torno, aro, caja, tubo });
  return { uL, faro: creaFaro(T, { obra, junta, cil, bola, torno, aro, caja, tubo }), haz: (id) => (id.startsWith('reliquia-') ? antigua(id.slice(9)) : (HAZ[id]?.() ?? new T.Group())) };
}
