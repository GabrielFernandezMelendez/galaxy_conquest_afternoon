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
  function coloca(padre, modelo, mat, sitios, azar, { sombra = true, hunde = 0 } = {}) {
    if (!sitios.length) return null; const o = new T.InstancedMesh(geo[modelo], M[mat], sitios.length);
    sitios.forEach(({ n, h, s, c, ancho = 1 }, i) => { Q.setFromUnitVectors(arriba, n).multiply(Y.setFromAxisAngle(arriba, azar() * 6.283)); o.setMatrixAt(i, m4.compose(P.copy(n).multiplyScalar(1 + h - hunde * s), Q, E.set(s * ancho, s, s * ancho))); o.setColorAt(i, c); });
    if (M[mat].userData.sombra) o.customDepthMaterial = M[mat].userData.sombra; o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o;
  }

  // Césped: matas de briznas curvas, repartidas en sectores para dibujar solo las que se ven de cerca
  const brizna = (() => { const p = [], y = [], n = 10; for (let k = 0; k < n; k++) { const a = k * 2.4, r = k ? .2 + (k % 4) * .14 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, H = .55 + (k * 37 % 10) * .05, w = .07, dx = Math.cos(a + 1.3) * w, dz = Math.sin(a + 1.3) * w, cx = Math.cos(a) * .24, cz = Math.sin(a) * .24, A = [x - dx, 0, z - dz], B = [x + dx, 0, z + dz], C = [x - dx * .7 + cx * .35, H * .55, z - dz * .7 + cz * .35], D = [x + dx * .7 + cx * .35, H * .55, z + dz * .7 + cz * .35], F = [x + cx, H, z + cz]; for (const v of [A, B, C, B, D, C, C, D, F]) p.push(...v); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g; })();
  const mCesped = new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide }), uL = { value: 0 }; mCesped.onBeforeCompile = (s) => { s.uniforms.uT = viento; s.uniforms.uL = uL;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uL;varying float vY;varying vec3 vCol;').replace('#include <begin_vertex>', `#include <begin_vertex>
      {vec3 o=instanceMatrix[3].xyz;float f=uT*1.7+o.x*21.+o.y*13.+o.z*17.;transformed.xz+=vec2(sin(f)+.35*sin(f*2.7),.6*cos(f*.9))*position.y*position.y*.2;transformed*=uL;}`).replace('#include <color_vertex>', 'vY=position.y;vCol=instanceColor.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;varying vec3 vCol;').replace('#include <color_fragment>', 'diffuseColor.rgb=vCol*mix(.7,1.42,vY)+vec3(.07,.08,.0)*vY*vY;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
  const SEC = Array.from({ length: 48 }, (_, i) => { const y = 1 - 2 * (i + .5) / 48, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); }); let hierba = [];
  function cesped(padre, sitios, azar) {
    const por = SEC.map(() => []); for (const s of sitios) { let b = 0, m = -2; SEC.forEach((c, i) => { const d = c.dot(s.n); if (d > m) { m = d; b = i; } }); por[b].push(s); }
    hierba = por.flatMap((l, i) => { if (!l.length) return []; const o = new T.InstancedMesh(brizna, mCesped, l.length); l.forEach(({ n, h, s, c }, k) => { Q.setFromUnitVectors(arriba, n).multiply(Y.setFromAxisAngle(arriba, azar() * 6.283)); o.setMatrixAt(k, m4.compose(P.copy(n).multiplyScalar(1 + h - .0006), Q, E.set(s, s * (.75 + azar() * .6), s))); o.setColorAt(k, c); }); o.receiveShadow = true; o.frustumCulled = false; o.visible = false; o.userData.c = SEC[i]; padre.add(o); return [o]; });
  }
  const dir = new T.Vector3();
  /** Enseña el césped solo de cerca: crece al acercarse, para que no aparezca de golpe */
  function frame(foco, cerca) { const v = Math.min(1, Math.max(0, (cerca - .25) / .5)); uL.value = v; dir.copy(foco).normalize(); const lim = .93 - (1 - cerca) * .5; for (const o of hierba) o.visible = v > .01 && o.userData.c.dot(dir) > lim; }
  return { coloca, cesped, frame, geo };
}
