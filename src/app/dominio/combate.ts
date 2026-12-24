import { ANIMO_INSIGNIA, Caza, CAZAS, IdCaza, RETIRADA, SEGUNDOS, SIN_RETORNO, TORRES } from './catalogo';
import { creaAzar } from './galaxia';

export type Escuadra = Partial<Record<IdCaza, number>>;
/** Niveles sumados de láser, escudo y misiles en un planeta. */
export interface Torres { l: number; e: number; m: number }
/**
 * Todo lo que hace falta para repetir una batalla. Con los mismos datos, cualquier dispositivo ve la misma pelea. `de` y `contra` son plazas.
 * `v` marca las reglas con las que se libró: sin ella es de antes de que hubiera retiradas y se resolvía en el momento.
 */
export interface Batalla { id: string; planeta: number; t: number; de: number; contra: number; atq: Escuadra; def: Escuadra; torres: Torres; botin: number; v?: 2; temple?: Temple }
/** Aguante de las naves de quien ataca, de las de quien defiende y de sus torres, si alguna doctrina lo cambia. */
export type Temple = [atacan: number, defienden: number, torres: number];
/** Bando 0 ataca, 1 defiende. */
export type Bando = 0 | 1;
export type IdUnidad = IdCaza | 'laser' | 'misiles';
export interface Baja { bando: Bando; id: IdUnidad; n: number; ronda: number }
/** `sinRetorno`: quien pierde no llegó a retirarse y se queda sin esas naves. */
export interface Desenlace { gana: Bando; rondas: number; aguante: [number, number][]; caidas: Baja[]; bajas: [Escuadra, Escuadra]; sinRetorno: boolean }
interface Unidad { id: IdUnidad; n: number; vida: number; max: number; ataque: number; peso: number }

export const CAZA = Object.fromEntries(CAZAS.map((c) => [c.id, c])) as Record<IdCaza, Caza>;
const ids = CAZAS.map((c) => c.id), RONDAS = 40, RELEVO = 8;
/** El orden en que reciben: el guardián protege a los demás y las torres caen al final. */
const FRENTE: readonly IdUnidad[] = ['guardian', 'centella', 'martillo', 'aurora', 'insignia', 'laser', 'misiles'];

export const cuantas = (e: Escuadra): number => ids.reduce((a, k) => a + (e[k] ?? 0), 0);
export const plazas = (e: Escuadra): number => ids.reduce((a, k) => a + (e[k] ?? 0) * CAZA[k].plazas, 0);
export const fuerza = (e: Escuadra): number => ids.reduce((a, k) => a + (e[k] ?? 0) * CAZA[k].fuerza, 0);
export const fuerzaTorres = (t: Torres): number => t.l * TORRES.laser.fuerza + t.e * TORRES.escudo.fuerza + t.m * TORRES.misiles.fuerza;
/** Suma o resta dos escuadras sin dejar ceros ni negativos. */
export function junta(a: Escuadra, b: Escuadra, k = 1): Escuadra { const r: Escuadra = {}; for (const id of ids) { const n = (a[id] ?? 0) + k * (b[id] ?? 0); if (n > 0) r[id] = n; } return r; }
export const semilla = (txt: string): number => { let h = 2166136261; for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619); return h | 0; };

