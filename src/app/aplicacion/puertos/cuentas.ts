export interface Copia { codigo: string; datos: string; real: number }
/** Cuenta opcional para llevar la partida de un dispositivo a otro. */
export abstract class Cuentas {
  abstract readonly disponible: boolean;
  /** Correo o nombre de la cuenta conectada; `null` si juega como invitado. */
  abstract actual(): Promise<string | null>;
  abstract google(): Promise<string>;
  abstract registra(correo: string, clave: string): Promise<string>;
  abstract entra(correo: string, clave: string): Promise<string>;
  /** Manda un correo para poner una contraseña nueva. */
  abstract recupera(correo: string): Promise<void>;
  abstract sale(): Promise<void>;
  abstract sube(c: Copia): Promise<void>;
  abstract baja(): Promise<Copia[]>;
}
