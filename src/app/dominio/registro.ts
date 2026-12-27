import type { IdDoctrina } from './doctrinas';
import type { IdHallazgo } from './expediciones';
import type { IdReliquia } from './reliquias';

/**
 * Registro de la galaxia: lo importante que ha hecho cada jugador, a la vista de todos.
 * Cada persona publica sus últimas gestas. Las batallas y las colonias se deducen además de lo que ya se comparte, así que nadie desaparece del registro por no estar conectado.
 */
export type ClaseGesta = 'reliquia' | 'llega' | 'funda' | 'convence' | 'conquista' | 'saquea' | 'pierde' | 'pacto' | 'alianza' | 'era' | 'doctrina' | 'hallazgo';
const CLASES: ReadonlySet<string> = new Set<ClaseGesta>(['reliquia', 'llega', 'funda', 'convence', 'conquista', 'saquea', 'pierde', 'pacto', 'alianza', 'era', 'doctrina', 'hallazgo']);
/** `p` planeta, `o` plaza del otro, `v` la era, la doctrina o el hallazgo. `de` solo se escribe si la gesta es de otro: la de un robot que me ataca la publico yo. */
export interface Gesta { t: number; k: ClaseGesta; de?: number; p?: number; o?: number; v?: number | IdDoctrina | IdHallazgo | IdReliquia }
/** Una línea del registro. `pelea` es un combate que se está librando ahora. */
export interface Hecho { t: number; k: ClaseGesta | 'pelea' | 'piso' | 'faro'; de: number; p?: number; o?: number; v?: string }

/** Cuánto se guarda, en horas reales: en el ritmo rápido también son dos días de verdad. */
export const HORAS_REGISTRO = 48;
/** Gestas propias que se guardan y las que se publican. */
export const GESTAS = { guarda: 60, publica: 16 } as const;
const SOBRE_PLANETA: ReadonlySet<string> = new Set(['reliquia', 'funda', 'convence', 'conquista', 'saquea', 'pierde']);

/** Lo mismo contado por dos caminos tiene la misma clave. */
function clave(h: Hecho): string {
  if (SOBRE_PLANETA.has(h.k)) return `${h.de}.${h.p}.${Math.round(h.t)}`; if (h.k === 'pacto' || h.k === 'alianza') return `${h.k}.${[h.de, h.o ?? -1].sort((a, b) => a - b).join('.')}.${h.p ?? ''}.${Math.round(h.t / 30)}`; return `${h.k}.${h.de}.${h.v ?? ''}.${Math.round(h.t)}`;
}
/** Lee las gestas que publica otra persona. Lo que no se entiende se descarta. */
export function leeGestas(l: unknown, plaza: number, max: number = GESTAS.publica): Hecho[] {
  if (!Array.isArray(l)) return []; const n = (v: unknown): number | undefined => (Number.isInteger(v) ? (v as number) : undefined);
  return (l as Gesta[]).slice(-max).filter((g) => g && CLASES.has(g.k) && Number.isFinite(g.t)).map((g) => ({ t: g.t, k: g.k, de: n(g.de) ?? plaza, p: n(g.p), o: n(g.o), ...(g.v !== undefined ? { v: String(g.v).slice(0, 16) } : {}) }));
}
/** Junta lo que se sabe por varios caminos, de lo último a lo primero. Si algo está repetido, vale la primera versión. */
export function reune(l: readonly Hecho[], desde: number, hasta: number): Hecho[] {
  const m = new Map<string, Hecho>(); for (const h of l) { if (h.t < desde || h.t > hasta + 1) continue; const k = clave(h); if (!m.has(k)) m.set(k, h); } return [...m.values()].sort((a, b) => b.t - a.t || a.de - b.de);
}
