import type { IdNave, Recurso } from './catalogo';
import { IdVecino, limpia } from './encargos';
import { Mercancia, MERCANCIAS, VALE } from './rutas';

/**
 * Expediciones fuera del mapa. Van dos habitantes en una nave, solo una expedición a la vez, y siempre vuelven.
 * Lo que traen equivale a unos minutos de producción: es un extra pequeño para quien entra a menudo, no una forma de ganar.
 */
export type IdDestino = 'escarcha' | 'murmullo' | 'dormida';
/** Recuerdos para la vitrina. No dan ninguna ventaja y se conservan entre temporadas. */
export const HALLAZGOS = ['flor', 'geoda', 'globo', 'caja', 'medusa', 'caracola', 'robot', 'regadera', 'reloj'] as const;
export type IdHallazgo = (typeof HALLAZGOS)[number];
export interface Destino {
  /** Minutos de juego que dura. */ readonly min: number; /** Minutos de producción a los que equivale lo que traen, y lo mínimo que vale, en cosecha. */ readonly paga: number; readonly minimo: number;
  /** Cómo se reparte ese valor. Sin reparto, igual que lo que produces. */ readonly reparto?: Partial<Record<Mercancia, number>>;
  /** Probabilidad de volver con un hallazgo. */ readonly suerte: number; /** A quién se le da bien. */ readonly aptos: readonly IdVecino[]; readonly hallazgos: readonly IdHallazgo[];
}
export const DESTINOS: Readonly<Record<IdDestino, Destino>> = {
  escarcha: { min: 120, paga: 12, minimo: 60, reparto: { cristal: 0.8, cosecha: 0.2 }, suerte: 0.25, aptos: ['odo', 'cosmo'], hallazgos: ['flor', 'geoda', 'globo'] },
  murmullo: { min: 480, paga: 40, minimo: 240, reparto: { saber: 0.8, cristal: 0.2 }, suerte: 0.6, aptos: ['pia', 'mei'], hallazgos: ['caja', 'medusa', 'caracola'] },
  dormida: { min: 1200, paga: 80, minimo: 480, suerte: 1, aptos: ['tila', 'cosmo'], hallazgos: ['robot', 'regadera', 'reloj'] },
};
export const IDS_DESTINO = Object.keys(DESTINOS) as IdDestino[];
/** Cosas que pueden pasar a mitad de camino en cada destino. */
export const SUCESOS = 2;
/** Arriesgarse sale bien 6 de cada 10 veces, y una más por cada persona a la que se le da bien el sitio. De media compensa un poco. */
export const RIESGO = { base: 0.6, apto: 0.1, bien: 1.4, mal: 0.5 } as const;
/** Luceros cuando tocaría un hallazgo de ese sitio y ya están los tres. */
export const LUCEROS_REPETIDO = 3;

export type Botin = Partial<Record<Recurso, number>>;
export type Pareja = readonly [IdVecino, IdVecino];
/** `dado` decide si el riesgo sale bien y `azar`, si hay hallazgo y cuál. Se echan al salir: recargar la página no cambia nada. */
export interface Expedicion { d: IdDestino; van: Pareja; nave: IdNave; sale: number; llega: number; premio: Botin; suceso: number; dado: number; azar: number; arriesga?: boolean; avisado?: boolean }
/** Lo que se cuenta al volver. `bien` es `null` si fueron a lo seguro. */
export interface Vuelta { d: IdDestino; van: Pareja; suceso: number; bien: boolean | null; premio: Botin; hallazgo: IdHallazgo | null; luceros: number }

export const aptos = (d: IdDestino, van: readonly IdVecino[]): IdVecino[] => van.filter((v) => DESTINOS[d].aptos.includes(v));
export const exito = (d: IdDestino, van: readonly IdVecino[]): number => RIESGO.base + RIESGO.apto * aptos(d, van).length;
export const mitad = (e: Expedicion): number => (e.sale + e.llega) / 2;
const total = (r: Readonly<Record<Recurso, number>>): number => MERCANCIAS.reduce((a, k) => a + r[k] * VALE[k], 0);
/** Lo que traerían hoy, según lo que se produce. */
export function promete(d: IdDestino, ritmo: Readonly<Record<Recurso, number>>): Botin {
  const x = DESTINOS[d], t = total(ritmo), v = Math.max(x.minimo, t * x.paga), b: Botin = {};
  for (const k of MERCANCIAS) { const parte = x.reparto ? (x.reparto[k] ?? 0) : t > 0 ? (ritmo[k] * VALE[k]) / t : 1 / 3, n = limpia((v * parte) / VALE[k]); if (n > 0) b[k] = n; } return b;
}
export function resuelve(e: Expedicion, tengo: readonly IdHallazgo[]): Vuelta {
  const x = DESTINOS[e.d], bien = e.arriesga ? e.dado < exito(e.d, e.van) : null, k = bien === null ? 1 : bien ? RIESGO.bien : RIESGO.mal, hay = e.azar < x.suerte, faltan = x.hallazgos.filter((h) => !tengo.includes(h));
  return { d: e.d, van: e.van, suceso: e.suceso, bien, premio: Object.fromEntries(Object.entries(e.premio).map(([r, v]) => [r, limpia(v * k)])), hallazgo: hay && faltan.length ? faltan[Math.floor((e.azar / x.suerte) * faltan.length)] : null, luceros: hay && !faltan.length ? LUCEROS_REPETIDO : 0 };
}
