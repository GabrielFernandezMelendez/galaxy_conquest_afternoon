import { MODELOS } from './modelos.js';

// Árboles, rocas, helechos, flores y césped. Los modelos llegan comprimidos y aquí se vuelven geometría de Three.js.
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

export function creaVegetacion(T, { op, viento }) {
  const textura = (src) => { const t = new T.TextureLoader().load(src); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; };
  const geo = {}; for (const [k, m] of Object.entries(MODELOS)) { if (!m.p) continue; const g = new T.BufferGeometry(), n = new Float32Array(m.n * 3), u = m.u ? new Float32Array(bytes(m.u)) : null, N = new Int8Array(bytes(m.N)); for (let i = 0; i < m.n; i++) for (let c = 0; c < 3; c++) n[i * 3 + c] = N[i * 4 + c] / 127; if (u) for (let i = 0; i < u.length; i++) if (u[i] < 0) u[i] = .5;
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(m.p)), (v) => v / 32767 * m.m), 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('tono', new T.BufferAttribute(new Uint8Array(bytes(m.c)), 4, true)); if (u) g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(m.i)), 1)); geo[k] = g; }
  const tx = { pino: textura(MODELOS.tPino), helecho: textura(MODELOS.tHelecho), flor: textura(MODELOS.tFlor) };

  // Un material por familia. `mece`: cuánto se mueve la punta con el viento; `recorte`: textura que da la silueta
  function material({ mece = 0, recorte = null, pinta = false, lado = T.FrontSide }) {
    const m = new T.MeshStandardMaterial({ roughness: .88, side: lado, map: recorte, alphaTest: recorte ? .45 : 0 });
    const aire = (s) => { s.uniforms.uT = viento; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      ${mece ? `{vec3 o=instanceMatrix[3].xyz;float f=uT*1.5+o.x*19.+o.z*23.+o.y*17.;transformed.xz+=vec2(sin(f)+.4*sin(f*2.3),cos(f*.8))*position.y*position.y*${mece.toFixed(3)};}` : ''}`); };
    m.onBeforeCompile = (s) => { aire(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tono;varying vec3 vTono;').replace('#include <color_vertex>', 'vTono=tono.rgb;\n#ifdef USE_INSTANCING_COLOR\nvTono*=mix(vec3(1.),instanceColor.xyz,tono.a);\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTono;').replace('#include <map_fragment>', recorte ? `vec4 tx=texture2D(map,vMapUv);diffuseColor.a*=tx.a;${pinta ? 'diffuseColor.rgb*=tx.rgb;' : ''}` : '').replace('#include <color_fragment>', 'diffuseColor.rgb*=vTono;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
    m.customProgramCacheKey = () => `veg${mece}${!!recorte}${pinta}`;
    if (recorte) { const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: recorte, alphaTest: .45 }); m.userData.sombra = d; } return m;
  }
  const M = { arbol: material({ mece: .02 }), pino: material({ mece: .025, recorte: tx.pino, lado: T.DoubleSide }), roca: material({}), helecho: material({ mece: .05, recorte: tx.helecho, lado: T.DoubleSide }), flor: material({ mece: .08, recorte: tx.flor, pinta: true, lado: T.DoubleSide }) };

  /** Reparte copias de un modelo: `sitios` es una lista de { n, h, s, c } (dirección, altura, tamaño, color) */
  const arriba = new T.Vector3(0, 1, 0), Q = new T.Quaternion(), Y = new T.Quaternion(), P = new T.Vector3(), E = new T.Vector3(), m4 = new T.Matrix4();
  let montones = new Map(), plantas = []; const TODO = new T.Sphere(new T.Vector3(), 1.5);
  function coloca(modelo, mat, sitios, azar, { sombra = true, hunde = 0 } = {}) {
    const { l } = montones.get(modelo) ?? montones.set(modelo, { mat, sombra, l: [] }).get(modelo);
    for (const { n, h, s, c, ancho = 1 } of sitios) { Q.setFromUnitVectors(arriba, n).multiply(Y.setFromAxisAngle(arriba, azar() * 6.283)); l.push({ m: m4.compose(P.copy(n).multiplyScalar(1 + h - hunde * s), Q, E.set(s * ancho, s, s * ancho)).toArray(), c, n, r: 1 + h + s * 1.15, s: s * 1.2 }); }
  }
  /** Crea una malla por modelo con todo lo colocado. Al dibujar, las copias que se ven van delante y el resto ni se procesa */
  function planta(padre) {
    plantas = []; for (const [modelo, { mat, sombra, l }] of montones) { const N = l.length; if (!N) continue; const o = new T.InstancedMesh(geo[modelo], M[mat], N), base = new Float32Array(N * 16), tono = new Float32Array(N * 3), pos = new Float32Array(N * 7); o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
      l.forEach((q, i) => { base.set(q.m, i * 16); C1.set(q.c).toArray(tono, i * 3); const k = 1 / q.r; pos.set([q.n.x, q.n.y, q.n.z, q.r - q.s * .5, q.s, k, Math.sqrt(1 - k * k)], i * 7); });
      if (M[mat].userData.sombra) o.customDepthMaterial = M[mat].userData.sombra; o.castShadow = sombra; o.receiveShadow = true; o.boundingSphere = TODO; const p = { o, N, base, tono, pos, ven: N, dan: N }; if (sombra) { o.onBeforeShadow = () => { o.count = p.dan; }; o.onAfterShadow = () => { o.count = p.ven; }; } padre.add(o); plantas.push(p); }
    montones = new Map(); antes.p.set(9, 9, 9);
  }
  // Reparto: primero las que se ven, luego las que solo dan sombra y al final las que no hacen falta.
  // Lleva un margen, así que mientras la cámara se mueva poco vale el último reparto
  let claros = []; const aparta = (l) => { claros = l; antes.p.set(9, 9, 9); };
  const antes = { p: new T.Vector3(9, 9, 9), q: new T.Quaternion(), m: new T.Matrix4() }, mira = new T.Frustum(), mPV = new T.Matrix4(), C1 = new T.Color(); let parte = 1;
  /** `luz`: { s, f, L } dirección del sol, centro y medio lado de la sombra, o null si la sombra no cambia */
  function reparte(cam, luz) {
    const R = cam.position.length(), quieta = cam.position.distanceTo(antes.p) < (R - 1) * .025 && cam.quaternion.angleTo(antes.q) < .04 && cam.projectionMatrix.equals(antes.m); if (quieta && !luz) return; antes.p.copy(cam.position); antes.q.copy(cam.quaternion); antes.m.copy(cam.projectionMatrix); if (luz) antes.luz = { s: luz.s.clone(), f: luz.f.clone(), L: luz.L }; const z = antes.luz;
    mira.setFromProjectionMatrix(mPV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const pl = mira.planes, { x: cx, y: cy, z: cz } = cam.position, A = Math.acos(1 / Math.max(1.0001, R)) + .035, cA = Math.cos(A), sA = Math.sin(A);
    for (const p of plantas) { const { o, N, base, tono, pos } = p, m = o.instanceMatrix.array, c = o.instanceColor.array, orden = p.orden ??= new Uint8Array(N); let v = 0, d = 0;
      for (let i = 0, k = 0; i < N; i++, k += 7) { const nx = pos[k], ny = pos[k + 1], nz = pos[k + 2], r = pos[k + 3], s = pos[k + 4], x = nx * r, y = ny * r, w = nz * r; let ve = (nx * cx + ny * cy + nz * cz) / R > cA * pos[k + 5] - sA * pos[k + 6];
        if (ve) { const marg = -(s + .085 * Math.hypot(x - cx, y - cy, w - cz)); for (let j = 0; j < 4 && ve; j++) { const q = pl[j].normal; ve = q.x * x + q.y * y + q.z * w + pl[j].constant > marg; } }
        let da = false; if (!ve && o.castShadow && z) { const { s: S, f: F } = z, e = nx * S.x + ny * S.y + nz * S.z; if (e > -.3) { const a = x - F.x, b = y - F.y, g = w - F.z, t = a * S.x + b * S.y + g * S.z; da = a * a + b * b + g * g - t * t < (z.L * 1.42 + s) ** 2; } }
        if (ve || da) for (const c of claros) if (nx * c.x + ny * c.y + nz * c.z > .9977) ve = da = false;
        orden[i] = ve ? 0 : da ? 1 : 2; if (ve) v++; else if (da) d++; }
      let a = 0, b = v; for (let i = 0; i < N; i++) { if (orden[i] === 2) continue; const j = orden[i] ? b++ : a++; for (let e = 0; e < 16; e++) m[j * 16 + e] = base[i * 16 + e]; c[j * 3] = tono[i * 3]; c[j * 3 + 1] = tono[i * 3 + 1]; c[j * 3 + 2] = tono[i * 3 + 2]; }
      const usa = Math.ceil(parte * N); p.ven = Math.min(v, usa); p.dan = Math.min(v + d, usa); o.count = p.ven; for (const t of [o.instanceMatrix, o.instanceColor]) { t.clearUpdateRanges(); t.addUpdateRange(0, (v + d) * t.itemSize); t.needsUpdate = v + d > 0; } }
  }

  // Césped: matas de briznas curvas, repartidas en sectores para dibujar solo las que se ven de cerca
  const hazBrizna = (n, gordo, simple) => { const p = [], y = []; for (let k = 0; k < n; k++) { const a = k * 2.4, r = k ? .2 + (k % 4) * .14 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, H = .55 + (k * 37 % 10) * .05, w = .07 * gordo, dx = Math.cos(a + 1.3) * w, dz = Math.sin(a + 1.3) * w, cx = Math.cos(a) * .24, cz = Math.sin(a) * .24, A = [x - dx, 0, z - dz], B = [x + dx, 0, z + dz], C = [x - dx * .7 + cx * .35, H * .55, z - dz * .7 + cz * .35], D = [x + dx * .7 + cx * .35, H * .55, z + dz * .7 + cz * .35], F = [x + cx, H, z + cz]; if (simple) { y.push(k * 3, k * 3 + 1, k * 3 + 2); p.push(...A, ...B, ...F); continue; } for (const v of [A, B, C, D, F]) p.push(...v); const i = k * 5; y.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(y); return g; };
  // De lejos, una mata mide unos pocos píxeles: ahí bastan menos briznas, algo más anchas y de un solo triángulo
  const brizna = hazBrizna(10, 1, false), briznaLejos = hazBrizna(7, 1.75, true);
  const mCesped = new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide }), uL = { value: 0 }; mCesped.onBeforeCompile = (s) => { s.uniforms.uT = viento; s.uniforms.uL = uL;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uL;varying float vY;varying vec3 vCol;').replace('#include <begin_vertex>', `#include <begin_vertex>
      {vec3 o=instanceMatrix[3].xyz;float f=uT*1.7+o.x*21.+o.y*13.+o.z*17.;transformed.xz+=vec2(sin(f)+.35*sin(f*2.7),.6*cos(f*.9))*position.y*position.y*.2;transformed*=uL;}`).replace('#include <color_vertex>', 'vY=position.y;vCol=instanceColor.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;varying vec3 vCol;').replace('#include <color_fragment>', 'diffuseColor.rgb=vCol*mix(.7,1.42,vY)+vec3(.07,.08,.0)*vY*vY;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
  const SEC = Array.from({ length: 48 }, (_, i) => { const y = 1 - 2 * (i + .5) / 48, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); }); let hierba = [];
  function cesped(padre, sitios, azar) {
    const por = SEC.map(() => []); for (const s of sitios) { let b = 0, m = -2; SEC.forEach((c, i) => { const d = c.dot(s.n); if (d > m) { m = d; b = i; } }); por[b].push(s); }
    hierba = por.flatMap((l, i) => { if (!l.length) return []; const o = new T.InstancedMesh(brizna, mCesped, l.length); l.forEach(({ n, h, s, c }, k) => { Q.setFromUnitVectors(arriba, n).multiply(Y.setFromAxisAngle(arriba, azar() * 6.283)); o.setMatrixAt(k, m4.compose(P.copy(n).multiplyScalar(1 + h - .0006), Q, E.set(s, s * (.75 + azar() * .6), s))); o.setColorAt(k, c); }); let lejos = 0; for (const q of l) lejos = Math.max(lejos, q.n.distanceTo(SEC[i])); o.boundingSphere = new T.Sphere(SEC[i].clone(), lejos + .09); o.receiveShadow = true; o.visible = false; o.userData.c = SEC[i]; padre.add(o); return [o]; });
  }
  const dir = new T.Vector3();
  /** Enseña el césped solo de cerca: crece al acercarse, para que no aparezca de golpe */
  function frame(foco, cerca, cam, alto) { const v = Math.min(1, Math.max(0, (cerca - .25) / .5)); uL.value = v; dir.copy(foco).normalize(); const lim = .93 - (1 - cerca) * .5; const px = alto / 2 / Math.tan(cam.fov * Math.PI / 360) * .0108 * v; for (const o of hierba) { o.visible = v > .01 && o.userData.c.dot(dir) > lim; if (o.visible) o.geometry = px / Math.max(.05, cam.position.distanceTo(o.boundingSphere.center) - o.boundingSphere.radius) < 10 ? briznaLejos : brizna; } }
  /** Menos plantas, para dispositivos que no llegan */
  function mengua() { parte = .5; antes.p.set(9, 9, 9); for (const o of hierba) o.count = Math.ceil(o.count * .5); }
  return { coloca, planta, reparte, aparta, mengua, cesped, frame, geo };
}