/** Resuelve la batalla por rondas. Función pura: ni reloj ni azar del sistema. */
export function pelea(b: Pick<Batalla, 'id' | 'atq' | 'def' | 'torres' | 'v' | 'temple'>): Desenlace {
  const azar = creaAzar(semilla(b.id)), [kA, kD, kT] = b.temple ?? [1, 1, 1], forma = (e: Escuadra, k: number): Unidad[] => FRENTE.flatMap((id) => id in CAZA ? Array.from({ length: e[id as IdCaza] ?? 0 }, (_, n) => { const c = CAZA[id as IdCaza]; return { id, n, vida: c.vida * k, max: c.vida * k, ataque: c.ataque, peso: c.fuerza }; }) : []);
  const torre = (id: 'laser' | 'misiles', nv: number): Unidad[] => (nv ? [{ id, n: 0, vida: TORRES[id].vida * nv * kT, max: TORRES[id].vida * nv * kT, ataque: TORRES[id].ataque * nv, peso: TORRES[id].fuerza * nv }] : []);
  const lado = [forma(b.atq, kA), [...forma(b.def, kD), ...torre('laser', b.torres.l), ...torre('misiles', b.torres.m)]], bajas: [Escuadra, Escuadra] = [{}, {}], caidas: Baja[] = [], aguante: [number, number][] = [[1, 1]];
  let escudo = b.torres.e * TORRES.escudo.vida * kT; const total = [suma(lado[0]), suma(lado[1]) + escudo], vivas = (i: Bando) => lado[i].filter((u) => u.vida > 0);
  // Retirada: el primer bando que pierde demasiado se va. La suerte se echa aparte para no cambiar las batallas antiguas
  const suerte = creaAzar(semilla(b.id + '!'))() < SIN_RETORNO, blindaje = escudo, pesa = (i: Bando) => vivas(i).reduce((a, u) => a + u.peso, 0) + (i && blindaje ? b.torres.e * TORRES.escudo.fuerza * (escudo / blindaje) : 0), entero = [pesa(0), pesa(1)];
  let ronda = 0, huye: Bando | null = null;
  while (ronda < RONDAS && vivas(0).length && (vivas(1).length || escudo > 0)) {
    ronda++; const golpe = ([0, 1] as const).map((i) => { let normal = 0, pesado = 0; for (const u of vivas(i)) { const d = u.ataque * 0.32 * (0.75 + azar() * 0.5); if (u.id === 'martillo' && !i) pesado += d; else normal += d; } const k = (huye === i ? 0.35 : 1) * (vivas(i).some((u) => u.id === 'insignia') ? ANIMO_INSIGNIA : 1); return { normal: normal * k, pesado: pesado * k }; });
    for (const i of [0, 1] as const) {
      const o = (1 - i) as Bando; let { normal, pesado } = golpe[i];
      if (o === 1 && escudo > 0) { const c = Math.min(escudo, normal + pesado), k = 1 - c / (normal + pesado || 1); escudo -= c; normal *= k; pesado *= k; }
      // El martillo va a por las torres y les hace la mitad más de daño; lo que sobra se reparte como el resto
      const torres = vivas(o).filter((u) => u.id === 'laser' || u.id === 'misiles'); let q = pesado * 1.5; for (const u of torres) { const d = Math.min(u.vida, q); u.vida -= d; q -= d; } normal += torres.length ? q / 1.5 : pesado;
      for (const u of vivas(o)) { if (normal <= 0) break; const d = Math.min(u.vida, normal); u.vida -= d; normal -= d; }
    }
    for (const i of [0, 1] as const) { for (const u of lado[i]) if (u.vida <= 0 && u.max) { caidas.push({ bando: i, id: u.id, n: u.n, ronda }); u.max = 0; if (u.id in CAZA) { const k = u.id as IdCaza; bajas[i][k] = (bajas[i][k] ?? 0) + 1; } }
      for (const a of vivas(i)) if (a.id === 'aurora') { const h = vivas(i).filter((u) => u.id in CAZA && u.vida < u.max).sort((x, y) => x.vida / x.max - y.vida / y.max)[0]; if (h) h.vida = Math.min(h.max, h.vida + RELEVO); } }
    aguante.push([suma(lado[0]) / (total[0] || 1), (suma(lado[1]) + escudo) / (total[1] || 1)]);
    if (b.v && huye === null) { const p = entero.map((x, i) => (x ? 1 - pesa(i as Bando) / x : 1)); if (Math.max(...p) >= RETIRADA) { huye = p[0] >= p[1] ? 0 : 1; if (!suerte) break; } }
  }
  const gana: Bando = huye !== null ? ((1 - huye) as Bando) : vivas(0).length && !vivas(1).length && escudo <= 0 ? 0 : 1, sinRetorno = huye !== null && suerte;
  if (sinRetorno && huye !== null) for (const u of vivas(huye)) { caidas.push({ bando: huye, id: u.id, n: u.n, ronda }); if (u.id in CAZA) bajas[huye][u.id as IdCaza] = (bajas[huye][u.id as IdCaza] ?? 0) + 1; }
  return { gana, rondas: ronda, aguante, caidas, bajas, sinRetorno };
}
const suma = (l: Unidad[]): number => l.reduce((a, u) => a + Math.max(0, u.vida), 0);

/** Segundos reales que dura una batalla. Las antiguas se resolvían en el momento. */
export function segundos(b: Batalla, r = pelea(b)): number { return b.v ? Math.round(Math.min(SEGUNDOS.max, Math.max(SEGUNDOS.min, SEGUNDOS.base + SEGUNDOS.ronda * r.rondas + SEGUNDOS.tamano * Math.log2(1 + (fuerza(b.atq) + fuerza(b.def) + fuerzaTorres(b.torres)) / 40)))) : 0; }

/** Probabilidad de ganar un ataque, probando varias peleas posibles. */
export function pronostico(atq: Escuadra, def: Escuadra, torres: Torres, temple?: Temple): number { let g = 0; for (let i = 0; i < 12; i++) if (pelea({ id: 'p' + i, atq, def, torres, v: 2, ...(temple ? { temple } : {}) }).gana === 0) g++; return g / 12; }

/** Reparte unas plazas de hangar en una escuadra variada. */
export function creaEscuadra(n: number, azar: () => number): Escuadra {
  const e: Escuadra = {}; let q = Math.max(1, Math.round(n)); const mete = (id: IdCaza) => { if (CAZA[id].plazas <= q) { e[id] = (e[id] ?? 0) + 1; q -= CAZA[id].plazas; } };
  while (q > 0) { const a = azar(); if (q > 6 && a < 0.3) mete('martillo'); else if (q > 3 && a < 0.55) mete('guardian'); else if (q > 4 && a < 0.68) mete('aurora'); else mete('centella'); } return e;
}
