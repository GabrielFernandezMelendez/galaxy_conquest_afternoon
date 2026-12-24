// Señal de combate en el mapa: un enjambre de naves minúsculas da vueltas al planeta atacado, se dispara y alguna estalla.
// No son las naves de la batalla real; solo dicen «aquí está pasando algo» y se ven desde lejos.
import { creaEfectos, dado } from './efectos.js';

const E = .01, POR = 14, MAX = 8;
export function creaEscaramuzas(T, { escena, px, sol }) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = (c) => new T.Color(c), { azar, bola } = dado(T, 4711), g = new T.Group(); g.scale.setScalar(E); escena.add(g);
  const F = creaEfectos(T, g, { sol, fino: .4, azar, bola }), { LUZ } = F;
  // Un caza de juguete: fuselaje, alas y cola, en una sola malla repetida
  const une = (l) => { const p = [], n = []; for (const x of l) { const q = x.toNonIndexed(); p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return q; };
  const geo = une([new T.ConeGeometry(.9, 5, 6).rotateX(1.5708).translate(0, 0, .6), new T.BoxGeometry(6, .3, 1.7).translate(0, 0, -1), new T.BoxGeometry(.3, 1.6, 1.2).translate(0, .8, -1.7)]);
  const naves = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: .5, emissive: '#ffffff', emissiveIntensity: .12 }), MAX * POR); naves.frustumCulled = false; g.add(naves);
  const mAro = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;varying vec2 u;void main(){float d=length(u),v=0.;for(int i=0;i<2;i++){float k=fract(t*.45+float(i)*.5);v+=smoothstep(.05,0.,abs(d-.35-k*.6))*(1.-k)*.8;}gl_FragColor=vec4(vec3(1.,.32,.22)*v,1.);}' }), gAro = new T.PlaneGeometry(2, 2).rotateX(-1.5708);
  let lista = []; const M = new T.Matrix4(), X = V(), Y = V(), Z = V(), P = V(), Q = new T.Quaternion(), uno = V(1, 1, 1);
  const crea = (b) => { const aro = new T.Mesh(gAro, mAro); aro.position.copy(px(b.p)); aro.position.y -= .05; aro.renderOrder = 4; escena.add(aro); const c = px(b.p).divideScalar(E), r = b.p.t / E;
    const n = Array.from({ length: POR }, (_, i) => { const e = bola(), u = V().crossVectors(e, bola()).normalize(); return { bando: i % 2, u, w: V().crossVectors(e, u), e, r: r * (1.7 + azar() * .8), v: (.55 + azar() * .5) * (azar() < .5 ? -1 : 1), f: azar() * 6.28, k: azar() * 6.28, vuelve: -9 }; });
    return { ...b, aro, c, n, r, booms: [], tiros: [], prox: 0, proxTiro: 0 }; };
  const donde = (b, n, t) => { const a = n.f + n.v * t; return V().copy(n.u).multiplyScalar(Math.cos(a)).addScaledVector(n.w, Math.sin(a)).addScaledVector(n.e, .5 * Math.sin(t * .4 + n.k)).normalize().multiplyScalar(n.r * (1 + .1 * Math.sin(t * .9 + n.k))).add(b.c); };
  return {
    /** Batallas en marcha: { id, p: planeta, col: [quien ataca, quien defiende] } */
    pon(l) { for (const b of lista.filter((x) => !l.some((y) => y.id === x.id))) escena.remove(b.aro); lista = l.slice(0, MAX).map((b) => lista.find((x) => x.id === b.id) ?? crea(b)); },
    tic(t, D, ojo) {
      if (!lista.length) { if (naves.count) { naves.count = 0; F.abre(ojo); F.cierra(); } return; } mAro.uniforms.t.value = t; const Z0 = Math.min(2.3, Math.max(1, D / 8)); F.abre(ojo.clone().divideScalar(E)); let i = 0;
      for (const b of lista) { b.aro.scale.setScalar(Math.max(b.p.t * 5.5, D * .055));
        if (t > b.prox) { const l = b.n.filter((n) => t > n.vuelve); b.prox = t + .45 + azar() * .9; if (l.length) { const n = l[Math.floor(azar() * l.length)]; n.vuelve = t + 1.6; b.booms.push(F.estalla(t, donde(b, n, t), (7 + azar() * 4) * Z0, V(), b.col[n.bando])); } }
        if (t > b.proxTiro) { b.proxTiro = t + .06 + azar() * .1; const l = b.n.filter((n) => t > n.vuelve), n = l[Math.floor(azar() * l.length)], o = l.filter((x) => x.bando !== n?.bando).map((x) => ({ x, d: donde(b, x, t).distanceTo(donde(b, n, t)) })).sort((x, y) => x.d - y.d)[0]?.x; if (n && o) { const a = donde(b, n, t), z = donde(b, o, t + .25), d = z.clone().sub(a), L = d.length(); d.divideScalar(L); if (V().crossVectors(a.clone().sub(b.c), d).length() > b.r * 1.05 || L < b.r) b.tiros.push({ a, b: z, d, L, t0: t, v: 80, w: 1.5 * Z0, l: 10, luz: n.bando ? LUZ.yo : LUZ.el, fallo: 0 }); } }
        b.booms = b.booms.filter((o) => t - o.t < 3.4); b.tiros = b.tiros.filter((q) => t - q.t0 < 1); for (const o of b.booms) F.estallido(o, t); for (const q of b.tiros) F.tiro(q, t);
        for (const n of b.n) { if (t < n.vuelve) continue; const s = Math.min(1, (t - n.vuelve) / .5); P.copy(donde(b, n, t)); Z.copy(donde(b, n, t + .05)).sub(P).normalize(); X.crossVectors(Y.copy(P).sub(b.c).normalize(), Z).normalize(); Y.crossVectors(Z, X); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); naves.setMatrixAt(i, M.compose(P, Q, X.copy(uno).multiplyScalar(s * 2 * Z0))); naves.setColorAt(i++, C(b.col[n.bando]).lerp(C('#ffffff'), .35));
          let a = null; for (let k = 0; k < 5; k++) { const q = donde(b, n, t - k * .06); if (a) F.trazos.mete({ a: F.arr(q), b: F.arr(a), n: F.esc(LUZ.yo.n, .3 * (1 - k / 5)), h: F.esc((n.bando ? LUZ.yo : LUZ.el).h, .7 * (1 - k / 5)), w: [2.2 * Z0 * (1 - k / 5), 2.2 * Z0 * (1 - (k - 1) / 5), 1] }); a = q; } } }
      naves.count = i; naves.instanceMatrix.needsUpdate = true; if (naves.instanceColor) naves.instanceColor.needsUpdate = true; F.cierra();
    },
  };
}
