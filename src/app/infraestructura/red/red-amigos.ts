import type { DataConnection, Peer, PeerOptions } from 'peerjs';
import type { Almacen } from '../../aplicacion/puertos/almacen';
import { EstadoRed, Red } from '../../aplicacion/puertos/red';
import type { Universo } from '../../dominio/galaxia';
import type { JugadorRed, Relacion } from '../../dominio/partida';
import { contesta, leeSala, mezcla, ocupa, propone, Sala, salaNueva } from './sala';

type Mensaje = { t: 'hola' } | { t: 'entra'; uid: string } | { t: 'plaza'; n: number; sala: Sala } | { t: 'sala'; sala: Sala } | { t: 'late' };
const LATIDO = 4000, MUERTO = 15000, ESPERA = 14000;
const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Universos entre amigos sin servidor propio: los navegadores se conectan entre sí con WebRTC (PeerJS solo los presenta).
 * Quien llega primero hace de centro y reparte los cambios. Si se va, cualquiera de los demás ocupa su puesto.
 * Todos guardan una copia de la sala, así que se puede jugar a solas y ponerse al día al coincidir.
 */
export class RedAmigos extends Red {
  readonly modo = 'amigos';
  private readonly oyentes = new Set<(s: Sala) => void>(); private activa: Reunion | null = null; private yo = '';
  constructor(private readonly almacen: Almacen, private readonly opciones: PeerOptions = {}) { super(); }

  async uid(): Promise<string> { let u = this.almacen.lee<string>('uid'); if (!u) { u = 'a' + crypto.getRandomValues(new Uint32Array(3)).join('').slice(0, 20); this.almacen.escribe('uid', u); } this.yo = u; return u; }
  async crea(u: Universo): Promise<void> { this.pon(salaNueva(u)); }
  async abiertos(): Promise<Universo[]> { return []; }
  async busca(codigo: string): Promise<Universo | null> { await this.uid(); return (this.sala(codigo) ?? (await this.pregunta(codigo, { t: 'hola' }))?.sala)?.universo ?? null; }
  async cuantos(codigo: string): Promise<number> { return Object.keys((this.sala(codigo) ?? this.vista)?.plazas ?? {}).length; }
  async entra(u: Universo, uid: string): Promise<number> {
    const s = this.sala(u.codigo); if (s && uid in s.plazas) return s.plazas[uid];
    if (s && u.creador === uid) { const n = ocupa(s, uid); this.pon(s); return n; }
    const r = await this.pregunta(u.codigo, { t: 'entra', uid }); if (!r) throw new Error('sin respuesta'); if (r.t === 'plaza' && r.n >= 0) this.pon(r.sala); return r.t === 'plaza' ? r.n : -1;
  }
  escucha(codigo: string, cambia: (e: EstadoRed) => void): () => void {
    let en = 1; const da = (s: Sala) => { if (s.universo.codigo === codigo) cambia({ jugadores: Object.values(s.jugadores), tratos: Object.values(s.tratos), conectados: en }); }; this.oyentes.add(da); const s = this.sala(codigo); if (s) da(s);
    const r = new Reunion(codigo, this.opciones, {
      sala: () => this.sala(codigo),
      llega: (otra) => { const mia = this.sala(codigo); if (!mia || !mezcla(mia, otra, this.yo)) return false; this.pon(mia); return true; },
      entra: (uid) => { const mia = this.sala(codigo); if (!mia) return -1; const n = ocupa(mia, uid); this.pon(mia); return n; },
      cuantos: (n) => { en = n; const x = this.sala(codigo); if (x) da(x); },
    }); this.activa = r; void r.arranca();
    return () => { this.oyentes.delete(da); r.cierra(); if (this.activa === r) this.activa = null; };
  }
  async publica(codigo: string, j: JugadorRed): Promise<void> { this.cambia(codigo, (s) => { s.jugadores[j.uid] = { ...j, v: Math.max(Date.now(), (s.jugadores[j.uid]?.v ?? 0) + 1) }; }); }
  async propone(codigo: string, de: string, a: string, tipo: Relacion): Promise<void> { this.cambia(codigo, (s) => propone(s, de, a, tipo)); }
  async contesta(codigo: string, yo: string, otro: string, si: boolean): Promise<void> { this.cambia(codigo, (s) => contesta(s, yo, otro, si)); }

