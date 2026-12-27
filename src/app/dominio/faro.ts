import { DIAS_TEMPORADA, Recurso } from './catalogo';
import { creaAzar, Universo } from './galaxia';

/**
 * El Faro: la obra de toda la galaxia en la segunda mitad de la temporada. Cinco pisos que se levantan con jornadas.
 * Una jornada son doce horas de lo que uno produce de un recurso, así que la de un imperio vale lo mismo que la de quien acaba de llegar.
 * Todo sale de lo que cada persona publica y, para los robots, de la semilla: todos los dispositivos ven el mismo Faro.
 */
export const PISOS = ['cimientos', 'torre', 'invernadero', 'lente', 'corona'] as const;
export type IdPiso = (typeof PISOS)[number];
export const DIA_FARO = 21, MINUTOS_JORNADA = 720;
/** Jornadas que pide cada piso por cada jugador que haya cuando se empieza. */
export const POR_JUGADOR = 7;
/** Lo que suma un piso a quien más ha puesto, en puntos del mapa. */
export const MAPA_PISO = 1;
/** Producción de más la temporada siguiente para quien ayudó, si se enciende. */
export const PREMIO_FARO = 3;
/** Lo menos que cuesta una jornada de cada recurso. */
export const MINIMO_JORNADA: Readonly<Record<Recurso, number>> = { cosecha: 500, cristal: 400, saber: 400, influencia: 40 };

/** Jornadas al día de un robot en cada racha. */
const RACHAS = [1, 1, 1, 1, 1, 2, 2, 3, 4, 4];

/** Un envío: cuándo, de quién y cuántas jornadas. */
export interface Aporte { t: number; plaza: number; n: number }
export interface Equipo { plazas: number[]; n: number; /** Cuándo llegó a esas jornadas: con un empate, gana quien llegó antes. */ t: number }
export interface Piso { id: IdPiso; meta: number; va: number; /** Cuándo se acabó. */ fin?: number; /** Plaza de quien se lo queda y equipos, de quien más ha puesto a quien menos. */ de?: number; equipos: Equipo[]; por: Map<number, number> }
export interface EstadoFaro { pisos: Piso[]; /** Piso en obras, o 5 si está encendido. */ en: number; encendido: number | null; /** Quién dio el último empujón. */ enciende?: number; ayudan: Set<number> }

/** Cada envío viaja como un solo número: el minuto y, en la última cifra, las jornadas. */
export const apuntaEnvio = (t: number, n: number): number => Math.floor(t) * 10 + n;
export const leeEnvios = (l: unknown, plaza: number): Aporte[] => (Array.isArray(l) ? l.slice(0, 24).flatMap((x) => { const n = Number(x) % 10; return Number.isFinite(Number(x)) && n > 0 && n < 5 ? [{ t: Math.floor(Number(x) / 10), plaza, n }] : []; }) : []);
/** Los robots mandan de una a cuatro jornadas al día, a una hora que sale de la semilla. Van por rachas de cuatro días: casi siempre hay alguno que lo da todo, así que ningún piso está ganado de antemano. */
export function enviosRobot(u: Pick<Universo, 'semilla'>, robots: ReadonlySet<number>): Aporte[] {
  const l: Aporte[] = []; for (const plaza of robots) { const azar = creaAzar((u.semilla ^ 0xfa20) + plaza * 7919); let racha = 1; for (let d = DIA_FARO - 1; d < DIAS_TEMPORADA; d++) { if (!((d + plaza) % 4)) racha = RACHAS[Math.floor(azar() * RACHAS.length)]; l.push({ t: Math.round((d + 0.05 + azar() * 0.9) * 1440), plaza, n: racha }); } } return l;
}
/**
 * Levanta el Faro con los envíos hechos hasta ahora. Lo que sobra de un piso pasa al siguiente.
 * `cuantos` dice cuántos jugadores había en un momento: quien llega después no encarece los pisos ya empezados. `socios`: parejas de aliados, que suman juntos.
 */
export function levanta(envios: readonly Aporte[], hasta: number, cuantos: (t: number) => number, socios: readonly (readonly [number, number])[]): EstadoFaro {
  const l = envios.filter((x) => x.t <= hasta && x.t >= (DIA_FARO - 1) * 1440).sort((a, b) => a.t - b.t || a.plaza - b.plaza), nuevo = (i: number, t: number): Piso => ({ id: PISOS[i], meta: POR_JUGADOR * Math.max(1, cuantos(t)), va: 0, equipos: [], por: new Map() }), pisos: Piso[] = [nuevo(0, (DIA_FARO - 1) * 1440)], ayudan = new Set<number>(), ultimo = pisos.map(() => new Map<number, number>());
  let encendido: number | null = null, enciende: number | undefined;
  for (const x of l) { let n = x.n; if (encendido !== null) break; ayudan.add(x.plaza); while (n > 0) { const p = pisos[pisos.length - 1], cabe = Math.min(n, p.meta - p.va); p.va += cabe; n -= cabe; p.por.set(x.plaza, (p.por.get(x.plaza) ?? 0) + cabe); (ultimo[pisos.length - 1] ??= new Map()).set(x.plaza, x.t); if (p.va < p.meta) break; p.fin = x.t; if (pisos.length === PISOS.length) { encendido = x.t; enciende = x.plaza; break; } pisos.push(nuevo(pisos.length, x.t)); } }
  const de = new Map<number, number>(), raiz = (a: number): number => { const b = de.get(a) ?? a; return b === a ? a : raiz(b); }; for (const [a, b] of socios) { const x = raiz(a), y = raiz(b); if (x !== y) de.set(Math.max(x, y), Math.min(x, y)); }
  for (const [i, p] of pisos.entries()) { const m = new Map<number, Equipo>(); for (const [plaza, n] of p.por) { const e = m.get(raiz(plaza)) ?? { plazas: [], n: 0, t: 0 }; e.plazas.push(plaza); e.n += n; e.t = Math.max(e.t, ultimo[i]?.get(plaza) ?? 0); m.set(raiz(plaza), e); } for (const e of m.values()) e.plazas.sort((a, b) => (p.por.get(b) ?? 0) - (p.por.get(a) ?? 0) || a - b); p.equipos = [...m.values()].sort((a, b) => b.n - a.n || a.t - b.t || Math.min(...a.plazas) - Math.min(...b.plazas)); if (p.fin !== undefined) p.de = p.equipos[0]?.plazas[0]; }
  const en = encendido !== null ? PISOS.length : pisos.length - 1; return { pisos, en, encendido, ...(enciende !== undefined ? { enciende } : {}), ayudan };
}
