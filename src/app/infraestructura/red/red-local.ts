import type { Almacen } from '../../aplicacion/puertos/almacen';
import { EstadoRed, Red } from '../../aplicacion/puertos/red';
import type { Universo } from '../../dominio/galaxia';
import type { JugadorRed, Relacion } from '../../dominio/partida';
import { contesta, ocupa, propone, Sala, salaNueva } from './sala';

/** Universos dentro de un mismo navegador. Dos pestañas con `?jugador=x` distinto juegan juntas: sirve para probar sin servidor. */
export class RedLocal extends Red {
  readonly modo = 'local';
  private readonly canal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('gc');
  private readonly oyentes = new Set<(c: string) => void>();
  constructor(private readonly almacen: Almacen, private readonly jugador = '') { super(); this.canal?.addEventListener('message', (e) => this.avisa(String(e.data))); }
  async uid(): Promise<string> { const k = 'uid' + this.jugador; let u = this.almacen.lee<string>(k); if (!u) { u = 'l' + Math.random().toString(36).slice(2, 12); this.almacen.escribe(k, u); } return u; }
  async crea(u: Universo): Promise<void> { this.pon(salaNueva(u)); }
  async busca(codigo: string): Promise<Universo | null> { return this.sala(codigo)?.universo ?? null; }
  async abiertos(): Promise<Universo[]> { return []; }
  async cuantos(codigo: string): Promise<number> { return Object.keys(this.sala(codigo)?.plazas ?? {}).length; }
  async entra(u: Universo, uid: string): Promise<number> { const s = this.sala(u.codigo) ?? salaNueva(u), n = ocupa(s, uid); this.pon(s); return n; }
  escucha(codigo: string, cambia: (e: EstadoRed) => void): () => void { const f = (c: string) => { if (c !== codigo) return; const s = this.sala(codigo); if (s) cambia({ jugadores: Object.values(s.jugadores), tratos: Object.values(s.tratos) }); }; this.oyentes.add(f); f(codigo); return () => { this.oyentes.delete(f); }; }
  async publica(codigo: string, j: JugadorRed): Promise<void> { const s = this.sala(codigo); if (s) { s.jugadores[j.uid] = { ...j, v: Date.now() }; this.pon(s); } }
  async propone(codigo: string, de: string, a: string, tipo: Relacion): Promise<void> { const s = this.sala(codigo); if (s) { propone(s, de, a, tipo); this.pon(s); } }
  async contesta(codigo: string, yo: string, otro: string, si: boolean): Promise<void> { const s = this.sala(codigo); if (s) { contesta(s, yo, otro, si); this.pon(s); } }
  private sala(c: string): Sala | null { return this.almacen.lee<Sala>('sala.' + c); }
  private pon(s: Sala): void { this.almacen.escribe('sala.' + s.universo.codigo, s); this.canal?.postMessage(s.universo.codigo); this.avisa(s.universo.codigo); }
  private avisa(c: string): void { for (const f of this.oyentes) f(c); }
}
