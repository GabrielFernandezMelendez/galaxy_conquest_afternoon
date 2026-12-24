import type { Saber } from '../dominio/catalogo';
import { doctrinaDe, DOCTRINAS, IdDoctrina } from '../dominio/doctrinas';
import type { Partida } from '../dominio/partida';

/** Cómo se dibuja el árbol del Saber. Las reglas están en dominio/doctrinas.ts. */
export interface Aspecto { color: string; icono: string; /** Cuadrante de la constelación. */ sx: 1 | -1; sy: 1 | -1 }
export const ASPECTO: Readonly<Record<IdDoctrina, Aspecto>> = {
  forja: { color: '#ff8b6d', icono: 'espada', sx: -1, sy: -1 }, jardin: { color: '#9fe08c', icono: 'cosecha', sx: 1, sy: -1 },
  exodo: { color: '#74e4f5', icono: 'planeta', sx: -1, sy: 1 }, concordia: { color: '#ffd77a', icono: 'pacto', sx: 1, sy: 1 },
};
export const ICONOS: Readonly<Record<string, string>> = {
  v1: 'flota', c1: 'planeta', n1: 'charla', h1: 'huerto', v2: 'flota', c2: 'hogar', n2: 'pacto', v3: 'flota', n4: 'vecinos', v4: 'flota',
  f1: 'cohete', f2: 'escudo', f3: 'saco', f4: 'torre', f5: 'corona', h2: 'brote', h3: 'cristal', j3: 'casco', h4: 'hogar', h5: 'sol',
  c4: 'etiqueta', x2: 'semilla', c3: 'ruta', c5: 'portal', v5: 'arca', k1: 'puerta', k2: 'paraguas', n5: 'fiesta', n3: 'balanza', k5: 'red',
};
/** Lo que se tiene elegido en el árbol: una mejora o el centro de una doctrina. */
export type Eleccion = { saber: Saber; doctrina?: undefined } | { doctrina: IdDoctrina; saber?: undefined };
/** `ya` se puede estudiar ahora, `abre` solo espera a juntar saber, `luego` llegará con otra era y `no` está cerrada. */
export type Estado = 'si' | 'cur' | 'ya' | 'abre' | 'luego' | 'no';
export function estadoDe(p: Partida, x: Saber): Estado {
  if (p.tec.has(x.id)) return 'si'; if (p.estudio?.saber === x) return 'cur'; const m = p.cierre(x); if (!m) return p.estudio || p.res.saber < p.costeSaber(x) ? 'abre' : 'ya';
  const d = doctrinaDe(x.id); return m === 'pega.antes' || (/^pega\.era/.test(m) && (!d || d === p.doctrina)) ? 'luego' : 'no';
}
export type EstadoDoctrina = 'main' | 'seg' | 'cerrada' | 'fuera' | 'posible' | 'espera';
export function estadoDoctrina(p: Partida, d: IdDoctrina): EstadoDoctrina { return p.era < 2 ? 'espera' : d === p.doctrina ? 'main' : d === p.segunda ? 'seg' : p.doctrina && DOCTRINAS[p.doctrina].contra === d ? 'cerrada' : p.segunda ? 'fuera' : 'posible'; }
