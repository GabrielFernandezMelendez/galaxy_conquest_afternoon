import { Almacen } from '../../aplicacion/puertos/almacen';

/** localStorage con red de seguridad: si está bloqueado, la partida vive en memoria. */
export class AlmacenLocal extends Almacen {
  constructor(private readonly prefijo = 'gc.') { super(); }
  private readonly memoria = new Map<string, string>();
  lee<T>(clave: string): T | null { let v: string | null | undefined; try { v = localStorage.getItem(this.prefijo + clave); } catch { v = null; } v ??= this.memoria.get(clave); if (!v) return null; try { return JSON.parse(v) as T; } catch { return null; } }
  escribe(clave: string, valor: unknown): void { const v = JSON.stringify(valor); this.memoria.set(clave, v); try { localStorage.setItem(this.prefijo + clave, v); } catch { /* sin espacio o bloqueado */ } }
  claves(): string[] { const l = new Set(this.memoria.keys()); try { for (const k of Object.keys(localStorage)) if (k.startsWith(this.prefijo)) l.add(k.slice(this.prefijo.length)); } catch { /* bloqueado */ } return [...l]; }
  borra(clave: string): void { this.memoria.delete(clave); try { localStorage.removeItem(this.prefijo + clave); } catch { /* bloqueado */ } }
}
