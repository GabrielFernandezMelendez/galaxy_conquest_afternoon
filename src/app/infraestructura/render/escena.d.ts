import type { Vector3 } from 'three';
import type { IdNave, TipoPlaneta } from '../../dominio/catalogo';
import type { Planeta } from '../../dominio/galaxia';
import type { Partida } from '../../dominio/partida';

export type Calidad = 'ligeros' | 'normales' | 'altos';
export interface Vista { m: 'planeta' | 'galaxia'; yaw: number; pit: number; d: number; dd: number; x: number; y: number; D: number; ox: number; oy: number; ax: number; ay: number; fx: Planeta | null; sigue?: unknown }
export interface Escena {
  vista: Vista; cam: unknown; SIT: Vector3[]; nave: (id: IdNave) => unknown;
  vp: { cerca: number; gente: { p: unknown }[]; ve(n: Vector3, cam: unknown): boolean; hora(h: number | null): void; bioma(t: TipoPlaneta): void };
  zoom(k: number): void; construye(): void; proy(v: Vector3): [x: number, y: number, z: number]; px(p: Planeta): Vector3;
  alcance(a: number): void; elige(p: Planeta | null): void; ve(p: Planeta | null): void; alTocar?: (p: Planeta | null) => void;
  frame(dt: number): void; aligera(): boolean; cierra(): void;
}
export function creaEscena(lienzo: HTMLCanvasElement, partida: Partida, calidad?: Calidad): Escena;
export function retratos(nave: (id: IdNave) => unknown): Record<IdNave, string>;
