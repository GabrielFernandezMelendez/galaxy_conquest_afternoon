// Convierte los modelos de Quaternius (CC0, poly.pizza) en un módulo ligero para el juego.
// Uso: node herramientas/hornea-modelos.mjs <carpeta con los .glb> <salida.js>   (necesita meshoptimizer, @gltf-transform/core y sharp)
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
const [, , DE, A] = process.argv, io = new NodeIO(); await S.ready;
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norma = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

/** Lee las mallas ya colocadas en su sitio: [{ mat, pos, uv, idx }] */
async function lee(n) {
  const d = await io.read(`${DE}/${n}.glb`), L = [];
  d.getRoot().getDefaultScene().traverse((o) => { const m = o.getMesh(); if (!m) return; const M = o.getWorldMatrix(); for (const p of m.listPrimitives()) { const P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), pos = new Float32Array(P.getCount() * 3), v = []; for (let i = 0; i < P.getCount(); i++) { P.getElement(i, v); for (let k = 0; k < 3; k++) pos[i * 3 + k] = M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + M[12 + k]; } L.push({ nodo: o.getName(), mat: p.getMaterial().getName(), pos, uv: U ? Float32Array.from(U.getArray()) : null, idx: Uint32Array.from(p.getIndices().getArray()) }); } });
  return { L, imgs: Object.fromEntries(d.getRoot().listTextures().map((t) => [t.getName() || t.getURI(), t.getImage()])) };
}
/** Suelda vértices iguales para que el suavizado y la reducción no abran grietas */
function suelda({ pos, uv, idx }, conUv = false) { const m = new Map(), P = [], U = [], I = []; for (const i of idx) { const k = [0, 1, 2].map((c) => Math.round(pos[i * 3 + c] * 2e3)).join() + (conUv ? ',' + Math.round(uv[i * 2] * 2e3) + ',' + Math.round(uv[i * 2 + 1] * 2e3) : ''); if (!m.has(k)) { m.set(k, P.length / 3); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); if (conUv) U.push(uv[i * 2], uv[i * 2 + 1]); } I.push(m.get(k)); } return { pos: Float32Array.from(P), uv: conUv ? Float32Array.from(U) : null, idx: Uint32Array.from(I) }; }
function reduce(g, tris) { if (g.idx.length / 3 <= tris) return g; const [idx] = S.simplify(g.idx, g.pos, 3, Math.floor(tris) * 3, .2); return { ...g, idx }; }
/** Normales suaves por área; con `duro` se separan las aristas que superan ese ángulo */
function normales(g, duro = 0) { const n = g.idx.length / 3, F = []; for (let t = 0; t < n; t++) { const [a, b, c] = [0, 1, 2].map((k) => [...g.pos.slice(g.idx[t * 3 + k] * 3, g.idx[t * 3 + k] * 3 + 3)]); F.push(cruz(sub(b, a), sub(c, a))); } const de = new Map(); g.idx.forEach((v, i) => (de.get(v) || de.set(v, []).get(v)).push(Math.floor(i / 3))); const P = [], N = [], I = [], U = [], M = new Map(), lim = Math.cos(duro * Math.PI / 180); g.idx.forEach((v, i) => { const f = norma(F[Math.floor(i / 3)]), s = [0, 0, 0]; for (const t of de.get(v)) { const h = F[t], u = norma(h); if (!duro || u[0] * f[0] + u[1] * f[1] + u[2] * f[2] > lim) for (let k = 0; k < 3; k++) s[k] += h[k]; } const nn = norma(s), k = v + '|' + nn.map((x) => x.toFixed(2)).join(); if (!M.has(k)) { M.set(k, P.length / 3); P.push(...g.pos.slice(v * 3, v * 3 + 3)); N.push(...nn); if (g.uv) U.push(g.uv[v * 2], g.uv[v * 2 + 1]); } I.push(M.get(k)); }); return { pos: P, nor: N, uv: g.uv ? U : null, idx: I }; }

