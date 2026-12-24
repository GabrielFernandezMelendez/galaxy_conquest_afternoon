// Mallas ligeras: los mismos triángulos con muchos menos vértices que procesar.

/**
 * Esfera icosaédrica con los vértices compartidos. La de Three.js repite cada vértice unas seis veces.
 * Devuelve las posiciones y, por cada una de las 20 caras, sus índices: así cada trozo se puede descartar si no se ve.
 */
export function icoesfera(detalle) {
  const t = (1 + Math.sqrt(5)) / 2, V = [-1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1], I = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  const n = detalle + 1, pos = [], bordes = new Map(), caras = [], mez = (a, b, k) => a + (b - a) * k;
  for (let f = 0; f < 60; f += 3) {
    const [a, b, c] = [I[f], I[f + 1], I[f + 2]].map((i) => V.slice(i * 3, i * 3 + 3)), filas = [], cara = [];
    for (let i = 0; i <= n; i++) { const fila = [], m = n - i; for (let j = 0; j <= m; j++) {
      const p = [0, 1, 2].map((e) => { const u = mez(a[e], c[e], i / n), v = mez(b[e], c[e], i / n); return m ? mez(u, v, j / m) : u; }), l = Math.hypot(...p), q = p.map((x) => x / l), borde = !i || !j || j === m, k = borde ? q.map((x) => Math.round(x * 1e5)).join() : '';
      let id = borde ? bordes.get(k) : undefined; if (id === undefined) { id = pos.length / 3; pos.push(...q); if (borde) bordes.set(k, id); } fila.push(id); } filas.push(fila); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { cara.push(filas[i][j + 1], filas[i + 1][j], filas[i][j]); if (j < n - i - 1) cara.push(filas[i][j + 1], filas[i + 1][j + 1], filas[i + 1][j]); }
    caras.push(cara);
  }
  return { pos: Float32Array.from(pos), caras };
}

/** Junta los vértices que son iguales en todos sus atributos: se dibuja lo mismo procesando entre dos y cinco veces menos. */
export function suelda(T, g) {
  if (g.index) return g; const nombres = Object.keys(g.attributes), A = nombres.map((k) => g.attributes[k]), n = A[0].count, S = A.reduce((a, b) => a + b.itemSize, 0), K = new Int32Array(n * S), indice = new Uint32Array(n), queda = new Uint32Array(n);
  let tam = 1024; while (tam < n * 2) tam *= 2; const tabla = new Int32Array(tam).fill(-1); let q = 0;
  for (let i = 0; i < n; i++) {
    let h = 7, k = i * S; for (const a of A) for (let c = 0, j = i * a.itemSize; c < a.itemSize; c++) { const v = K[k++] = Math.round(a.array[j + c] * 1e4); h = Math.imul(h ^ v, 0x9e3779b1); h ^= h >>> 15; }
    let s = h & (tam - 1); for (; ;) { const o = tabla[s]; if (o < 0) { tabla[s] = q; indice[i] = q; queda[q++] = i; break; } const b = queda[o] * S, d = i * S; let c = 0; while (c < S && K[b + c] === K[d + c]) c++; if (c === S) { indice[i] = o; break; } s = (s + 1) & (tam - 1); }
  }
  const o = new T.BufferGeometry(); A.forEach((a, j) => { const s = a.itemSize, d = new a.array.constructor(q * s); for (let i = 0; i < q; i++) for (let c = 0; c < s; c++) d[i * s + c] = a.array[queda[i] * s + c]; o.setAttribute(nombres[j], new T.BufferAttribute(d, s, a.normalized)); });
  o.setIndex(new T.BufferAttribute(q < 65536 ? Uint16Array.from(indice) : indice, 1)); g.dispose(); return o;
}
