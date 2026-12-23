import { Almacen } from '../../aplicacion/puertos/almacen';

/** localStorage con red de seguridad: si está bloqueado, la partida vive en memoria. */
export class AlmacenLocal extends Almacen {
  private readonly memoria = new Map<string, string>();
  lee<T>(clave: string): T | null { let v: string | null | undefined; try { v = localStorage.getItem('gc.' + clave); } catch { v = null; } v ??= this.memoria.get(clave); if (!v) return null; try { return JSON.parse(v) as T; } catch { return null; } }
  escribe(clave: string, valor: unknown): void { const v = JSON.stringify(valor); this.memoria.set(clave, v); try { localStorage.setItem('gc.' + clave, v); } catch { /* sin espacio o bloqueado */ } }
  borra(clave: string): void { this.memoria.delete(clave); try { localStorage.removeItem('gc.' + clave); } catch { /* bloqueado */ } }
}