/** Une piezas en un modelo de altura 1 con la base en y=0. Cada pieza lleva color por vértice y si se tiñe con el color del planeta */
function monta(piezas, { base = 0, alto = null } = {}) {
  let y0 = Infinity, y1 = -Infinity, cx = 0, cz = 0, n = 0; for (const p of piezas) for (let i = 0; i < p.g.pos.length; i += 3) { y0 = Math.min(y0, p.g.pos[i + 1]); y1 = Math.max(y1, p.g.pos[i + 1]); } const pie = piezas[0].g.pos; for (let i = 0; i < pie.length; i += 3) if (pie[i + 1] < y0 + (y1 - y0) * .08) { cx += pie[i]; cz += pie[i + 2]; n++; } cx /= n || 1; cz /= n || 1; const e = 1 / ((alto ?? y1) - y0);
  const P = [], N = [], C = [], U = [], I = []; let o = 0; for (const p of piezas) { const c = p.g.pos.length / 3; for (let i = 0; i < c; i++) { const x = (p.g.pos[i * 3] - cx) * e, y = (p.g.pos[i * 3 + 1] - y0) * e - base, z = (p.g.pos[i * 3 + 2] - cz) * e, nn = p.nor ? p.nor([x, y, z], p.g.nor.slice(i * 3, i * 3 + 3)) : p.g.nor.slice(i * 3, i * 3 + 3); P.push(x, y, z); N.push(...nn); C.push(...p.color([x, y, z], nn), p.tinte ? 1 : 0); U.push(...(p.g.uv ? [p.g.uv[i * 2], p.g.uv[i * 2 + 1]] : [-1, -1])); } for (const i of p.g.idx) I.push(i + o); o += c; }
  const m = Math.max(...P.map(Math.abs)); return { n: o, m, p: b64(Int16Array.from(P, (v) => Math.round(v / m * 32767))), N: b64(Int8Array.from(N.flatMap((v, i) => i % 3 === 2 ? [Math.round(v * 127), 0] : [Math.round(v * 127)]))), c: b64(Uint8Array.from(C, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255))), u: U.some((v) => v >= 0) ? b64(Float32Array.from(U)) : null, i: b64(Uint16Array.from(I)), t: I.length / 3 };
}
const gris = (v) => [v, v, v], cla = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), out = {};
const alfa = async (img, t) => 'data:image/webp;base64,' + (await sharp(Buffer.from(img)).resize(t, t).webp({ quality: 82, alphaQuality: 90 }).toBuffer()).toString('base64');

{ const { L } = await lee('arbol'), copa = L.find((x) => /Green/.test(x.mat)), tr = L.find((x) => /Wood/.test(x.mat));
  out.arbol = monta([{ g: normales(reduce(suelda(tr), 90)), color: ([, y]) => [.34 + y * .25, .22 + y * .18, .15 + y * .12] }, { g: normales(reduce(suelda(copa), 620)), tinte: 1, color: ([, y], n) => gris(cla(.42 + .4 * cla((y - .42) / .5) + .2 * n[1])) }]); }
{ const { L, imgs } = await lee('pino'), ag = L.find((x) => /Leaves/.test(x.mat)), tr = L.find((x) => /Bark/.test(x.mat));
  // Las normales de las ramas apuntan hacia fuera del árbol: así la copa recibe la luz como un volumen y no como láminas sueltas
  out.pino = monta([{ g: normales(reduce(suelda(tr), 110)), color: ([, y]) => [.36 + y * .1, .22 + y * .08, .16 + y * .06] }, { g: normales(suelda(ag, true)), tinte: 1, nor: ([x, y, z]) => norma([x, .16 + y * .18, z]), color: ([x, y, z]) => gris(cla(.4 + 1.55 * Math.hypot(x, z) + y * .28)) }]);
  out.tPino = await alfa(imgs['Leaf_Pine_C.png'], 256); }
{ const { L } = await lee('rocas'); L.slice(0, 5).forEach((r, k) => { out['roca' + k] = monta([{ g: normales(reduce(suelda(r), 170), 38), tinte: 1, color: ([, y], n) => gris(cla(.62 + .3 * y + .14 * n[1])) }], { base: .06 }); }); }
{ const { L, imgs } = await lee('helecho'); const g = suelda(L[0], true); out.helecho = monta([{ g: normales(g), tinte: 1, nor: ([x, , z]) => norma([x * .5, 1, z * .5]), color: ([x, , z]) => gris(cla(.4 + .9 * Math.hypot(x, z))) }]); out.tHelecho = await alfa(Object.values(imgs)[0], 256); }
{ const { L, imgs } = await lee('flores'); L.filter((x) => x.idx.length === 408).slice(0, 4).forEach((f, k) => { out['flor' + k] = monta([{ g: normales(suelda(f, true)), nor: () => [0, 1, 0], color: ([, y]) => gris(cla(.55 + y * .5)) }]); }); out.tFlor = await alfa(Object.values(imgs)[0], 256); }
writeFileSync(A, '// Generado por herramientas/hornea-modelos.mjs. Modelos de Quaternius, dominio público (CC0): https://poly.pizza/u/Quaternius\nexport const MODELOS = ' + JSON.stringify(out) + ';\n');
for (const k in out) console.log(k, out[k].t ? `${out[k].t} tri, ${out[k].n} vért` : (out[k].length / 1024).toFixed(1) + ' KB');
