import type { Saber } from '../dominio/catalogo';
import { doctrinaDe, DOCTRINAS, IdDoctrina } from '../dominio/doctrinas';
import type { Partida } from '../dominio/partida';

/** Cómo se dibuja el árbol del Saber. Las reglas están en dominio/doctrinas.ts. */
export interface Aspecto { color: string }
export const ASPECTO: Readonly<Record<IdDoctrina, Aspecto>> = {
  forja: { color: '#ff8b6d' }, jardin: { color: '#9fe08c' }, exodo: { color: '#74e4f5' }, concordia: { color: '#ffd77a' },
};
export const ROMANO = ['', 'I', 'II', 'III', 'IV'] as const;
/** `ya` se puede estudiar ahora, `abre` solo espera a juntar saber, `luego` llegará con otra era y `no` está cerrada. */
export type Estado = 'si' | 'cur' | 'ya' | 'abre' | 'luego' | 'no';
export function estadoDe(p: Partida, x: Saber): Estado {
  if (p.tec.has(x.id)) return 'si'; if (p.estudio?.saber === x) return 'cur'; const m = p.cierre(x); if (!m) return p.estudio || p.res.saber < p.costeSaber(x) ? 'abre' : 'ya';
  const d = doctrinaDe(x.id); return m === 'pega.antes' || (/^pega\.era/.test(m) && (!d || d === p.doctrina)) ? 'luego' : 'no';
}
export type EstadoDoctrina = 'main' | 'seg' | 'cerrada' | 'fuera' | 'posible' | 'espera';
export function estadoDoctrina(p: Partida, d: IdDoctrina): EstadoDoctrina { return p.era < 2 ? 'espera' : d === p.doctrina ? 'main' : d === p.segunda ? 'seg' : p.doctrina && DOCTRINAS[p.doctrina].contra === d ? 'cerrada' : p.segunda ? 'fuera' : 'posible'; }
