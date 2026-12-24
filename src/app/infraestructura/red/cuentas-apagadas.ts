import { Copia, Cuentas } from '../../aplicacion/puertos/cuentas';
/** Versión sin servidor: solo se juega como invitado. */
export class CuentasApagadas extends Cuentas {
  readonly disponible = false;
  async actual(): Promise<null> { return null; }
  google(): Promise<string> { return Promise.reject(new Error('sin servidor')); }
  registra(): Promise<string> { return this.google(); }
  entra(): Promise<string> { return this.google(); }
  async recupera(): Promise<void> { await this.google(); }
  async sale(): Promise<void> { /* nada que cerrar */ }
  async sube(): Promise<void> { /* sin nube */ }
  async baja(): Promise<Copia[]> { return []; }
}