  private vista: Sala | null = null;
  private sala(c: string): Sala | null { return this.almacen.lee<Sala>('sala.' + c); }
  private pon(s: Sala): void { this.almacen.escribe('sala.' + s.universo.codigo, s); for (const f of this.oyentes) f(s); }
  private cambia(codigo: string, f: (s: Sala) => void): void { const s = this.sala(codigo); if (!s) return; f(s); this.pon(s); this.activa?.difunde(); }
  /** Pregunta suelta a quien esté en el universo, antes de entrar. Reintenta porque el centro puede estar cambiando de manos. */
  private async pregunta(codigo: string, m: Mensaje): Promise<Extract<Mensaje, { sala: Sala }> | null> {
    const { Peer: P } = await import('peerjs'), limite = Date.now() + ESPERA; let red = false;
    while (Date.now() < limite) {
      const p = new P(this.opciones);
      const r = await new Promise<Extract<Mensaje, { sala: Sala }> | null>((ok) => {
        const reloj = setTimeout(() => ok(null), 8000), fin = (x: Extract<Mensaje, { sala: Sala }> | null) => { clearTimeout(reloj); ok(x); };
        p.on('open', () => { red = true; const c = p.connect(nombre(codigo), { reliable: true }); c.on('open', () => { void c.send(m); }); c.on('data', (d) => { const x = lee(d, codigo); if (x && 'sala' in x && (m.t === 'hola' || x.t === 'plaza')) fin(x); }); c.on('error', () => fin(null)); });
        p.on('error', () => fin(null));
      });
      p.destroy(); if (r) { this.vista = r.sala; return r; } await pausa(1500);
    }
    if (!red) throw new Error('sin conexión'); return null;
  }
}

const nombre = (codigo: string): string => 'galaxy-conquest-' + codigo.toLowerCase();
function lee(d: unknown, codigo: string): Mensaje | null {
  if (typeof d !== 'object' || d === null) return null; const m = d as Record<string, unknown>;
  if (m['t'] === 'hola' || m['t'] === 'late') return { t: m['t'] }; if (m['t'] === 'entra') return typeof m['uid'] === 'string' && /^[a-z0-9]{6,40}$/.test(m['uid']) ? { t: 'entra', uid: m['uid'] } : null;
  const sala = leeSala(m['sala'], codigo); if (!sala) return null; return m['t'] === 'plaza' ? { t: 'plaza', n: Number(m['n']), sala } : m['t'] === 'sala' ? { t: 'sala', sala } : null;
}

