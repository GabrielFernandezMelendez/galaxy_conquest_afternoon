import { Edificio, NIVEL_MAX } from './catalogo';
import { cuantas, Escuadra, Torres } from './combate';
import type { Azar } from './galaxia';
import type { Sitio } from './partida';

/**
 * Lo construido en un planeta, en dos caracteres por parcela: letra del edificio y nivel. Así cabe en la ficha pública
 * de cada jugador y cualquiera puede acercarse a mirar.
 */
const LETRA: Record<Edificio, string> = { hogar: 'h', huerto: 'u', mina: 'm', lab: 'l', puerto: 'p', embajada: 'e', laser: 't', escudo: 's', misiles: 'x', hangar: 'g' };
const DE_LETRA = Object.fromEntries(Object.entries(LETRA).map(([e, l]) => [l, e])) as Record<string, Edificio>;

/** Cadena vacía si no hay nada en pie. Lo que está en obras por primera vez no cuenta. */
export const apunta = (l: readonly Sitio[]): string => (l.some((s) => s.nv) ? l.map((s) => (s.e && s.nv ? LETRA[s.e] + s.nv : '--')).join('') : '');
export function leeCiudad(txt: string, n: number): Sitio[] { return Array.from({ length: n }, (_, i) => { const e = DE_LETRA[txt[i * 2]], nv = Math.min(NIVEL_MAX, Number(txt[i * 2 + 1]) || 0); return e && nv ? { e, nv } : { e: null, nv: 0 }; }); }

/** Ciudad de un robot: sus torres son las que cuentan en la batalla y el resto crece con los días. `entera` incluye también lo que no es defensa. */
export function ciudadRobot(n: number, { def, torres }: { def: Escuadra; torres: Torres }, dia: number, azar: Azar, entera = true): Sitio[] {
  const l: Sitio[] = Array.from({ length: n }, () => ({ e: null, nv: 0 })), base: Edificio[] = n > 6 ? ['puerto', 'hogar', 'huerto', 'mina'] : ['hogar'], libres = [3, 5, 6, 7, 8, 9, 10, 11, 1, 2, 4, 0].filter((i) => i < n), nivel = () => Math.min(NIVEL_MAX, 1 + Math.floor(dia / 9 + azar() * 1.4));
  // Primero las torres: tienen que caber todas
  for (const [e, total] of [['laser', torres.l], ['misiles', torres.m], ['escudo', torres.e]] as const) for (let q = total; q > 0 && libres.length; q -= NIVEL_MAX) l[libres.shift() as number] = { e, nv: Math.min(NIVEL_MAX, q) };
  if (!entera) return l; const quedan = l.map((s, i) => (s.e ? -1 : i)).filter((i) => i >= 0), pon = (e: Edificio) => { const i = quedan.shift(); if (i !== undefined) l[i] = { e, nv: nivel() }; };
  for (const e of base) pon(e); if (n > 6 && cuantas(def)) pon('hangar'); const mas: Edificio[] = ['huerto', 'mina', 'lab', 'hogar', 'embajada']; for (let i = Math.min(quedan.length, Math.floor(dia / 5 + azar() * 2)); i > 0; i--) pon(mas[Math.floor(azar() * mas.length)]); return l;
}
