import type { Universo } from '../../dominio/galaxia';
import type { JugadorRed, Relacion, Trato } from '../../dominio/partida';

export interface EstadoRed { jugadores: JugadorRed[]; tratos: Trato[]; conectados?: number }
/** Universos compartidos. Cada jugador escribe solo lo suyo; el dominio combina los datos de todos. */
export abstract class Red {
  /** `local`: no sale de este dispositivo. `amigos`: navegadores conectados entre sí. `servidor`: base de datos en la nube. */
  abstract readonly modo: 'local' | 'amigos' | 'servidor';
  abstract uid(): Promise<string>;
  abstract crea(u: Universo): Promise<void>;
  abstract busca(codigo: string): Promise<Universo | null>;
  abstract abiertos(): Promise<Universo[]>;
  /** Ocupa una plaza (o recupera la que ya tenía) y la devuelve; -1 si está lleno. */
  abstract entra(u: Universo, uid: string): Promise<number>;
  abstract cuantos(codigo: string): Promise<number>;
  abstract escucha(codigo: string, cambia: (e: EstadoRed) => void): () => void;
  abstract publica(codigo: string, j: JugadorRed): Promise<void>;
  abstract propone(codigo: string, de: string, a: string, tipo: Relacion): Promise<void>;
  abstract contesta(codigo: string, yo: string, otro: string, si: boolean): Promise<void>;
}
export const claveTrato = (a: string, b: string): string => [a, b].sort().join('_');