interface Dueno { sala(): Sala | null; llega(s: Sala): boolean; entra(uid: string): number; cuantos(n: number): void }
/** Mantiene viva la conexión mientras se juega: intenta ser el centro y, si ya hay uno, se une a él. */
class Reunion {
  private peer: Peer | null = null; private readonly con = new Map<DataConnection, number>(); private turno = 0; private vivo = true; private latido = 0; private centro = false; private espera = 0;
  constructor(private readonly codigo: string, private readonly opciones: PeerOptions, private readonly d: Dueno) {
    this.latido = window.setInterval(() => this.late(), LATIDO); addEventListener('pagehide', this.adios); addEventListener('pageshow', this.vuelve); document.addEventListener('visibilitychange', this.vuelve); addEventListener('online', this.vuelve);
  }
  private readonly adios = () => { this.peer?.destroy(); };
  private readonly vuelve = () => { if (!document.hidden && (!this.peer || this.peer.destroyed || this.peer.disconnected || (!this.centro && !this.con.size))) this.reinicia(200); };
  cierra(): void { this.vivo = false; this.turno++; clearInterval(this.latido); clearTimeout(this.espera); removeEventListener('pagehide', this.adios); removeEventListener('pageshow', this.vuelve); document.removeEventListener('visibilitychange', this.vuelve); removeEventListener('online', this.vuelve); this.peer?.destroy(); }
  async arranca(): Promise<void> {
    if (!this.vivo) return; const n = ++this.turno; clearTimeout(this.espera); this.con.clear(); this.centro = false; this.peer?.destroy(); this.peer = null; let P: typeof Peer;
    try { P = (await import('peerjs')).Peer; } catch { this.reinicia(5000); return; } if (n !== this.turno) return;
    const p = new P(nombre(this.codigo), this.opciones), mio = () => n === this.turno && this.peer === p; this.peer = p;
    p.on('open', () => { if (!mio()) return; this.centro = true; this.d.cuantos(1); }); p.on('connection', (c) => { if (mio()) this.atiende(c, n); });
    p.on('disconnected', () => { if (mio() && !p.destroyed) this.reinicia(1500); });
    p.on('error', (e) => { if (!mio()) return; if (e.type === 'unavailable-id') this.une(P, n); else if (e.type !== 'webrtc') this.reinicia(4000); });
  }
  /** Ya hay un centro: conecto con él. Si no contesta es que se acaba de ir, y se vuelve a empezar. */
  private une(P: typeof Peer, n: number): void {
    // Se suelta antes de cerrarlo: PeerJS avisa de «disconnected» al destruir y parecería una caída
    const viejo = this.peer; this.peer = null; viejo?.destroy(); const p = new P(this.opciones), mio = () => n === this.turno && this.peer === p; this.peer = p;
    p.on('open', () => { if (mio()) this.atiende(p.connect(nombre(this.codigo), { reliable: true }), n); }); p.on('error', () => { if (mio()) this.reinicia(2500); });
    this.espera = window.setTimeout(() => { if (mio() && !this.con.size) this.reinicia(500); }, 10000);
  }
  private atiende(c: DataConnection, n: number): void {
    const mio = () => n === this.turno, fuera = () => { if (!mio() || !this.con.delete(c)) return; this.cuenta(); if (!this.centro) this.reinicia(300); };
    c.on('open', () => { if (!mio()) return; this.con.set(c, Date.now()); this.cuenta(); this.manda(c); });
    c.on('data', (x) => {
      if (!mio()) return; this.con.set(c, Date.now()); const m = lee(x, this.codigo); if (!m) return; if (m.t === 'hola') this.manda(c);
      else if (m.t === 'entra') { if (!this.centro) return; const plaza = this.d.entra(m.uid), sala = this.d.sala(); if (sala) void c.send({ t: 'plaza', n: plaza, sala } satisfies Mensaje); this.difunde(c); }
      else if (m.t === 'sala' && this.d.llega(m.sala) && this.centro) this.difunde(c);
    });
    c.on('close', fuera); c.on('error', fuera);
  }
  private cuenta(): void { this.d.cuantos(this.con.size + 1); }
  private manda(c: DataConnection): void { const sala = this.d.sala(); if (sala && c.open) void c.send({ t: 'sala', sala } satisfies Mensaje); }
  difunde(menos?: DataConnection): void { for (const c of this.con.keys()) if (c !== menos) this.manda(c); }
  private late(): void { const t = Date.now(); for (const [c, visto] of this.con) if (t - visto > MUERTO) c.close(); else if (c.open) void c.send({ t: 'late' } satisfies Mensaje); }
  private reinicia(ms: number): void { if (!this.vivo) return; this.turno++; this.centro = false; this.con.clear(); this.d.cuantos(1); clearTimeout(this.espera); this.espera = window.setTimeout(() => void this.arranca(), ms + Math.random() * 1000); }
}
