// Vecinos: una sola malla con piel sobre un esqueleto de 15 huesos y clips de animación mezclados.
// Medidas en «metros» de base. Miran hacia +Z.
export function creaPersonas(T) {
  const g1 = (x, c, a) => { let d = Math.abs(x - c); d = Math.min(d, 1 - d); return Math.exp(-(d * d) / (a * a)); }, sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, PI2 = Math.PI * 2;
  const HUESOS = [['raiz', null, 0, 1, 0], ['vientre', 'raiz', 0, 1.1, 0], ['pecho', 'vientre', 0, 1.32, 0], ['cabeza', 'pecho', 0, 1.62, 0], ...['L', 'R'].flatMap((l) => { const s = l === 'L' ? 1 : -1; return [['brazo' + l, 'pecho', s * .238, 1.5, 0], ['codo' + l, 'brazo' + l, s * .263, 1.21, 0], ['muslo' + l, 'raiz', s * .115, .98, 0], ['rodilla' + l, 'muslo' + l, s * .115, .54, 0], ['pie' + l, 'rodilla' + l, s * .115, .1, 0]]; })];
  const ID = Object.fromEntries(HUESOS.map((h, i) => [h[0], i])), POS = Object.fromEntries(HUESOS.map((h) => [h[0], h.slice(2)]));

  /** Traje inspirado en el astronauta de Poly by Google (CC BY 3.0, poly.pizza/m/dLHpzNdygsg), remodelado con superficies suaves.
      `casco: false` deja ver la cabeza: solo silueta y pelo, sin rasgos. */
  function malla({ piel, pelo, corte, tono, casco }) {
    const TELA = '#f8f4ec', PLACA = '#ffffff', TUBO = '#b9c1d0', GOMA = '#41384f', VISOR = '#241c33', P = [], K = [], SI = [], SW = [], X = [], B0 = [], c = new T.Color(); let brillo = 0;
    const v = (x, y, z, col, w) => { P.push(x, y, z); B0.push(brillo); c.set(col); K.push(c.r, c.g, c.b); const q = w.filter((a) => a[1] > .001); while (q.length < 4) q.push(['raiz', 0]); SI.push(...q.map((a) => ID[a[0]])); SW.push(...q.map((a) => a[1])); return P.length / 3 - 1; };
    // Anillos con esquinas más o menos cuadradas: `e` 2 es un óvalo y 5 casi una caja
    const sup = (a, e) => { const co = Math.cos(a), si = Math.sin(a), k = 2 / e; return [Math.sign(co) * Math.abs(co) ** k, Math.sign(si) * Math.abs(si) ** k]; };
    const cose = (ant, f, n, inv) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; inv ? X.push(ant[i], f[j], f[i], ant[i], ant[j], f[j]) : X.push(ant[i], f[i], f[j], ant[i], f[j], ant[j]); } };
    /** Tubo vertical: anillos [x, y, z, rx, rz, color, huesos, e] de abajo arriba */
    const tubo = (an, n = 12) => { let ant = null; if (an[0][1] > an[an.length - 1][1]) an = an.slice().reverse(); for (const [x, y, z, rx, rz, col, w, e = 2.3] of an) { const f = []; for (let i = 0; i < n; i++) { const [u, q] = sup((i + .5) / n * PI2, e); f.push(v(x + u * rx, y, z + q * rz, col, w)); } if (ant) cose(ant, f, n); ant = f; } };
    /** Cuerpo de revolución mirando al frente: anillos [z, rx, ry, color, y, brillo]. Sirve para que casco, marco y visera sean una sola superficie sin cortes */
    const frente = (an, w, n = 28, x0 = 0) => { let ant = null; for (const [z, rx, ry, col, y, br = 0] of an) { brillo = br; const f = []; for (let i = 0; i < n; i++) { const [u, q] = sup((i + .5) / n * PI2, 2.35); f.push(v(x0 + u * rx, y + q * ry, z, col, w)); } if (ant) cose(ant, f, n, true); ant = f; } brillo = 0; };
    const bola = (x, y, z, rx, ry, rz, col, h, a1 = Math.PI, n = 12, m = 7) => tubo(Array.from({ length: m + 1 }, (_, k) => { const a = a1 * (1 - k / m), q = Math.max(.001, Math.sin(a)); return [x, y + Math.cos(a) * ry, z, rx * q, rz * q, col, [[h, 1]], 2]; }), n);
    /** Caja de cantos redondos */
    const caja = (x, y, z, hx, hy, hz, r, col, w, n = 12, e = 6) => { const L = []; for (const l of [-1, 1]) for (let k = 0; k <= 2; k++) { const a = (l < 0 ? k : 2 - k) / 2 * 1.5708, q = r * (1 - Math.sin(a)); L.push([x, y + l * (hy - r * (1 - Math.cos(a))), z, hx - q, hz - q, col, w, e]); } tubo([[x, y - hy, z, .001, .001, col, w, e], ...L, [x, y + hy, z, .001, .001, col, w, e]], n); };
    const cable = (pts, r, col, w) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))), 12, r, 5), o = P.length / 3, q = g.attributes.position; for (let i = 0; i < q.count; i++) v(q.getX(i), q.getY(i), q.getZ(i), col, w); for (const i of g.index.array) X.push(i + o); g.dispose(); };
    const mez = (a, b, y, k, r = .07) => { const t = sm(k - r, k + r, y); return [[a, 1 - t], [b, t]]; }, ra = [['raiz', 1]], pe = [['pecho', 1]], ca = [['cabeza', 1]];

    // Tronco: mono holgado, un poco cuadrado, que se recoge en el cuello
    tubo([[0, .8, 0, .02, .02, TELA, ra], [0, .84, 0, .15, .12, TELA, ra], [0, .93, 0, .235, .18, TELA, ra, 2.6], [0, 1.03, 0, .262, .2, TELA, [['raiz', .85], ['vientre', .15]], 2.7], [0, 1.15, 0, .27, .205, TELA, [['raiz', .45], ['vientre', .55]], 2.7], [0, 1.28, 0, .272, .203, TELA, mez('vientre', 'pecho', 1.28, 1.28), 2.7], [0, 1.4, 0, .268, .195, TELA, pe, 2.6], [0, 1.49, 0, .245, .175, TELA, pe], [0, 1.555, 0, .195, .15, TELA, pe], [0, 1.6, 0, .15, .135, TELA, pe], [0, 1.62, 0, .02, .02, TELA, pe]], 18);
    tubo([[0, 1.565, 0, .1, .1, tono, pe], [0, 1.57, 0, .185, .165, tono, pe], [0, 1.59, 0, .2, .18, tono, pe], [0, 1.62, 0, .2, .18, tono, pe], [0, 1.64, 0, .185, .165, tono, pe], [0, 1.645, 0, .1, .1, tono, pe]], 18);
    // Peto y mangueras hasta la mochila
    caja(0, 1.385, .2, .13, .082, .045, .022, PLACA, pe); for (const x of [-.07, .07]) frente([[.24, .026, .026, tono, 1.395], [.258, .026, .026, tono, 1.395], [.264, .018, .018, tono, 1.395], [.265, .001, .001, tono, 1.395]], pe, 10, x);
    for (const l of [-1, 1]) { cable([[l * .11, 1.43, .2], [l * .19, 1.5, .19], [l * .235, 1.535, .07], [l * .2, 1.5, -.2]], .02, TUBO, pe); cable([[l * .08, 1.32, .215], [l * .1, 1.2, .26], [l * .235, 1.13, .19], [l * .285, 1.16, 0], [l * .22, 1.2, -.2]], .02, TUBO, [['pecho', .55], ['vientre', .45]]); }
    // Mochila: el gran bloque cuadrado del modelo, con dos bandas oscuras y un piloto
    caja(0, 1.395, -.315, .275, .345, .135, .055, TELA, pe, 20); for (const y of [1.6, 1.19]) caja(0, y, -.452, .185, .042, .02, .012, GOMA, pe); caja(.12, 1.44, -.45, .035, .035, .015, .01, tono, pe, 12);

    if (casco) {
      // Casco: cáscara, marco y visera en una sola superficie girada hacia delante
      const y = 1.875, q = (z, r, col, br, dy = 0) => [z, r * 1.05, r, col, y + dy, br], L = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * 1.92; L.push(q(-.02 - .275 * Math.cos(a), Math.max(.001, .275 * Math.sin(a)), TELA)); }
      frente([...L, q(.105, .262, TELA), q(.106, .262, PLACA), q(.125, .272, PLACA), q(.155, .268, PLACA), q(.17, .25, PLACA), q(.168, .226, PLACA), q(.15, .216, PLACA), q(.149, .216, VISOR, 1), q(.185, .203, VISOR, 1), q(.218, .17, VISOR, 1), q(.24, .12, VISOR, 1), q(.251, .06, VISOR, 1), q(.254, .001, VISOR, 1)], ca);
      for (const l of [-1, 1]) { const g = new T.CylinderGeometry(.062, .07, .05, 14).rotateZ(-l * 1.5708).translate(l * .285, y, -.02), o = P.length / 3, w = g.attributes.position; for (let i = 0; i < w.count; i++) v(w.getX(i), w.getY(i), w.getZ(i), tono, ca); for (const i of g.index.array) X.push(i + o); }
    } else {
      // Cabeza sin rasgos: óvalo y pelo
      tubo([[0, 1.6, 0, .075, .075, piel, [['pecho', .5], ['cabeza', .5]]], [0, 1.74, .005, .07, .072, piel, ca]], 14); bola(0, 1.865, .012, .17, .2, .178, piel, 'cabeza', Math.PI, 18, 11);
      bola(0, 1.9, -.02, .19, .19, .19, pelo, 'cabeza', 1.5, 18, 7); bola(0, 1.87, -.055, .182, .185, .155, pelo, 'cabeza', 2.25, 18, 8);
      if (corte === 0) bola(.03, 2.035, .06, .15, .065, .12, pelo, 'cabeza'); if (corte === 1) { bola(0, 2.12, -.07, .09, .085, .09, pelo, 'cabeza'); bola(0, 2.03, .05, .15, .05, .12, pelo, 'cabeza'); } if (corte === 2) { bola(0, 1.78, -.085, .2, .2, .12, pelo, 'cabeza'); bola(0, 2.03, .04, .16, .055, .13, pelo, 'cabeza'); } if (corte === 3) { for (const l of [-1, 1]) bola(l * .15, 2.03, -.06, .078, .078, .078, pelo, 'cabeza'); }
    }
    for (const l of ['L', 'R']) { const s = l === 'L' ? 1 : -1, B = 'brazo' + l, C = 'codo' + l, M = 'muslo' + l, R = 'rodilla' + l, F = 'pie' + l, ax = (y) => s * (.247 + (1.5 - y) * .11);
      // Manga ancha con una banda, puño y manopla
      tubo([[1.59, .004], [1.58, .05], [1.55, .085], [1.49, .1], [1.4, .1], [1.3, .096], [1.21, .094], [1.12, .092], [1.04, .088], [.99, .078], [.985, .02]].map(([y, r]) => [ax(y), y, 0, r, r * 1.04, TELA, y > 1.45 ? [[B, .75], ['pecho', .25]] : mez(C, B, y, 1.21, .09)])); tubo([[1.255, .09], [1.257, .104], [1.3, .106], [1.302, .09]].map(([y, r]) => [ax(y), y, 0, r, r * 1.04, tono, mez(C, B, y, 1.21, .09)]));
      tubo([[1.0, .05], [.998, .084], [.96, .086], [.955, .05]].map(([y, r]) => [ax(y), y, 0, r, r, GOMA, [[C, 1]]])); bola(ax(.9), .885, .012, .06, .09, .072, GOMA, C); bola(ax(.9) - s * .022, .905, .072, .026, .05, .03, GOMA, C, Math.PI, 8, 5);
      // Pernera holgada que se frunce sobre la bota, con su banda, y suela oscura
      const x = s * .13, pi = [[1.05, .03], [1.03, .09], [.97, .122], [.88, .132], [.75, .128], [.62, .122], [.54, .122], [.45, .128], [.36, .132], [.29, .125], [.255, .1], [.25, .03]]; tubo(pi.map(([y, r]) => [x, y, 0, r, r * 1.08, TELA, y > .93 ? [[M, .55], ['raiz', .45]] : mez(R, M, y, .54, .11)]), 14); tubo([[.695, .12], [.697, .134], [.73, .135], [.732, .12]].map(([y, r]) => [x, y, 0, r, r * 1.08, tono, [[M, 1]]]), 14);
      tubo([[.3, .03], [.295, .086], [.24, .09], [.2, .098], [.1, .098], [.06, .09]].map(([y, r]) => [x, y, -.005, r, r * 1.08, PLACA, y < .16 ? mez(F, R, y, .11, .04) : [[R, 1]]]), 14); tubo([[x, .035, .05, .105, .18, PLACA, [[F, 1]], 2.6], [x, .085, .05, .108, .18, PLACA, [[F, 1]], 2.6], [x, .125, .035, .1, .15, PLACA, [[F, 1]], 2.5], [x, .155, .01, .075, .1, PLACA, [[F, 1]]], [x, .165, 0, .01, .01, PLACA, [[F, 1]]]], 16); tubo([[x, 0, .05, .001, .001, GOMA, [[F, 1]], 2.6], [x, 0, .05, .112, .19, GOMA, [[F, 1]], 2.6], [x, .038, .05, .115, .194, GOMA, [[F, 1]], 2.6], [x, .042, .05, .09, .16, GOMA, [[F, 1]], 2.6]], 16); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setAttribute('brillo', new T.Float32BufferAttribute(B0, 1)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4)); g.setIndex(X); g.computeVertexNormals(); return g;
  }

  // ---- Clips. Cada pose devuelve ángulos por hueso; la cadera baja lo justo para que el pie toque el suelo
  const L1 = .44, L2 = .44;
  const apoya = (p) => { let y = 1; const h = ['L', 'R'].map((l) => .02 + L1 * Math.cos(p['muslo' + l][0]) + L2 * Math.cos(p['muslo' + l][0] + p['rodilla' + l][0]) + .1); y = Math.max(...h); p.y = y - 1; return p; };
  const paso = (amp, bote, brazo, codo, incl) => (t) => { const p = { raiz: [0, -.09 * Math.cos(PI2 * t) * bote, .035 * Math.sin(PI2 * t)], vientre: [incl, .07 * Math.cos(PI2 * t) * bote, -.03 * Math.sin(PI2 * t)], pecho: [incl * .4, .11 * Math.cos(PI2 * t) * bote, 0], cabeza: [-incl * 1.2, -.08 * Math.cos(PI2 * t) * bote, 0] };
    ['L', 'R'].forEach((l, i) => { const f = (t + i * .5) % 1, s = i ? -1 : 1, m = -amp * (Math.cos(PI2 * f) + .12), r = .07 + .17 * g1(f, .13, .1) + (.62 + amp) * g1(f, .73, .145), pl = sm(.04, .14, f) * (1 - sm(.38, .5, f)); p['muslo' + l] = [m, 0, 0]; p['rodilla' + l] = [r, 0, 0]; p['pie' + l] = [pl * -(m + r) + (1 - pl) * (.42 * g1(f, .58, .09) - .2 * g1(f, .98, .09)), 0, 0]; const b = Math.cos(PI2 * f); p['brazo' + l] = [brazo * b + .05, 0, s * .07]; p['codo' + l] = [-codo - .22 * Math.max(0, -b), 0, 0]; }); return apoya(p); };
  const quieta = (t, o = {}) => { const a = Math.sin(PI2 * t), b = Math.sin(PI2 * t * 2); return apoya({ raiz: [0, .04 * a, .02 * a], vientre: [.01 + .008 * b, 0, -.02 * a], pecho: [.018 * b, .03 * a, 0], cabeza: [-.02 * b, .32 * Math.sin(PI2 * t + .8), .03 * a], musloL: [-.03, 0, .035], rodillaL: [.06, 0, 0], pieL: [-.03, 0, -.03], musloR: [.02, 0, -.035], rodillaR: [.03, 0, 0], pieR: [-.05, 0, .03], brazoL: [.03 * b, 0, .09], codoL: [-.2, 0, 0], brazoR: [-.03 * b, 0, -.09], codoR: [-.2, 0, 0], ...o }); };
  const saluda = (t) => { const s = sm(0, .16, t) * (1 - sm(.84, 1, t)), w = Math.sin(PI2 * t * 5); return quieta(t, { brazoR: [-.25 * s, 0, -.09 - 2.45 * s], codoR: [-.2 * (1 - s), 0, (-.45 + .38 * w) * s], cabeza: [-.05 * s, 0, .09 * s], pecho: [0, 0, .05 * s] }); };
  const trabaja = (t) => { const g = .5 - .5 * Math.cos(PI2 * t * 2); return apoya({ ...quieta(t), vientre: [.32 + .06 * g, 0, 0], pecho: [.2, .05 * Math.sin(PI2 * t), 0], cabeza: [.1, 0, 0], musloL: [-.42, 0, .05], rodillaL: [.7, 0, 0], pieL: [-.28, 0, 0], musloR: [-.3, 0, -.05], rodillaR: [.58, 0, 0], pieR: [-.28, 0, 0], brazoL: [-1 - .15 * g, 0, -.12], codoL: [-.55 + .3 * g, 0, 0], brazoR: [-1.12 + .3 * g, 0, .12], codoR: [-.5 - .35 * g, 0, 0] }); };
  function clip(n, dur, pose, N = 24) { const ts = Array.from({ length: N + 1 }, (_, i) => i / N * dur), ps = ts.map((t) => pose(t / dur)), q = new T.Quaternion(), e = new T.Euler(), pistas = HUESOS.map(([h]) => new T.QuaternionKeyframeTrack(h + '.quaternion', ts, ps.flatMap((p) => q.setFromEuler(e.set(...(p[h] || [0, 0, 0]))).toArray()))); pistas.push(new T.VectorKeyframeTrack('raiz.position', ts, ps.flatMap((p) => [0, 1 + p.y, 0]))); return new T.AnimationClip(n, dur, pistas); }
  // ZANCADA: metros por ciclo; la velocidad sale de aquí para que los pies no patinen
  const ZANCADA = { anda: 1.52, corre: 2.5 }, DUR = { anda: 1.12, corre: .72 }, CLIPS = [clip('anda', DUR.anda, paso(.43, 1, .42, .2, .04)), clip('corre', DUR.corre, paso(.68, 1.5, .75, 1.15, .16)), clip('quieta', 5, quieta, 40), clip('saluda', 3, saluda, 60), clip('trabaja', 2.4, trabaja, 40)];
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
  // La visera refleja el cielo: borde claro y un destello fijo arriba a la izquierda
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float brillo;varying float vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=brillo;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,vB);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vB>.5){vec3 q=normalize(vViewPosition);float f=1.-max(dot(normal,q),0.);totalEmissiveRadiance+=mix(vec3(.03,.07,.16),vec3(.45,.75,.95),smoothstep(.2,1.,f))*.55+vec3(1.)*smoothstep(.93,.985,dot(normal,normalize(q+vec3(-.45,.55,0.))))*.8+vec3(.3,.45,.6)*smoothstep(.1,.9,normal.y)*.5;}'); };
  const PIEL = ['#f3c9a5', '#c98d63', '#8a5a40', '#f7d8bd', '#a86f4c', '#e3ad82'], PELO = ['#33262b', '#8f4b2c', '#dba94f', '#5a3b31', '#c2553a', '#2a2a38', '#a9a4ad'], ROPA = ['#ff7d5c', '#3dbdb6', '#ffc23d', '#e7699a', '#6d9be8', '#7fc77c'], cache = new Map();
  return {
    velocidad: (c) => ZANCADA[c] / DUR[c],
    crea(i) {
      const k = i % 14; if (!cache.has(k)) cache.set(k, malla({ piel: PIEL[k * 5 % 6], pelo: PELO[k * 3 % 7], corte: (k >> 2) % 4, tono: ROPA[k % 6], casco: k % 4 !== 3 }));
      const hs = HUESOS.map(([n]) => { const b = new T.Bone(); b.name = n; return b; }); HUESOS.forEach(([n, p, x, y, z], j) => { const o = p ? POS[p] : [0, 0, 0]; hs[j].position.set(x - o[0], y - o[1], z - o[2]); if (p) hs[ID[p]].add(hs[j]); });
      const m = new T.SkinnedMesh(cache.get(k), mat); m.add(hs[0]); m.bind(new T.Skeleton(hs)); m.frustumCulled = false; const mx = new T.AnimationMixer(m), ac = Object.fromEntries(CLIPS.map((c) => [c.name, mx.clipAction(c)])); let act = null;
      return { m, tic: (dt) => mx.update(dt), haz(n) { if (act === n) return; const a = ac[n]; a.reset().play(); if (act) ac[act].crossFadeTo(a, .35, n === 'anda' && act === 'corre'); else a.time = Math.random() * 1; act = n; }, get act() { return act; } };
    },
  };
}
