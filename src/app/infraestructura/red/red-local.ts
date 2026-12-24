import type { Almacen } from '../../aplicacion/puertos/almacen';
import { claveTrato, EstadoRed, Red } from '../../aplicacion/puertos/red';
import { TAMANOS } from '../../dominio/catalogo';
import type { Universo } from '../../dominio/galaxia';
import type { Acto } from '../../dominio/diplomacia';
import type { Dialogo, JugadorRed, Relacion, Trato } from '../../dominio/partida';

interface Sala { universo: Universo; plazas: Record<string, number>; jugadores: Record<string, JugadorRed>; tratos: Record<string, Trato>; dialogos?: Record<string, Dialogo> }

/** Universos dentro de un mismo navegador. Dos pestañas con `?jugador=x` distinto juegan juntas: sirve para probar sin servidor. */
export class RedLocal extends Red {
  readonly online = false;
  private readonly canal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('gc');
  private readonly oyentes = new Set<(c: string) => void>();
  constructor(private readonly almacen: Almacen, private readonly jugador = '') { super(); this.canal?.addEventListener('message', (e) => this.avisa(String(e.data))); }
  async uid(): Promise<string> { const k = 'uid' + this.jugador; let u = this.almacen.lee<string>(k); if (!u) { u = 'l' + Math.random().toString(36).slice(2, 12); this.almacen.escribe(k, u); } return u; }
  async reserva(): Promise<boolean> { return true; }
  async crea(u: Universo): Promise<void> { this.pon({ universo: u, plazas: {}, jugadores: {}, tratos: {} }); }
  async busca(codigo: string): Promise<Universo | null> { return this.sala(codigo)?.universo ?? null; }
  async abiertos(): Promise<Universo[]> { return []; }
  async cuantos(codigo: string): Promise<number> { return Object.keys(this.sala(codigo)?.plazas ?? {}).length; }
  async entra(u: Universo, uid: string): Promise<number> {
    const s = this.sala(u.codigo) ?? { universo: u, plazas: {}, jugadores: {}, tratos: {} }; if (uid in s.plazas) return s.plazas[uid];
    const usadas = new Set(Object.values(s.plazas)); for (let i = 0; i < TAMANOS[u.tamano].plazas; i++) if (!usadas.has(i)) { s.plazas[uid] = i; this.pon(s); return i; } return -1;
  }
  escucha(codigo: string, cambia: (e: EstadoRed) => void): () => void { const f = (c: string) => { if (c !== codigo) return; const s = this.sala(codigo); if (s) cambia({ jugadores: Object.values(s.jugadores), tratos: Object.values(s.tratos), dialogos: Object.values(s.dialogos ?? {}) }); }; this.oyentes.add(f); f(codigo); return () => { this.oyentes.delete(f); }; }
  async publica(codigo: string, j: JugadorRed): Promise<void> { const s = this.sala(codigo); if (s) { s.jugadores[j.uid] = j; this.pon(s); } }
  async propone(codigo: string, de: string, a: string, tipo: Relacion): Promise<void> { const s = this.sala(codigo), k = claveTrato(de, a); if (!s) return; const [x, y] = [de, a].sort(); s.tratos[k] = { a: x, b: y, nivel: s.tratos[k]?.nivel ?? 1, propuesta: tipo, de }; this.pon(s); }
  async contesta(codigo: string, yo: string, otro: string, si: boolean): Promise<void> { const s = this.sala(codigo), x = s?.tratos[claveTrato(yo, otro)]; if (!s || !x || x.de === yo) return; if (si) x.nivel = x.propuesta; else x.propuesta = x.nivel; this.pon(s); }
  async habla(codigo: string, yo: string, otro: string, actos: Acto[]): Promise<void> { const s = this.sala(codigo), k = claveTrato(yo, otro); if (!s) return; const [a, b] = [yo, otro].sort(); (s.dialogos ??= {})[k] = { ...s.dialogos[k], a, b, [yo === a ? 'da' : 'db']: actos }; this.pon(s); }
  private sala(c: string): Sala | null { return this.almacen.lee<Sala>('sala.' + c); }
  private pon(s: Sala): void { this.almacen.escribe('sala.' + s.universo.codigo, s); this.canal?.postMessage(s.universo.codigo); this.avisa(s.universo.codigo); }
  private avisa(c: string): void { for (const f of this.oyentes) f(c); }
}
