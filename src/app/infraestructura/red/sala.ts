import { claveTrato } from '../../aplicacion/puertos/red';
import { TAMANOS } from '../../dominio/catalogo';
import type { Universo } from '../../dominio/galaxia';
import type { JugadorRed, Relacion, Trato } from '../../dominio/partida';

/** Lo que se sabe de un universo. Cada dispositivo guarda una copia entera; las versiones permiten juntarlas en cualquier orden. */
export interface Sala {
  universo: Universo;
  plazas: Record<string, number>;
  jugadores: Record<string, JugadorRed & { v: number }>;
  tratos: Record<string, Trato & { v: number }>;
}
export const salaNueva = (universo: Universo): Sala => ({ universo, plazas: {}, jugadores: {}, tratos: {} });

/** Da la primera plaza libre, o la que ya tenía. -1 si está lleno. */
export function ocupa(s: Sala, uid: string): number {
  if (uid in s.plazas) return s.plazas[uid];
  const usadas = new Set(Object.values(s.plazas));
  for (let i = 0; i < TAMANOS[s.universo.tamano].plazas; i++) if (!usadas.has(i)) { s.plazas[uid] = i; return i; }
  return -1;
}
/** Añade a `a` lo que `b` tenga más nuevo. Devuelve si cambió algo. Mis datos solo los escribo yo. */
export function mezcla(a: Sala, b: Sala, yo: string): boolean {
  let cambia = false;
  for (const [k, n] of Object.entries(b.plazas)) if (!(k in a.plazas)) { a.plazas[k] = n; cambia = true; }
  for (const [k, j] of Object.entries(b.jugadores)) if (k !== yo && j.v > (a.jugadores[k]?.v ?? 0)) { a.jugadores[k] = j; cambia = true; }
  for (const [k, x] of Object.entries(b.tratos)) { const y = a.tratos[k]; if (!y || x.v > y.v || (x.v === y.v && x.nivel > y.nivel)) { a.tratos[k] = x; cambia = true; } }
  return cambia;
}
export function propone(s: Sala, de: string, a: string, tipo: Relacion): void {
  const k = claveTrato(de, a), [x, y] = [de, a].sort(), t = s.tratos[k]; s.tratos[k] = { a: x, b: y, nivel: t?.nivel ?? 1, propuesta: tipo, de, v: (t?.v ?? 0) + 1 };
}
export function contesta(s: Sala, yo: string, otro: string, si: boolean): void {
  const k = claveTrato(yo, otro), t = s.tratos[k]; if (!t || t.de === yo) return; s.tratos[k] = si ? { ...t, nivel: t.propuesta, v: t.v + 1 } : { ...t, propuesta: t.nivel, v: t.v + 1 };
}
const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
/** Lo que llega de otro navegador no es de fiar: se comprueba la forma y se descarta lo que no encaje. */
export function leeSala(x: unknown, codigo: string): Sala | null {
  if (!obj(x) || !obj(x['universo']) || !obj(x['plazas']) || !obj(x['jugadores']) || !obj(x['tratos'])) return null;
  const u = x['universo'] as unknown as Universo; if (u.codigo !== codigo || !(u.tamano in TAMANOS) || !num(u.semilla) || !num(u.creado) || !num(u.ritmo) || u.ritmo < 1 || u.ritmo > 100 || typeof u.nombre !== 'string') return null;
  const max = TAMANOS[u.tamano], ok = <T>(o: Record<string, unknown>, vale: (v: Record<string, unknown>, k: string) => boolean) => Object.fromEntries(Object.entries(o).filter(([k, v]) => obj(v) && vale(v, k)).slice(0, 2000)) as Record<string, T>;
  const plazas = Object.fromEntries(Object.entries(x['plazas']).filter(([, v]) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < max.plazas)) as Record<string, number>;
  const id = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < max.planetas;
  const jugadores = ok<Sala['jugadores'][string]>(x['jugadores'], (v, k) => v['uid'] === k && num(v['v']) && typeof v['nick'] === 'string' && v['nick'].length <= 24 && v['plaza'] === plazas[k] && Array.isArray(v['reclamos']) && v['reclamos'].every((r) => obj(r) && id(r['planeta']) && num(r['desde'])) && Array.isArray(v['vuelos']) && v['vuelos'].length < 10 && v['vuelos'].every((r) => obj(r) && id(r['a'])));
  const tratos = ok<Sala['tratos'][string]>(x['tratos'], (v, k) => num(v['v']) && typeof v['a'] === 'string' && typeof v['b'] === 'string' && claveTrato(v['a'], v['b']) === k && [1, 2, 3, 4].includes(v['nivel'] as number) && [1, 2, 3, 4].includes(v['propuesta'] as number));
  return { universo: { codigo, nombre: u.nombre.slice(0, 40), tamano: u.tamano, bots: !!u.bots, abierto: false, ritmo: u.ritmo, semilla: u.semilla, creado: u.creado, creador: String(u.creador) }, plazas, jugadores, tratos };
}
