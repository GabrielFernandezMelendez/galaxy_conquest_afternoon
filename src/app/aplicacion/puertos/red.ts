import type { Universo } from '../../dominio/galaxia';
import type { Acto } from '../../dominio/diplomacia';
import type { Dialogo, JugadorRed, Relacion, Trato } from '../../dominio/partida';

export interface EstadoRed { jugadores: JugadorRed[]; tratos: Trato[]; dialogos: Dialogo[] }
/** Universos compartidos. Cada jugador escribe solo lo suyo; el dominio combina los datos de todos. */
export abstract class Red {
  /** `false` si los universos no salen de este dispositivo. */
  abstract readonly online: boolean;
  abstract uid(): Promise<string>;
  /** Reserva el apodo para este jugador y suelta el anterior. `false` si ya es de otra persona. */
  abstract reserva(apodo: string, anterior: string): Promise<boolean>;
  abstract crea(u: Universo): Promise<void>;
  abstract busca(codigo: string): Promise<Universo | null>;
  abstract abiertos(): Promise<Universo[]>;
  /** Ocupa la primera plaza libre de `orden` (o recupera la que ya tenía) y la devuelve; -1 si está lleno. */
  abstract entra(u: Universo, uid: string, orden: readonly number[]): Promise<number>;
  abstract cuantos(codigo: string): Promise<number>;
  abstract escucha(codigo: string, cambia: (e: EstadoRed) => void): () => void;
  abstract publica(codigo: string, j: JugadorRed): Promise<void>;
  abstract propone(codigo: string, de: string, a: string, tipo: Relacion): Promise<void>;
  abstract contesta(codigo: string, yo: string, otro: string, si: boolean): Promise<void>;
  /** Escribe mi mitad de la charla con otra persona. */
  abstract habla(codigo: string, yo: string, otro: string, actos: Acto[]): Promise<void>;
}
export const claveTrato = (a: string, b: string): string => [a, b].sort().join('_');
