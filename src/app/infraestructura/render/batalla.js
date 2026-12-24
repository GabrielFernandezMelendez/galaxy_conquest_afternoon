// Batalla en órbita. Todo sale del reloj `t`: el mismo instante da siempre la misma imagen, así los dos jugadores ven la misma pelea
// y se puede repetir. Las unidades son «metros» de nave; el grupo entero se escala para colocarlo sobre el planeta.
import { creaEfectos, dado, mates } from './efectos.js';

/** `guion` trae las dos escuadras, las torres y el desenlace que calculó el dominio; aquí solo se representa. `mio` es mi bando (0 ataca, 1 defiende). */
export function creaBatalla(T, { nave, sol, guion, mio = 1, colores = ['#8f7ae0', '#ff7a59'], semilla = 7, fino = 1 }) {
  const g = new T.Group(), { V, C, sm, clamp } = mates(T), { azar, bola } = dado(T, semilla);

  const F = creaEfectos(T, g, { sol, fino, azar, bola }), { LUZ, creaEscudo, trazos } = F, escudos = [];

  // ---- Reparto. A la izquierda quien defiende, a la derecha quien ataca. Cada nave es una función de la posición en el tiempo
  const { atq, def, torres, fin } = guion, dura = 10.5 + Math.min(13.5, fin.rondas * .95), T0 = 2.4, T1 = dura - 3.2, hora = (r) => T0 + (r / Math.max(1, fin.rondas)) * (T1 - T0), LU = [mio === 0 ? LUZ.yo : LUZ.el, mio === 0 ? LUZ.el : LUZ.yo];
  const TOPE = { guardian: 4, martillo: 4, aurora: 3, centella: 7, insignia: 1 }, PUESTO = { insignia: [[34, 1, 0]], guardian: [[17, 0, 2], [21, 7, -10], [20, -5, 13], [25, 10, 7]], martillo: [[27, 5, -5], [36, 9, 10], [31, -3, -14], [41, 1, 1]], aurora: [[31, -2, 6], [38, 5, -9], [43, -3, 9]] };
  const deriva = (x, y, z, vx, f) => (t) => V(x + vx * t, y + .5 * Math.sin(t * .7 + f), z + .7 * Math.sin(t * .43 + f)), cazas = (cx, cy, cz, ax, ay, az, w, f) => (t) => V(cx + ax * Math.sin(w * t + f), cy + ay * Math.sin(w * 1.7 * t + f * 2.1), cz + az * Math.cos(w * t + f * 1.3));
  const N = [], pon = (id, bando, p, o = {}) => { const m = nave(id, colores[bando]), n = { id, bando, p, m, tam: { capitana: 9, guardian: 2.6, martillo: 2.8, aurora: 2.6, insignia: 4.8 }[id] ?? 1.9, muere: 1e9, mira: null, luz: LU[bando], ...o }; m.traverse((x) => { x.castShadow = false; }); g.add(m); N.push(n); return n; };
  // Si hay más naves de las que caben en pantalla se dibuja una muestra repartida, y cae la que le toca a cada una
  const cae = new Map(fin.caidas.map((c) => [`${c.bando}${c.id}${c.n}`, c.ronda])), usadas = new Map(), retraso = (r) => { const n = usadas.get(r) ?? 0; usadas.set(r, n + 1); return Math.min(.95, n * .27) * (T1 - T0) / Math.max(3, fin.rondas) * 1.2; };
  [atq, def].forEach((e, b) => { const s = b ? -1 : 1; for (const id of ['guardian', 'martillo', 'aurora', 'insignia', 'centella']) { const n = e[id] ?? 0, k = Math.min(TOPE[id], n); for (let i = 0; i < k; i++) { const o = k > 1 ? Math.round(i * (n - 1) / (k - 1)) : 0, r = cae.get(`${b}${id}${o}`), muere = r ? hora(r) - .25 + retraso(r) : 1e9;
    if (id === 'centella') pon(id, b, cazas((azar() - .5) * 14 + s * 3, 2 + azar() * 7, (azar() - .5) * 14, 19 + azar() * 6, 4 + azar() * 3, 10 + azar() * 6, .86 + azar() * .2, azar() * 6.28), { muere }); else { const [x, y, z] = PUESTO[id][i]; pon(id, b, deriva(x * s, y, z * (b ? -1 : 1), -.5 * s, azar() * 6), { muere, mira: -s }); } } } });
  // La capitana trae a la escuadra. Si su equipo pierde, da la vuelta y se marcha
  const K = pon('capitana', 0, (t) => { const q = V(74 - .9 * t, 15, -46); if (fin.gana) { const e = Math.max(0, t - T1 - .5); q.x += e * e * 9; q.z -= e * e * 4; } return q; }, { mira: -1 });
  // Torres del planeta: disparan desde el suelo y también son blanco
  const TO = []; if (torres.l) TO.push({ id: 'laser', p0: V(-22, -23, 10) }); if (torres.m) TO.push({ id: 'misiles', p0: V(12, -23, -14) }); for (const q of TO) { const r = cae.get(`1${q.id}0`); Object.assign(q, { bando: 1, tam: 0, luz: LU[1], muere: r ? hora(r) : 1e9, p: () => q.p0.clone() }); }
  // Persecución: un caza huye y otro le sigue la rueda hasta derribarlo
  const huida = new T.CatmullRomCurve3([[46, 8, -34], [30, 9, -20], [15, 3, 0], [2, 4, 15], [-8, 9, 11], [-8, 12, -6], [4, 7, -17], [20, 4, -10], [36, 9, 2], [52, 14, 8]].map((p) => V(...p)), false, 'catmullrom', .6), centellas = N.filter((n) => n.id === 'centella'), presa = centellas.filter((n) => n.muere < 1e8 && n.muere > 4.6).sort((a, b) => a.muere - b.muere)[0], lobo = presa && centellas.find((n) => n.bando !== presa.bando && n.muere > presa.muere + 1);
  if (lobo) { const tv = presa.muere, w = (t) => sm(tv - 5.8, tv - 4.1, t) * (1 - sm(tv + 1.5, tv + 3, t)), ruta = (d) => (t) => huida.getPoint(clamp((t - tv + 6.75 - d) / 9.5)).add(V(0, d ? .5 : 0, d ? .8 : 0)); for (const [n, d] of [[presa, 0], [lobo, .62]]) { const libre = n.p, r = ruta(d); n.p = (t) => { const k = w(t); return k <= 0 ? libre(t) : k >= 1 ? r(t) : libre(t).lerp(r(t), k); }; } }
  // Escudos: el primer guardián de cada bando y la cúpula del planeta
  const cupula = { p: () => V(-8, -27, 2), tam: 0 }; for (const b of [0, 1]) { const n = N.find((x) => x.id === 'guardian' && x.bando === b); if (n) escudos.push([creaEscudo(5.2, b === mio ? '#38d6ff' : '#ff5fc0'), n, n.muere < 1e8 ? n.muere - 1.1 : 1e9]); }
  if (torres.e) { const c = fin.caidas.filter((x) => x.bando === 1)[0]; escudos.push([creaEscudo(20, LU[1] === LUZ.yo ? '#38d6ff' : '#ff5fc0'), cupula, c ? Math.max(T0 + 1.5, hora(c.ronda) - .4) : 1e9]); }
  const vive = (n, t) => t < n.muere, arriba = V(0, 1, 0);

  // ---- Guion de fuego
  const tiros = [], golpes = [], tira = (n, o, t, luz, v = 62, w = .34, l = 3.2, lado = 0, fallo = 0) => { const a = n.p(t), T1 = t + a.distanceTo(o.p ? o.p(t) : o) / v, b = (o.p ? o.p(T1) : o).clone(), d = b.clone().sub(a).normalize(), s = V().crossVectors(d, arriba).normalize(); a.addScaledVector(d, n.tam * .9).addScaledVector(s, lado); if (fallo) b.addScaledVector(d, 40).add(V((azar() - .5) * 8, (azar() - .5) * 8, (azar() - .5) * 8)); const e = !fallo && escudos.find((x) => x[1] === o && t < x[2]); if (e) b.addScaledVector(d, -4.9); else if (!fallo) b.addScaledVector(d, -(o.tam ?? 0) * .5).addScaledVector(s, lado * .8); const L = a.distanceTo(b); tiros.push({ a, b, d, L, t0: t, v, w, l, luz, fallo }); if (!fallo) golpes.push({ t: t + L / v, p: b, luz, e, d }); };
  const rafaga = (n, o, t, k = 3, v = 62, w = .34, l = 3.2, fallo = .25) => { for (let i = 0; i < k; i++) for (const s of [-1, 1]) if (t + i * .13 < n.muere && (!o.p || t + i * .13 < o.muere - .1)) tira(n, o, t + i * .13, n.luz, v, w, l, s * n.tam * .55, azar() < fallo); };
  const misiles = []; const salva = (n, o, t0, k) => { for (let i = 0; i < k; i++) { const t = t0 + i * .11, a = n.p(t), l = i % 2 ? 1 : -1, T1 = t + 1.45 + azar() * .35, b = o.p(T1).clone(), e = escudos.find((x) => x[1] === o && T1 < x[2]); const s = V((azar() - .3) * 6, (azar() - .35) * 13, l * (4 + azar() * 9)), d = b.clone().sub(a).normalize(); b.addScaledVector(bola(), 1.2).addScaledVector(d, e ? -4.8 : -1); const c = new T.CubicBezierCurve3(a.clone().add(V(0, 0, l * 1.4)), a.clone().addScaledVector(d, 9).add(s), b.clone().addScaledVector(d, -14).addScaledVector(s, .8), b); misiles.push({ c, t, T1 }); golpes.push({ t: T1, p: b, luz: LUZ.fuego, e, d, grande: 1 }); } };
  const blanco = (b, t, f = () => true) => { const l = [...N.filter((n) => n !== K), ...TO].filter((n) => n.bando !== b && n.muere > t + .4 && f(n)); return l.length ? l[Math.floor(azar() * l.length)] : null; }, FIN = fin.caidas.length ? T1 + .3 : dura;
  const turnos = N.filter((n) => n !== K).map((n) => ({ n, t: .3 + azar() * 1.2 })); let salvas = 0; const momentos = [];
  for (const q of turnos) for (; q.t < Math.min(FIN, q.n.muere); ) { const { n, t } = q, caza = n.id === 'centella';
    if (n.id === 'martillo' && azar() < .55 && salvas < 9 && t > 2.6) { const o = blanco(n.bando, t + 1.9, (x) => x.id !== 'centella'); if (o) { salva(n, o, t, 6); salvas++; momentos.push({ n, o, t }); q.t += 3.4 + azar() * 2; continue; } }
    const o = blanco(n.bando, t, (x) => (caza ? x.id === 'centella' || azar() < .3 : x.tam > 0 || n.id === 'martillo')) ?? blanco(n.bando, t); if (o) { if (caza) rafaga(n, o, t, 3, 74, .3, 2.6, o.id === 'centella' ? .55 : .15); else if (n.id === 'aurora') rafaga(n, o, t, 1, 58, .32, 3, .2); else rafaga(n, o, t, 2, 52, n.id === 'martillo' ? .62 : n.id === 'insignia' ? .8 : .5, n.id === 'insignia' ? 5.4 : 3.9, .12); } q.t += (caza ? 1.5 : n.id === 'aurora' ? 1.8 : 1.05) + azar() * .5; }
  for (let t = .8; t < FIN; t += 1.7) { const o = blanco(0, t, (x) => x.tam > 2) ?? blanco(0, t); if (o) rafaga(K, o, t, 2, 70, 1.05, 7, .35); }
  for (const q of TO) for (let t = 1.4 + azar(); t < Math.min(FIN, q.muere); t += q.id === 'laser' ? 1.25 : 3.1) { const o = blanco(1, t + (q.id === 'laser' ? .3 : 1.9), (x) => x.tam > 2) ?? blanco(1, t + .3); if (!o) continue; if (q.id === 'misiles') { if (salvas++ < 14) salva(q, o, t, 5); } else for (const s of [-.5, .5]) tira({ p: () => q.p0.clone().add(V(s, 1, 0)), tam: 0 }, o, t, q.luz, 95, .85, 8, s * 1.6); }
  // Cada caída tiene su golpe de gracia
  for (const n of [...N, ...TO]) if (n.muere < 1e8) { const t = n.muere, c = N.filter((x) => x.bando !== n.bando && x !== K && x.muere > t); if (n === presa && lobo) { for (let q = t - 2.6; q < t - .1; q += .4) rafaga(lobo, n, q, 2, 80, .3, 2.4, q < t - .7 ? .75 : 0); continue; } const m = c.find((x) => x.id === 'martillo'), o = m ?? c[Math.floor(azar() * c.length)] ?? (n.bando ? K : TO[0]); if (!o) continue; if (o === m && n.id !== 'centella') salva(m, n, t - 1.75, 6); else for (const q of [.75, .45]) if (o.p) rafaga(o, n, t - q, 2, 90, .5, 3.6, 0); }
  golpes.sort((a, b) => a.t - b.t); for (const [S, , f] of escudos) S.lista = golpes.filter((q) => q.e?.[0] === S && q.t < f);
  // La cúpula recibe parte de lo que va a las torres
  { const S = escudos.find((x) => x[1] === cupula); if (S) for (const q of golpes) if (q.t < S[2] && q.p.y < -20 && !q.e) { S[0].lista.push(q); q.e = S; } }
  // Explosiones: una grande por nave perdida y una pequeña por impacto en casco
  const boom = [], estalla = (t, p, R, vel, col = colores[0]) => { boom.push(F.estalla(t, p, R, vel, col)); };
  for (const n of [...N, ...TO]) if (n.muere < 1e8) { const p = n.p(n.muere), v = p.clone().sub(n.p(n.muere - .05)).multiplyScalar(9), gorda = n.id !== 'centella', c = colores[n.bando]; if (gorda) { estalla(n.muere - .55, p.clone().add(V(-1.6, .4, 1)), 1.5, v, c); estalla(n.muere - .28, p.clone().add(V(1.2, .5, -1)), 1.8, v, c); } estalla(n.muere, p, gorda ? 5.9 : 3.7, v, c); if (gorda) estalla(n.muere + .22, p.clone().add(V(2.6, 1, 1)), 3.4, v, c); }
  const curas = [0, 1].flatMap((b) => { const a = N.find((n) => n.id === 'aurora' && n.bando === b), q = a && N.find((n) => n !== a && n !== K && n.bando === b && n.id !== 'centella'); return q ? [[a, q]] : []; });

  const v0 = V(), { arr, esc } = F;

  /** Dibuja la batalla en el segundo `t` */
  function dibuja(t) {
    F.abre(camara(t).p);
    for (const n of N) { const v = n.m.visible = vive(n, t); if (!v) continue; F.orienta(n, t);
      F.motores(n, t); }
    for (const q of tiros) F.tiro(q, t);
    for (const q of golpes) F.impacto(q, t);
    for (const q of misiles) F.misil(q, t);
    for (const o of boom) F.estallido(o, t);
    // Rayo de reparación
    for (const [a, b] of curas) { if (t > a.muere || t > b.muere) continue; const f = .5 + .5 * Math.sin(t * 2.2 + a.tam), p = a.p(t), q = b.p(t); trazos.mete({ a: arr(p), b: arr(q), n: esc(LUZ.cura.n, .5 * f), h: esc(LUZ.cura.h, .7 * f), w: [.16, .34, 0] }); }
    F.cierra();
    for (const [S, n, fin] of escudos) { S.m.position.copy(n.p(t)); S.m.visible = t < fin + .5; S.u.t.value = t; S.u.on.value = t < fin ? 1 : (1 - (t - fin) / .5) * (1.5 + Math.sin(t * 90)); const l = S.lista.filter((q) => q.t <= t).slice(-8); l.forEach((q, i) => { v0.copy(q.p).sub(n.p(q.t)).normalize(); S.u.im.value[i].set(v0.x, v0.y, v0.z, q.t); }); }
  }

  // ---- Cámara: planos cortos donde pasa algo y uno general para lo demás. Tiembla con las explosiones cercanas
  const mezcla = (a, b, k) => a.clone().lerp(b, k), planos = [], cabe = (a, b, f) => { a = Math.max(2.9, a); b = Math.min(dura - 3.4, b); if (b - a < 1.5 || planos.some((q) => a < q.b - .05 && b > q.a + .05)) return; planos.push({ a, b, f }); };
  if (lobo) { const tv = presa.muere; cabe(tv - 2.7, tv + .75, (t) => { const a = lobo.p(t - .16), b = presa.p(Math.min(t, tv)), d = lobo.p(t).sub(lobo.p(t - .1)).normalize(); return { p: a.addScaledVector(d, -7).addScaledVector(V().crossVectors(d, arriba).normalize(), 2.6).add(V(0, 3.3, 0)), m: mezcla(lobo.p(t).addScaledVector(d, 6).add(V(0, -1.6, 0)), b, sm(tv - 1, tv - .2, t) * .6), fov: 52 }; }); }
  for (const n of N.filter((x) => x.muere < 1e8 && x.mira && x !== K)) { const s = n.mira, t0 = n.muere; cabe(t0 - 1.7, t0 + 1.5, (t) => { const c = n.p(Math.min(t, t0)), k = sm(t0 - 1.7, t0 + 1.5, t); return { p: mezcla(V(20 * s, 11, 21), V(8 * s, 13, 25), k).add(c), m: c.add(V(5 * s, -1, 0)), fov: 46 }; }); }
  for (const q of momentos) { const s = q.n.mira; cabe(q.t - .3, q.t + 2.3, (t) => { const k = sm(q.t - .3, q.t + 2.3, t), a = q.n.p(t), b = q.o.p(t); return { p: mezcla(a.clone().add(V(3 * s, 8, 24)), mezcla(a, b, .55).add(V(0, 12, 20)), k), m: mezcla(a.add(V(9 * s, -1, 1)), b, sm(.25, .8, k)), fov: 44 }; }); }
  planos.sort((a, b) => a.a - b.a);
  const general = (t) => { const a = 1.9 - t * .075; return { p: V(Math.cos(a) * 40 - 4, 17 + 4 * Math.sin(t * .3), Math.sin(a) * 38), m: V(0, -2, 0), fov: 46 }; };
  function camara(t) { let r; const fi = dura - 3.4;
    if (t < 2.9) { const k = sm(0, 3.4, t); r = { p: mezcla(V(-30, 25, 38), V(-15, 17, 31), k), m: mezcla(V(1, -5, 0), V(4, -2, -3), k), fov: 46 }; }
    else if (t > fi) { const k = sm(fi, dura, t); r = { p: mezcla(V(6, 13, 30), V(-14, 23, 38), k), m: mezcla(V(fin.gana ? -14 : 14, 0, 0), V(0, -5, 0), k), fov: 46 }; }
    else r = (planos.find((q) => t >= q.a && t < q.b)?.f ?? general)(t);
    let s = 0; for (const o of boom) { const e = t - o.t; if (e > 0 && e < .8) s += o.R * (1 - e / .8) ** 2 / Math.max(14, r.p.distanceTo(o.p)); } r.p.add(V(Math.sin(t * 71), Math.sin(t * 83 + 1), Math.sin(t * 67 + 2)).multiplyScalar(s * .55)); return r; }
  /** Aguante de quien ataca y de quien defiende en el segundo `t`, de 1 a 0 */
  const aguante = (t) => { const r = clamp((t - T0) / (T1 - T0)) * fin.rondas, i = Math.min(fin.rondas, Math.floor(r)), a = fin.aguante[i] ?? [1, 1], b = fin.aguante[Math.min(fin.rondas, i + 1)] ?? a; return [0, 1].map((k) => a[k] + (b[k] - a[k]) * (r - i)); };
  const quedan = (t) => [0, 1].map((b) => { const q = {}; for (const id of ['centella', 'guardian', 'martillo', 'aurora', 'insignia']) q[id] = ([atq, def][b][id] ?? 0) - fin.caidas.filter((c) => c.bando === b && c.id === id && hora(c.ronda) <= t).length; return q; });
  const cierra = () => g.traverse((o) => { if (!o.isMesh) return; if (o.material.isShaderMaterial || o.isInstancedMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return { grupo: g, dibuja, camara, dura, aguante, quedan, cierra };
}
