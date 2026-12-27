import type { Vector3 } from 'three';
import type { IdCaza, IdNave, TipoPlaneta } from '../../dominio/catalogo';
import type { Desenlace, Escuadra, Torres } from '../../dominio/combate';
import type { Adorno, IdAdorno, IdVecino } from '../../dominio/encargos';
import type { Planeta } from '../../dominio/galaxia';
import type { Partida, Sitio } from '../../dominio/partida';

export type Calidad = 'ligeros' | 'normales' | 'altos';
export interface Vista { m: 'planeta' | 'galaxia'; yaw: number; pit: number; d: number; dd: number; x: number; y: number; D: number; Dd: number; ox: number; oy: number; ax: number; ay: number; fx: Planeta | null; sigue?: unknown }
export interface Teatro { tipo: TipoPlaneta; id: number; parcelas: Sitio[]; adornos?: readonly Adorno[] }
/** Una batalla en pantalla. `t` va en segundos; `aguante` y `quedan` devuelven [quien ataca, quien defiende]. */
export interface Funcion { readonly dura: number; readonly t: number; pon(t: number): void; para(v: boolean): void; aguante(): [number, number]; quedan(): [Escuadra, Escuadra]; acaba(): void }
export interface Guion { atq: Escuadra; def: Escuadra; torres: Torres; fin: Desenlace }
export interface Montaje { guion: Guion; mio: 0 | 1; colores: [string, string]; semilla: number; teatro: Teatro | null }
/** Un combate en vivo sobre el planeta que se mira. `t` y `segundos` van en segundos reales desde que empezó. */
export interface MontajeVivo { guion: Guion; mio: 0 | 1; colores: [string, string]; semilla: number; segundos: number; t: number; parcelas: Sitio[] }
export interface Cerco { readonly dura: number; readonly t: number; pon(t: number): void; cine(v: boolean): void; alSoltar(f: () => void): void; aguante(): [number, number]; quedan(): [Escuadra, Escuadra]; acaba(): void }
export interface Escena {
  vista: Vista; cam: unknown; SIT: Vector3[]; nave: (id: IdNave) => unknown;
  vp: { cerca: number; gente: { p: unknown }[]; ve(n: Vector3, cam: unknown): boolean; hora(h: number | null): void; teatro(o: Teatro | null): void; armas(): Promise<void>; habitante(id: IdVecino): { g: { position: Vector3 } } | undefined; adorno(id: IdAdorno): { g: { position: Vector3 } } | undefined; atiende(id: IdVecino | null): void; corro(id: IdAdorno | null, quienes?: readonly IdVecino[]): void; pegaAdorno(n: Vector3): '' | 'agua' | 'parcela' };
  naveEn(id: number): Vector3 | null; /** Dónde se levanta el Faro en la galaxia */ readonly sitioFaro: Vector3; zoom(k: number): void; construye(): void; proy(v: Vector3): [x: number, y: number, z: number]; px(p: Planeta): Vector3;
  alcance(a: number): void; elige(p: Planeta | null): void; ve(p: Planeta | null): void; alTocar?: (p: Planeta | null) => void; /** Toque sobre el Faro */ alFaro?: () => void; /** Toque sobre el planeta que se pisa: dirección desde su centro */ alPisar?: ((n: Vector3) => void) | null;
  pelea(m: Montaje): Promise<Funcion | null>; asedia(m: MontajeVivo): Promise<Cerco | null>;
  frame(dt: number): void; aligera(): boolean; /** Cambia la resolución de dibujo: 1 es la de su calidad. Devuelve false si se queda igual */ resolucion(f: number): boolean; /** Paneles de cristal que hay delante: x, y, ancho, alto y radio de cada uno */ vidrios(datos: Float32Array, n: number): void; cierra(): void;
}
export function creaEscena(lienzo: HTMLCanvasElement, partida: Partida, calidad?: Calidad): Escena;
export function retratosCaza(e: Escena): Promise<Record<IdCaza, string>>;
export function encuadreFaro(pisos: number): number;
export function retrataFaro(e: { col: string[]; va: number; encendido: boolean }, ancho: number, alto: number): string;
export function retratosAdornos(): Record<IdAdorno, string>;
export function retratos(nave: (id: IdNave) => unknown): Record<IdNave, string>;
