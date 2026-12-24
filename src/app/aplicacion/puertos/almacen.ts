/** Guardado en el dispositivo. */
export abstract class Almacen {
  abstract lee<T>(clave: string): T | null;
  abstract escribe(clave: string, valor: unknown): void;
  abstract borra(clave: string): void;
  /** Nombres de todo lo guardado. */
  abstract claves(): string[];
}
