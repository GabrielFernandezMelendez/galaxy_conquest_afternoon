import { AVISO_RUPTURA, ESPERA_VISITA } from './catalogo';
import { ESPERA_CAMBIO, Mercancia, valido } from './rutas';

/**
 * La relación entre dos jugadores es una lista de actos. Cada uno escribe solo los suyos y el estado sale de leer los dos a la vez,
 * así que los dos dispositivos llegan a lo mismo sin servidor.
 */
export type ClaseActo = 'msg' | 'visita' | 'acoge' | 'vete' | 'ataca' | 'pacto' | 'alianza' | 'si' | 'no' | 'rompe' | 'sale' | 'devuelve' | 'cambio';
/** `p` planeta, `v` porcentaje para quien no es dueño del planeta, `r` acto al que responde, `x` texto. En un cambio se dan `v` de `da`, se piden `w` de `pide` y la nave tarda `m` minutos en ir. */
export interface Acto { id: string; t: number; k: ClaseActo; p?: number; v?: number; r?: string; x?: string; da?: Mercancia; pide?: Mercancia; w?: number; m?: number }
/** 0 soy yo, 1 es el otro. */
export type Lado = 0 | 1;
export interface Linea extends Acto { de: Lado }
export interface Visita { id: string; de: Lado; p: number; t: number; estado: 'espera' | 'acoge' | 'vete' | 'ataca' }
export interface Pacto { p: number; v: number; desde: number; fin: number | null; id: string }
export interface Propuesta { id: string; de: Lado; p?: number; v?: number; t: number }
/** Oferta de cambio. `cuando` es el momento de la respuesta. */
export interface Cambio { id: string; de: Lado; t: number; da: Mercancia; v: number; pide: Mercancia; w: number; m: number; estado: 'espera' | 'si' | 'no' | 'caduca'; cuando: number }
export interface Charla { cambios: Cambio[]; hilo: Linea[]; visitas: Visita[]; pactos: Pacto[]; propuesta: Propuesta | null; general: { desde: number; fin: number | null; id: string } | null; propuestaGeneral: Propuesta | null }

export function lee(mios: readonly Acto[], suyos: readonly Acto[], ahora: number): Charla {
  // Los relojes de dos móviles no van iguales: una respuesta se lee siempre después de lo que contesta
  const cuando = new Map([...mios, ...suyos].map((a) => [a.id, a.t])), t = (a: Acto) => (a.r ? Math.max(a.t, (cuando.get(a.r) ?? a.t) + 0.001) : a.t);
  const hilo: Linea[] = [...mios.map((a) => ({ ...a, de: 0 as Lado })), ...suyos.map((a) => ({ ...a, de: 1 as Lado }))].map((a) => ({ ...a, t: t(a) })).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)), abiertas = new Map<string, Propuesta>();
  const c: Charla = { cambios: [], hilo, visitas: [], pactos: [], propuesta: null, general: null, propuestaGeneral: null }, vivo = (x: { fin: number | null }, t: number) => x.fin === null || x.fin > t;
  for (const a of hilo) {
    if (a.k === 'visita') c.visitas.push({ id: a.id, de: a.de, p: a.p ?? -1, t: a.t, estado: 'espera' });
    else if (a.k === 'acoge' || a.k === 'vete' || a.k === 'ataca') { const v = c.visitas.find((x) => x.id === a.r && x.de !== a.de && x.estado === 'espera'); if (v && a.t <= v.t + ESPERA_VISITA) v.estado = a.k; }
    else if (a.k === 'pacto' && !(c.general && vivo(c.general, a.t))) { for (const [k, o] of abiertas) if (o.p === a.p) abiertas.delete(k); abiertas.set(a.id, { id: a.id, de: a.de, p: a.p, v: a.v, t: a.t }); }
    else if (a.k === 'devuelve' && a.p !== undefined) { c.pactos = c.pactos.filter((x) => x.p !== a.p); c.pactos.push({ p: a.p, v: a.v ?? 0, desde: a.t, fin: null, id: a.id }); }
    else if (a.k === 'cambio') { if (valido(a.da, a.v, a.pide, a.w) && Number(a.m) >= 1 && Number(a.m) < 10000) c.cambios.push({ id: a.id, de: a.de, t: a.t, da: a.da!, v: a.v!, pide: a.pide!, w: a.w!, m: a.m!, estado: 'espera', cuando: a.t }); }
    // Los cinco pactos se comprueban al proponerla; aquí no, porque el último «sí» puede llevar una hora algo posterior
    else if (a.k === 'alianza') c.propuestaGeneral = { id: a.id, de: a.de, t: a.t };
    else if (a.k === 'si' || a.k === 'no') {
      const q = c.cambios.find((x) => x.id === a.r && x.de !== a.de); if (q) { if (q.estado === 'espera' && a.t <= q.t + ESPERA_CAMBIO) { q.estado = a.k; q.cuando = a.t; } continue; }
      const o = abiertas.get(a.r ?? ''), g = c.propuestaGeneral;
      if (o && o.de !== a.de) { abiertas.delete(o.id); if (a.k === 'si' && o.p !== undefined) { c.pactos = c.pactos.filter((x) => x.p !== o.p); c.pactos.push({ p: o.p, v: o.v ?? 0, desde: a.t, fin: null, id: o.id }); } }
      else if (g && g.id === a.r && g.de !== a.de) { c.propuestaGeneral = null; if (a.k === 'si') c.general = { desde: a.t, fin: null, id: g.id }; }
    }
    // Romper no es inmediato: hay un día para reaccionar
    else if (a.k === 'rompe') { const x = c.pactos.find((y) => y.p === a.p); if (x && x.fin === null) x.fin = a.t + AVISO_RUPTURA; }
    else if (a.k === 'sale' && c.general && c.general.fin === null) c.general.fin = a.t + AVISO_RUPTURA;
  }
  for (const q of c.cambios) if (q.estado === 'espera' && ahora > q.t + ESPERA_CAMBIO) q.estado = 'caduca';
  c.propuesta = [...abiertas.values()].at(-1) ?? null; for (const v of c.visitas) if (v.estado === 'espera' && ahora > v.t + ESPERA_VISITA) v.estado = 'acoge';
  c.pactos = c.pactos.filter((x) => vivo(x, ahora)); if (c.general && !vivo(c.general, ahora)) c.general = null; return c;
}
/** Acorta la lista por lo que ya no cambia nada: primero los mensajes más viejos. */
export function poda(l: Acto[], max: number): Acto[] { let sobran = l.length - max; if (sobran <= 0) return l; const r = l.filter((a) => !(sobran > 0 && a.k === 'msg' && sobran--)); return r.length > max ? r.slice(-max) : r; }
