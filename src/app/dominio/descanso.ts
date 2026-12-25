import type { Universo } from './galaxia';

export const HORAS_DESCANSO = 8;
const DIA = 1440, LARGO = HORAS_DESCANSO * 60, POCO = 1e-6;
/**
 * Ocho horas reales al día en las que nadie puede pelear contigo ni tú con nadie. En el ritmo rápido también son ocho horas reales.
 * `m` es el minuto del día (en UTC) en que empieza, para que todos los dispositivos calculen lo mismo.
 * Un cambio vale a partir de `desde` (minutos de juego); hasta entonces sigue el de `antes`. `corte`: momento en que se acabó antes de tiempo.
 */
export interface Descanso { m: number; desde: number; antes?: number; corte?: number }
type Reloj = Pick<Universo, 'creado' | 'ritmo'>;

const real = (u: Reloj, t: number): number => u.creado / 60000 + t / u.ritmo, juego = (u: Reloj, r: number): number => (r - u.creado / 60000) * u.ritmo;
/** Momento (en minutos de juego) en que acaba el descanso que hay en `t`. Si en `t` no se descansa, devuelve `t`. */
export function finDescanso(d: Descanso | null | undefined, u: Reloj, t: number): number {
  const m = d && (t >= d.desde ? d.m : d.antes); if (!d || m === undefined || m === null) return t;
  const r = real(u, t), va = (((r - m) % DIA) + DIA) % DIA; if (va >= LARGO - POCO) return t;
  const empezo = r - va; if (d.corte !== undefined && d.corte <= t && real(u, d.corte) >= empezo - POCO) return t; return juego(u, empezo + LARGO);
}
/** Cambia la hora de empezar. No toca el descanso de hoy: vale a partir de `desde`. */
export const cambia = (d: Descanso | null, m: number, t: number, desde: number): Descanso => { const ahora = d ? (t >= d.desde ? d.m : d.antes) : undefined; return { m, desde, ...(ahora !== undefined ? { antes: ahora } : {}), ...(d?.corte !== undefined ? { corte: d.corte } : {}) }; };
