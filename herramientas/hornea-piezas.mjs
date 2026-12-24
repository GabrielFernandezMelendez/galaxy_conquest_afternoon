// Convierte las piezas de los packs espaciales (Quaternius «Ultimate Space Kit» y Kay Lousberg «Space Bits», CC0, poly.pizza) en un módulo ligero.
// Cada triángulo guarda un papel (cáscara, junta, oscuro, cristal, acento…) en vez de un color: así el juego las pinta con su propia paleta.
// Uso: node herramientas/hornea-piezas.mjs <carpeta con los .glb> <salida.js> [combate]
// Con «combate» hornea naves de guerra y torretas: esos modelos no llevan textura, así que el papel sale del nombre o el color del material.
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import sharp from 'sharp';
import { readdirSync, writeFileSync } from 'node:fs';
const [, , DE, A, LOTE] = process.argv, io = new NodeIO(); await S.ready;
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), arch = (id) => readdirSync(DE).find((f) => f.endsWith(`_${id}.glb`) || f === id + '.glb');
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
// Papeles: 0 cáscara, 1 junta, 2 oscuro, 3 cristal, 4 acento cálido, 5 acento frío, 6 plata
const Q = (c) => { const [h, s, l] = hsl(c); return s > .35 ? (h > 150 && h < 260 ? 5 : 4) : l > .56 ? 0 : l > .4 ? 1 : l > .3 ? 2 : 3; };
const K = (c) => { const [h, s, l] = hsl(c); return s > .4 && (h < 60 || h > 330) ? 4 : s > .4 ? 5 : l > .7 ? 0 : l > .42 ? 6 : 2; };
const mats = (t) => (c, m) => { const k = Object.keys(t).find((x) => m.name.includes(x)); return k ? t[k] : 1; };
const COMBATE = {
  caza: ['8G2xUSbSQT', Q], doble: ['9teac58P9uv', mats({ mat8: 4, mat23: 2, mat24: 5, mat25: 5 })], ala: ['ud8Y8uanwm', mats({ '.003': 0, '.004': 4, '.005': 3 })],
  sensor: ['diV_lzJhYgF', mats({ mat23: 3, mat17: 2, mat22: 1, mat15: 0, mat16: 6, mat5: 5 }), 0, 4200], capitana: ['d0P6-jqeIzK', mats({ mat17: 2, mat4: 5, mat12: 4, mat14: 4, mat21: 0, mat19: 1, mat15: 0, mat16: 6, mat13: 4, mat23: 3, mat1: 3 }), 0, 9000, Math.PI],
  torreta: ['hThPXDCbwl', mats({ Black: 2, Orange: 4, LightGrey: 0, Grey: 6 })], canon: ['mNJ6poH7Cp', mats({ Black: 2, Orange: 4, LightGrey: 0, Grey: 6 })], misiles: ['RqnAj5N9fL', mats({ RedHead: 5, YellowGuns: 4, Yellow: 1, GrayGuns: 3, Gray: 0, Black: 2 })],
  pilar: ['UzYErR2YTd', mats({ BlueStorage: 5, Blue: 4, Gray: 0 })], pista: ['847e', K], deposito: ['7d4f', K], tejado: ['69e7', K],
};
const PIEZAS = LOTE === 'combate' ? COMBATE : {
  grande: ['f8e0', Q], domo: ['5ef5', Q], antena: ['f11f', Q], radar: ['ac21', Q], panel: ['2ef8', Q], paneles: ['897e', Q], rizos: ['385b', Q],
  rover: ['7992', Q, 0, 2600], roverlargo: ['d2dd', Q, 0, 2800], roverbola: ['0fb7', Q, 0, 2400], camion: ['7265', K, 0, 2200],
  burbuja: ['0843', Q, 0, 1800], flecha: ['e881', Q, 0, 2400], raya: ['fb4a', Q, 0, 2400], insecto: ['9dd5', Q, 0, 2400],
  taladro: ['1840', K, /structure/], broca: ['1840', K, /module/], molino: ['754e', K, /tall$/], aspas: ['754e', K, /fan/], carga: ['18f6', K, /stacked/], cajon: ['18f6', K, /cargo_A$/],
};
const out = {};
for (const [n, [id, papel, filtro, tope, giro]] of Object.entries(PIEZAS)) {
  const d = await io.read(`${DE}/${arch(id)}`), im = new Map(); for (const t of d.getRoot().listTextures()) im.set(t, await sharp(Buffer.from(t.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  // Vértices soldados por posición, y triángulos con su papel
  const V = [], ix = new Map(); let T = []; const add = (v) => { const k = v.map((x) => Math.round(x * 1e3)).join(); if (!ix.has(k)) { ix.set(k, V.length); V.push(v); } return ix.get(k); };
  for (const o of d.getRoot().listNodes()) { const m = o.getMesh(); if (!m || (filtro && !filtro.test(o.getName()))) continue; const M = o.getWorldMatrix(), vec = []; for (const p of m.listPrimitives()) { const P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices()?.getArray() ?? Uint32Array.from({ length: P.getCount() }, (_, i) => i), mt = p.getMaterial(), r = im.get(mt.getBaseColorTexture()), liso = { name: mt.getName(), c: mt.getBaseColorFactor().slice(0, 3).map((x) => x ** (1 / 2.2) * 255) }; for (let t = 0; t < I.length; t += 3) { let u = 0, v = 0; const tri = [0, 1, 2].map((k) => { P.getElement(I[t + k], vec); const w = [0, 1, 2].map((c) => M[c] * vec[0] + M[4 + c] * vec[1] + M[8 + c] * vec[2] + M[12 + c]); if (r) U.getElement(I[t + k], vec); u += vec[0] / 3; v += vec[1] / 3; return add(w); }); if (new Set(tri).size < 3) continue; if (!r) { T.push([...tri, papel(liso.c, liso)]); continue; } const f = (x, n) => Math.min(n - 1, Math.max(0, Math.floor((x - Math.floor(x)) * n))), k = (f(v, r.info.height) * r.info.width + f(u, r.info.width)) * 4; T.push([...tri, papel([r.data[k], r.data[k + 1], r.data[k + 2]])]); } } }
  // Aligera hasta `tope` triángulos, papel por papel y sin tocar los bordes para que no se abran grietas
  if (tope && T.length > tope) { const antes = T.length, P = new Float32Array(V.flat()), k = tope / antes, U = []; for (const r of new Set(T.map((t) => t[3]))) { const I = new Uint32Array(T.filter((t) => t[3] === r).flatMap((t) => t.slice(0, 3))), [J] = S.simplify(I, P, 3, Math.floor(I.length * k / 3) * 3, .03, ['LockBorder']); for (let i = 0; i < J.length; i += 3) U.push([J[i], J[i + 1], J[i + 2], r]); } T = U; console.log('  ', antes, '->', T.length); }
  // Centrada en planta y con la base en y=0
  const mn = [0, 1, 2].map((c) => Math.min(...V.map((v) => v[c]))), mx = [0, 1, 2].map((c) => Math.max(...V.map((v) => v[c]))), cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2; for (const v of V) { v[0] -= cx; v[1] -= mn[1]; v[2] -= cz; if (giro) { v[0] *= -1; v[2] *= -1; } }
  // Oclusión: cuánta bóveda ve cada cara. Oscurece rincones y da asiento a las piezas
  const F = T.map(([a, b, c]) => { const A = V[a], u = V[b].map((x, i) => x - A[i]), w = V[c].map((x, i) => x - A[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; }), un = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const choca = (o, r, lejos) => { for (const [a, b, c] of T) { const A = V[a], B = V[b], C = V[c], ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2], fx = C[0] - A[0], fy = C[1] - A[1], fz = C[2] - A[2], px = r[1] * fz - r[2] * fy, py = r[2] * fx - r[0] * fz, pz = r[0] * fy - r[1] * fx, D = ex * px + ey * py + ez * pz; if (Math.abs(D) < 1e-9) continue; const i = 1 / D, sx = o[0] - A[0], sy = o[1] - A[1], sz = o[2] - A[2], u = (sx * px + sy * py + sz * pz) * i; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (r[0] * qx + r[1] * qy + r[2] * qz) * i; if (v < 0 || u + v > 1) continue; const t = (fx * qx + fy * qy + fz * qz) * i; if (t > 1e-3 && t < lejos) return true; } return false; };
  const dirs = Array.from({ length: 20 }, (_, i) => { const y = 1 - 2 * (i + .5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), de = V.map(() => []); T.forEach((t, i) => { for (let k = 0; k < 3; k++) de[t[k]].push(i); }); const alto = mx[1] - mn[1], lejos = Math.max(mx[0] - mn[0], alto, mx[2] - mn[2]) * .45;
  const P = [], N = [], R = [], O = [], I = [], M = new Map(), lim = Math.cos(48 * Math.PI / 180);
  T.forEach((t, i) => { const f = un(F[i]); for (let k = 0; k < 3; k++) { const s = [0, 0, 0]; for (const j of de[t[k]]) { const h = un(F[j]); if (h[0] * f[0] + h[1] * f[1] + h[2] * f[2] > lim) for (let c = 0; c < 3; c++) s[c] += F[j][c]; } const nn = un(s), key = t[k] + '|' + t[3] + '|' + nn.map((x) => x.toFixed(1)).join(); if (!M.has(key)) { const v = V[t[k]], o = v.map((x, c) => x + nn[c] * alto * .006); let li = 0, to = 0; for (const r of dirs) { const c = r[0] * nn[0] + r[1] * nn[1] + r[2] * nn[2]; if (c < .1) continue; to += c; if (!choca(o, r, lejos) && !(r[1] < 0 && o[1] < alto * .35)) li += c; } M.set(key, P.length / 3); P.push(...v); N.push(...nn); R.push(t[3]); O.push(Math.min(1, .35 + .75 * li / to)); } I.push(M.get(key)); } });
  const m = Math.max(...P.map(Math.abs)); out[n] = { n: R.length, m, d: [mx[0] - mn[0], alto, mx[2] - mn[2]].map((x) => +x.toFixed(2)), p: b64(Int16Array.from(P, (v) => Math.round(v / m * 32767))), N: b64(Int8Array.from(N, (v) => Math.round(v * 127))), r: b64(Uint8Array.from(R)), o: b64(Uint8Array.from(O, (v) => Math.round(v * 255))), i: b64(Uint16Array.from(I)) };
  console.log(n, out[n].d.join('×'), T.length, 'tri', R.length, 'vért');
}
writeFileSync(A, '// Generado por herramientas/hornea-piezas.mjs. ' + (LOTE === 'combate' ? 'CC BY 3.0: naves de mastjie, Aaron Clifford, akushal_hin, Danni Bittman y Jacques Fourie, y defensas de Zsky. CC0: Quaternius y Kay Lousberg.' : 'Piezas de Quaternius y Kay Lousberg, dominio público (CC0).') + ' https://poly.pizza\nexport const ' + (LOTE === 'combate' ? 'COMBATE' : 'PIEZAS') + ' = ' + JSON.stringify(out) + ';\n');
