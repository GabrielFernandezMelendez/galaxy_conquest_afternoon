import {
  BOTS, COLORES, COSTE_INFLUENCIA, Coste, DIAS_TEMPORADA, EDIFICIOS, Edificio, EMPUJE_INFLUENCIA, IdNave, MAX_ALIANZA, MAX_INCURSIONES, MAX_OBRAS, MINUTOS_NOCTURNO, MINUTOS_OBRA,
  NAVES, Nave, NIVEL_MAX, OFICIOS, Oficio, PRODUCE, Recurso, SABERES, Saber, SUBIDA, TAMANOS, TIPOS,
} from './catalogo';
import { Asentamiento, distancia, generaGalaxia, Planeta, Universo } from './galaxia';

export type Mision = 'colonia' | 'visita' | 'influencia';
/** Relación con un vecino: 0 sin contacto, 1 conocidos, 2 comercio, 3 pacto, 4 alianza. */
export type Relacion = 0 | 1 | 2 | 3 | 4;
export type Paso = 'lab' | 'nave' | 'colonia' | 'saber' | 'visita';
export const PASOS: readonly Paso[] = ['lab', 'nave', 'colonia', 'saber', 'visita'];
const PREMIOS: Record<Paso, Partial<Record<Recurso, number>>> = { lab: { saber: 45 }, nave: { cristal: 80 }, colonia: { cosecha: 160, cristal: 80 }, saber: { influencia: 15 }, visita: { cosecha: 200, cristal: 200, saber: 60 } };

/** Dos apodos son el mismo si solo cambian mayúsculas, tildes, espacios o signos. */
export const claveApodo = (apodo: string): string => apodo.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase().slice(0, 32);

export interface Jugador { id: number; plaza: number; uid: string | null; n: string; col: string; natal: Planeta; rel: Relacion; bot: boolean; vacio: boolean; tier: number }
export interface Reclamo { planeta: number; esp: Oficio; desde: number; conq: boolean }
export interface VueloGuardado { nave: IdNave; o: number; a: number; mision: Mision; sale: number; llega: number; vuelta: boolean; esp?: Oficio }
export interface Vuelo { id: number; de: number; nave: Nave; o: Planeta; a: Planeta; mision: Mision; sale: number; llega: number; vuelta: boolean; esp?: Oficio; oferta?: Relacion }
export interface JugadorRed { uid: string; nick: string; plaza: number; reclamos: Reclamo[]; vuelos: VueloGuardado[] }
/** Acuerdo entre dos personas: `nivel` es lo firmado y `propuesta` lo que `de` ha ofrecido (0 si nada). */
export interface Trato { a: string; b: string; nivel: Relacion; propuesta: Relacion; de: string }
/** Noticia sin texto: la interfaz la traduce con `clave` y `p`. */
export interface Noticia { t: number; clave: string; p: Record<string, string | number>; propia: boolean }
export interface Obra { e: Edificio; ini: number; fin: number }
/** Parcela. Mientras hay `obra`, el edificio sigue rindiendo con su nivel anterior. */
export interface Sitio { e: Edificio | null; nv: number; obra?: Obra }
export interface Oferta { plaza: number; tipo: Relacion; t: number }
export interface Guardado {
  v: 1; t: number; res: Record<Recurso, number>; tec: string[]; estudio: { id: string; ini: number; fin: number } | null; naves: Record<IdNave, number>; sitios: Sitio[];
  reclamos: Reclamo[]; vuelos: VueloGuardado[]; rel: Record<number, Relacion>; inf: Record<number, number>; ofertas: Oferta[]; pendientes: Oferta[]; pasos: Paso[]; cronica: Noticia[]; proxOferta: number;
}

/** Una temporada vista por un jugador. TypeScript puro: ni pantalla, ni red, ni reloj del sistema. El tiempo va en minutos de juego. */
export class Partida {
  readonly planetas: Planeta[]; readonly radio: number; jug: Jugador[] = [];
  t = 0; cambio = 1; vuelos: Vuelo[] = []; cronica: Noticia[] = []; avisos: Noticia[] = []; ofertas: Oferta[] = []; pendientes: Oferta[] = [];
  res: Record<Recurso, number> = { cosecha: 230, cristal: 240, saber: 20, influencia: 10 };
  tec = new Set<string>(['v1', 'c1', 'n1']); estudio: { saber: Saber; ini: number; fin: number } | null = null;
  naves: Record<IdNave, number> = { capsula: 1, lanzadera: 0, carguero: 0, crucero: 0, arca: 0 };
  sitios: Sitio[] = (['puerto', 'hogar', 'huerto', null, 'mina', null, null, null, null, null, null, null] as (Edificio | null)[]).map((e) => ({ e, nv: e ? 1 : 0 }));
  pasos = new Set<Paso>(); reclamos: Reclamo[] = []; pulso: Planeta | null = null;
  private rel: Record<number, Relacion> = {}; private inf: Record<number, number> = {}; private humanos: JugadorRed[] = []; private tratos: Trato[] = [];
  private readonly natales: Planeta[]; private readonly agenda: Asentamiento[]; private proxAgenda = 0; private proxBot = 0; private proxOferta = 180; private seq = 1;

  constructor(readonly universo: Universo, readonly yo: { uid: string; nick: string; plaza: number }, guardado: Guardado | null = null, private readonly recuerdo = 0, private readonly azar: () => number = Math.random) {
    const g = generaGalaxia(universo.semilla, universo.tamano);
    this.planetas = g.planetas; this.natales = g.natales; this.agenda = g.agenda; this.radio = g.radio;
    if (guardado) this.carga(guardado); else this.siembraVecinos();
    this.reparte();
  }

  /** Hora del día en el planeta (0 a 24). `amanece` es la hora a la que empezó el universo. */
  amanece = 9;
  /** Hora de luz en el planeta. En ritmo rápido un día de temporada dura 48 s: la luz va doce veces más lenta para que el sol no dé vueltas sin parar. */
  get hora(): number { return (this.t / 60 / (this.universo.ritmo > 1 ? 12 : 1) + this.amanece) % 24; }

  // ---- Consultas
  get terminada(): boolean { return this.t >= DIAS_TEMPORADA * 1440; }
  get dia(): number { return Math.min(DIAS_TEMPORADA, Math.floor(this.t / 1440) + 1); }
  get natal(): Planeta { return this.jug[0].natal; }
  mios(): Planeta[] { return this.planetas.filter((p) => p.de === 0); }
  misVuelos(): Vuelo[] { return this.vuelos.filter((v) => v.de === 0); }
  dominio(id = 0): number { return (this.planetas.filter((p) => p.de === id).length / this.planetas.length) * 100; }
  alianza(): Jugador[] { return this.jug.filter((j) => j.id === 0 || j.rel === 4); }
  clasificacion(): { j: Jugador; v: number }[] { const c = new Map<number, number>(); for (const p of this.planetas) if (p.de >= 0) c.set(p.de, (c.get(p.de) ?? 0) + 1); return this.jug.filter((j) => !j.vacio).map((j) => ({ j, v: ((c.get(j.id) ?? 0) / this.planetas.length) * 100 })).sort((a, b) => b.v - a.v || a.j.id - b.j.id); }
  lejos(p: Planeta, de = 0): number { return Math.min(...this.planetas.filter((m) => m.de === de).map((m) => distancia(m, p))); }
  nivel(e: Edificio): number { return this.sitios.reduce((a, x) => a + (x.e === e ? x.nv : 0), 0); }
  libres(id: IdNave): number { return this.naves[id] - this.misVuelos().filter((v) => v.nave.id === id).length; }
  tieneNave(n: Nave): boolean { return !n.saber || this.tec.has(n.saber); }
  minutos(n: Nave, d: number): number { return Math.max(2, d * n.min * Math.max(0.5, 1 - 0.04 * this.nivel('puerto')) * (this.tec.has('c5') ? 0.8 : 1)); }
  /** El primer viaje es muy corto para que la primera colonia llegue enseguida. */
  duracion(n: Nave, p: Planeta, lento = false): number { if (!this.pasos.has('nave')) return 6; const m = this.minutos(n, this.lejos(p)); return lento ? Math.max(MINUTOS_NOCTURNO, m) : m; }
  costeColonia(lento = false): Coste { const k = SUBIDA.colonia ** (this.mios().length - 1) * (lento ? 0.5 : 1) * (this.tec.has('c4') ? 0.75 : 1); return [Math.round(90 * k), Math.round(70 * k)]; }
  costeEdificio(e: Edificio, nv: number): Coste { const c = EDIFICIOS[e]; return [Math.round(c[0] * SUBIDA.edificio ** nv), Math.round(c[1] * SUBIDA.edificio ** nv)]; }
  obras(): number { return this.sitios.filter((s) => s.obra).length; }
  /** Motivo por el que no se puede construir o mejorar en una parcela, o cadena vacía. */
  pegaObra(i: number, e: Edificio): string { const s = this.sitios[i]; return s.obra || s.nv >= NIVEL_MAX || (s.e && s.e !== e) ? 'pega.obra' : this.obras() >= MAX_OBRAS ? 'pega.obras' : this.puedePagar(this.costeEdificio(e, s.nv)) ? '' : 'pega.recursos'; }
  puedePagar(c: Coste): boolean { return this.res.cosecha >= c[0] && this.res.cristal >= c[1]; }
  ritmo(): Record<Recurso, number> {
    const T = (id: string, v: number) => (this.tec.has(id) ? v : 1), g = (1 + 0.06 * this.nivel('hogar')) * T('h4', 1.15) * (1 + this.recuerdo / 100), h = g * T('h5', 2), c = g * T('c3', 1.3);
    const r: Record<Recurso, number> = { cosecha: PRODUCE.huerto * this.nivel('huerto') * T('h1', 1.1) * T('h2', 1.2) * h, cristal: PRODUCE.mina * this.nivel('mina') * T('h3', 1.25) * h, saber: PRODUCE.lab * this.nivel('lab') * h, influencia: PRODUCE.embajada * this.nivel('embajada') * h };
    for (const p of this.mios()) if (!p.natal && p.esp) { const o = OFICIOS[p.esp]; r[o.recurso] += o.valor * (TIPOS[p.tipo] === p.esp ? 1.5 : 1) * c; }
    r.cosecha += PRODUCE.trato * this.jug.filter((j) => j.id && j.rel >= 2).length; r.influencia = (r.influencia + 0.05) * T('n5', 1.5); return r;
  }
  /** Motivo por el que no se puede enviar la misión, como clave de texto, o cadena vacía si se puede. */
  pega(p: Planeta, m: Mision, n: Nave, lento = false): string {
    if (this.terminada) return 'pega.fin';
    if (this.misVuelos().length >= MAX_INCURSIONES) return 'pega.tres';
    if (this.lejos(p) > n.alcance) return 'pega.lejos';
    if (this.libres(n.id) < 1) return 'pega.nave';
    if (m === 'colonia') return p.de >= 0 || p.va || p.reservado ? 'pega.ocupado' : this.puedePagar(this.costeColonia(lento)) ? '' : 'pega.recursos';
    return m === 'influencia' && this.res.influencia < COSTE_INFLUENCIA ? 'pega.influencia' : '';
  }
  /** Siguiente acuerdo que se puede proponer a un vecino, o 0. */
  siguiente(j: Jugador): Relacion { const s = (j.rel + 1) as Relacion; return j.vacio || j.rel < 1 || j.rel > 3 || !this.tec.has('n' + s) || (s === 4 && this.alianza().length >= MAX_ALIANZA) ? 0 : s; }
  esperando(j: Jugador): boolean { return this.pendientes.some((o) => o.plaza === j.plaza) || this.tratos.some((x) => x.propuesta > x.nivel && x.de === this.yo.uid && (x.a === j.uid || x.b === j.uid)); }

  // ---- Acciones del jugador
  construye(i: number, e: Edificio): boolean {
    if (this.pegaObra(i, e)) return false; const s = this.sitios[i];
    this.gasta(this.costeEdificio(e, s.nv)); s.obra = { e, ini: this.t, fin: this.t + MINUTOS_OBRA[s.nv] }; this.cambio++; if (e === 'lab') this.cumple('lab'); return true;
  }
  nuevaNave(n: Nave): boolean { if (!this.tieneNave(n) || !this.puedePagar(n.coste)) return false; this.gasta(n.coste); this.naves[n.id]++; this.di('n.nave', { nave: n.id }, true); return true; }
  envia(p: Planeta, mision: Mision, nave: Nave, esp: Oficio, lento = false): string {
    const pega = this.pega(p, mision, nave, lento); if (pega) return pega;
    const min = this.duracion(nave, p, lento); if (mision === 'colonia') { this.gasta(this.costeColonia(lento)); p.va = true; } if (mision === 'influencia') this.res.influencia -= COSTE_INFLUENCIA;
    this.vuelos.push({ id: this.seq++, de: 0, nave, o: this.origen(p), a: p, mision, sale: this.t, llega: this.t + min, vuelta: false, esp });
    this.cambio++; this.di('n.despega', { nave: nave.id, planeta: p.n }); this.cumple('nave'); return '';
  }
  estudia(x: Saber): string {
    if (this.tec.has(x.id)) return ''; if (this.estudio) return 'pega.estudio'; if (!x.req.every((r) => this.tec.has(r))) return 'pega.antes'; if (this.res.saber < x.coste) return 'pega.saber';
    this.res.saber -= x.coste; this.estudio = { saber: x, ini: this.t, fin: this.t + x.min }; this.cumple('saber'); return '';
  }
  cambiaOficio(p: Planeta, e: Oficio): void { const r = this.reclamos.find((x) => x.planeta === p.id); if (r && p.de === 0) { r.esp = e; p.esp = e; this.cambio++; } }
  responde(i: number, si: boolean): void {
    const o = this.ofertas.splice(i, 1)[0], j = o && this.enPlaza(o.plaza); if (!j) return;
    if (si && !(o.tipo === 4 && this.alianza().length >= MAX_ALIANZA)) { j.rel = this.rel[j.plaza] = Math.max(j.rel, o.tipo) as Relacion; this.di('n.trato', { n: j.n, tipo: o.tipo }, true); this.cambio++; }
  }
  /** Propone el siguiente acuerdo. Un robot contesta al rato; con una persona, la respuesta llega por la red. */
  propone(j: Jugador): Relacion { const s = this.siguiente(j), c = 10 * s; if (!s || this.res.influencia < c || this.esperando(j)) return 0; this.res.influencia -= c; if (j.bot) this.pendientes.push({ plaza: j.plaza, tipo: s, t: this.t + 25 + this.azar() * 50 }); return s; }

  // ---- Paso del tiempo
  /** Avanza hasta `hasta`. `produce` limita los minutos que generan recursos (tope con el juego cerrado). */
  avanza(hasta: number, produce = Infinity): void {
    const fin = Math.min(hasta, DIAS_TEMPORADA * 1440), vivo = fin - this.t < 120;
    while (this.t < fin) {
      let sig = fin; const ve = (x: number) => { if (x > this.t && x < sig) sig = x; };
      if (this.estudio) ve(this.estudio.fin); for (const s of this.sitios) if (s.obra) ve(s.obra.fin); for (const v of this.vuelos) ve(v.llega); for (const o of this.pendientes) ve(o.t); if (this.agenda[this.proxAgenda]) ve(this.agenda[this.proxAgenda].t);
      const dt = sig - this.t, d = Math.min(dt, produce), r = this.ritmo(); produce -= d; for (const k in r) this.res[k as Recurso] += r[k as Recurso] * d;
      this.t = sig; this.ocurre(vivo);
    }
  }
  private ocurre(vivo: boolean): void {
    for (const s of this.sitios) if (s.obra && s.obra.fin <= this.t) { s.e = s.obra.e; s.nv++; delete s.obra; this.di(s.nv === 1 ? 'n.obra' : 'n.mejora', { edificio: s.e, nv: s.nv }, true); this.cambio++; }
    if (this.estudio && this.t >= this.estudio.fin) { this.tec.add(this.estudio.saber.id); this.di('n.saber', { saber: this.estudio.saber.id }, true); this.estudio = null; this.cambio++; }
    if (this.agenda[this.proxAgenda]?.t <= this.t) this.asigna();
    const ya = this.vuelos.filter((v) => v.llega <= this.t); if (ya.length) { this.vuelos = this.vuelos.filter((v) => v.llega > this.t); ya.forEach((v) => this.llega(v)); this.cambio++; }
    for (const o of this.pendientes.filter((x) => x.t <= this.t)) { const j = this.enPlaza(o.plaza); this.pendientes.splice(this.pendientes.indexOf(o), 1); if (!j) continue; if (this.azar() < 0.85) { j.rel = this.rel[j.plaza] = Math.max(j.rel, o.tipo) as Relacion; this.di('n.trato', { n: j.n, tipo: o.tipo }, true); this.cambio++; } else this.di('n.luego', { n: j.n }, true); }
    if (!vivo) { this.proxBot = this.t; return; }
    while (this.proxBot <= this.t) { this.paseoBot(); this.proxBot += (90 / this.jug.length) * (0.6 + this.azar()); }
    if (this.t >= this.proxOferta) { this.proxOferta = this.t + 240 + this.azar() * 480; const c = this.jug.filter((j) => j.bot && j.rel < 4 && distancia(j.natal, this.natal) < 7 && !this.ofertas.some((o) => o.plaza === j.plaza)); if (c.length && this.ofertas.length < 3) { const j = c[Math.floor(this.azar() * c.length)]; this.lanzaBot(j, NAVES[2], this.natal, 'visita', 40, Math.max(2, j.rel + 1) as Relacion); } }
  }
  private llega(v: Vuelo): void {
    if (v.vuelta) return; const j = this.jug[v.de], p = v.a, o = p.de >= 0 ? this.jug[p.de] : null;
    if (v.de === 0) {
      if (v.mision === 'colonia') { p.va = false; if (p.de < 0) { this.reclamos.push({ planeta: p.id, esp: v.esp ?? TIPOS[p.tipo], desde: v.llega, conq: false }); this.asigna(); this.pulso = p; this.di('n.colonia', { planeta: p.n }, true); this.cumple('colonia'); return; } this.res.cosecha += 60; this.res.cristal += 60; this.di('n.tarde', { planeta: p.n }, true); }
      else if (o?.id && v.mision === 'visita') { if (!o.rel) o.rel = this.rel[o.plaza] = 1; this.res.influencia += 8; this.di('n.visita', { n: o.n, planeta: p.n }, true); this.cumple('visita'); }
      else if (o?.id && v.mision === 'influencia' && !p.natal && o.rel < 3) { const x = (this.inf[p.id] ?? 0) + EMPUJE_INFLUENCIA; if (x >= 100) { delete this.inf[p.id]; this.reclamos = this.reclamos.filter((r) => r.planeta !== p.id); this.reclamos.push({ planeta: p.id, esp: p.esp ?? TIPOS[p.tipo], desde: v.llega, conq: true }); this.asigna(); this.pulso = p; this.di('n.conquista', { planeta: p.n }, true); } else { this.inf[p.id] = x; p.inf = { de: 0, v: x }; this.di('n.influencia', { planeta: p.n, v: x }, true); } }
    } else if (v.oferta && o?.id === 0) { if (!j.rel) j.rel = this.rel[j.plaza] = 1; this.ofertas.unshift({ plaza: j.plaza, tipo: v.oferta, t: this.t }); this.di('n.propone', { n: j.n, tipo: v.oferta }, true); }
    this.vuelos.push({ ...v, id: this.seq++, o: p, a: v.o, vuelta: true, sale: v.llega, llega: v.llega + (v.llega - v.sale) });
  }
  private paseoBot(): void {
    const j = this.jug[Math.floor(this.azar() * this.jug.length)]; if (!j?.bot || this.vuelos.filter((v) => v.de === j.id).length >= 2) return;
    const n = NAVES[Math.min(j.tier, Math.floor((this.t / 1440) / 6))], c = this.planetas.filter((p) => p.de >= 0 && p.de !== j.id && distancia(p, j.natal) <= n.alcance + 1); if (!c.length) return;
    const p = c[Math.floor(this.azar() * c.length)]; this.lanzaBot(j, n, p, 'visita', Math.max(6, distancia(p, j.natal) * n.min));
  }
  private lanzaBot(j: Jugador, nave: Nave, a: Planeta, mision: Mision, min: number, oferta?: Relacion): void { this.vuelos.push({ id: this.seq++, de: j.id, nave, o: j.natal, a, mision, sale: this.t, llega: this.t + min, vuelta: false, oferta }); this.cambio++; if (oferta) this.di('n.vienen', { n: j.n }); }

  // ---- Reparto del mapa. Todos los dispositivos llegan al mismo resultado con los mismos reclamos
  private enPlaza(plaza: number): Jugador | undefined { return this.jug.find((j) => j.plaza === plaza); }
  private indice(plaza: number): number { return plaza === this.yo.plaza ? 0 : plaza < this.yo.plaza ? plaza + 1 : plaza; }
  private reparte(): void {
    const lista: Jugador[] = [];
    this.natales.forEach((natal, plaza) => { const yo = plaza === this.yo.plaza, h = this.humanos.find((x) => x.plaza === plaza), bot = !yo && !h && this.universo.bots, id = this.indice(plaza); lista[id] = { id, plaza, uid: yo ? this.yo.uid : (h?.uid ?? null), n: yo ? this.yo.nick : (h?.nick ?? BOTS[plaza % BOTS.length]), col: yo ? COLORES[0] : COLORES[1 + (plaza % 12)], natal, rel: this.rel[plaza] ?? 0, bot, vacio: !yo && !h && !bot, tier: (plaza * 7) % 3 }; });
    this.jug = lista; this.aplicaTratos(); this.asigna();
  }
  private asigna(): void {
    while (this.agenda[this.proxAgenda]?.t <= this.t) this.proxAgenda++;
    const antes = new Set(this.reclamos.filter((r) => this.planetas[r.planeta].de === 0).map((r) => r.planeta));
    for (const p of this.planetas) { p.de = -1; p.natal = p.reservado = false; p.esp = null; p.inf = this.inf[p.id] ? { de: 0, v: this.inf[p.id] } : null; }
    for (const j of this.jug) { j.natal.natal = true; if (j.vacio) j.natal.reservado = true; else j.natal.de = j.id; }
    const todos = [...this.reclamos.map((r) => ({ ...r, de: 0, u: this.yo.uid })), ...this.humanos.flatMap((h) => h.reclamos.map((r) => ({ ...r, de: this.indice(h.plaza), u: h.uid }))), ...this.agenda.slice(0, this.proxAgenda).filter((a) => this.enPlaza(a.plaza)?.bot).map((a) => ({ planeta: a.planeta, esp: TIPOS[this.planetas[a.planeta].tipo], desde: a.t, conq: false, de: this.indice(a.plaza), u: '~' + a.plaza }))];
    todos.sort((a, b) => a.desde - b.desde || (a.u < b.u ? -1 : 1));
    for (const r of todos) { const p = this.planetas[r.planeta]; if (p && !p.natal && r.desde <= this.t + 5 && (r.conq || p.de < 0)) { p.de = r.de; p.esp = r.esp; } }
    for (const id of antes) if (this.planetas[id].de !== 0) this.di('n.perdida', { planeta: this.planetas[id].n, n: this.jug[this.planetas[id].de]?.n ?? '' }, true);
    this.reclamos = this.reclamos.filter((r) => this.planetas[r.planeta].de === 0); this.cambio++;
  }

  // ---- Red
  /** Lo que ven de mí los demás. */
  publico(): JugadorRed { return { uid: this.yo.uid, nick: this.yo.nick, plaza: this.yo.plaza, reclamos: this.reclamos.map((r) => ({ ...r })), vuelos: this.misVuelos().map(guardaVuelo) }; }
  recibe(humanos: JugadorRed[], tratos: Trato[]): void {
    const nuevos = humanos.filter((h) => h.uid !== this.yo.uid && h.plaza < TAMANOS[this.universo.tamano].plazas), sabia = new Set(this.humanos.map((h) => h.uid)); this.humanos = nuevos; this.tratos = tratos.filter((x) => x.a === this.yo.uid || x.b === this.yo.uid);
    const plazas = new Set(nuevos.map((h) => h.plaza)); this.ofertas = this.ofertas.filter((o) => !plazas.has(o.plaza)); this.pendientes = this.pendientes.filter((o) => !plazas.has(o.plaza));
    this.reparte(); this.vuelos = this.vuelos.filter((v) => v.de === 0 || this.jug[v.de]?.bot);
    for (const h of nuevos) { if (!sabia.has(h.uid)) this.di('n.nuevo', { n: h.nick }, true); for (const v of h.vuelos) if (v.llega > this.t) this.vuelos.push(this.leeVuelo(v, this.indice(h.plaza))); }
    this.cambio++;
  }
  private aplicaTratos(): void {
    for (const x of this.tratos) { const j = this.jug.find((y) => y.uid && y.id && (y.uid === x.a || y.uid === x.b)); if (!j) continue; if (x.nivel > j.rel) { if (x.nivel > (this.rel[j.plaza] ?? 0)) this.di('n.trato', { n: j.n, tipo: x.nivel }, true); this.rel[j.plaza] = x.nivel; } j.rel = Math.max(this.rel[j.plaza] ?? 0, x.nivel) as Relacion; }
  }
  /** Propuestas de otras personas que esperan mi respuesta. */
  tratosRecibidos(): { j: Jugador; tipo: Relacion }[] { return this.tratos.filter((x) => x.propuesta > x.nivel && x.de !== this.yo.uid).flatMap((x) => { const j = this.jug.find((y) => y.id && y.uid === x.de); return j ? [{ j, tipo: x.propuesta }] : []; }); }

  // ---- Guardado
  guarda(): Guardado { return { v: 1, t: this.t, res: { ...this.res }, tec: [...this.tec], estudio: this.estudio && { id: this.estudio.saber.id, ini: this.estudio.ini, fin: this.estudio.fin }, naves: { ...this.naves }, sitios: this.sitios.map((s) => ({ ...s })), reclamos: this.reclamos, vuelos: this.misVuelos().map(guardaVuelo), rel: this.rel, inf: this.inf, ofertas: this.ofertas, pendientes: this.pendientes, pasos: [...this.pasos], cronica: this.cronica.slice(0, 12), proxOferta: this.proxOferta }; }
  private carga(g: Guardado): void {
    this.t = this.proxBot = g.t; this.res = { ...g.res }; this.tec = new Set(g.tec); this.naves = { ...g.naves }; this.sitios = g.sitios.map((s) => ({ ...s })); this.reclamos = g.reclamos.map((r) => ({ ...r })); this.rel = { ...g.rel }; this.inf = { ...g.inf }; this.ofertas = [...g.ofertas]; this.pendientes = [...g.pendientes]; this.pasos = new Set(g.pasos); this.cronica = [...g.cronica]; this.proxOferta = g.proxOferta;
    const s = g.estudio && SABERES.find((x) => x.id === g.estudio?.id); this.estudio = s && g.estudio ? { saber: s, ini: g.estudio.ini, fin: g.estudio.fin } : null;
    this.vuelos = g.vuelos.map((v) => this.leeVuelo(v, 0)); for (const v of this.vuelos) if (v.mision === 'colonia' && !v.vuelta) v.a.va = true;
  }
  private leeVuelo(v: VueloGuardado, de: number): Vuelo { return { ...v, id: this.seq++, de, nave: NAVES.find((n) => n.id === v.nave) ?? NAVES[0], o: this.planetas[v.o], a: this.planetas[v.a] }; }
  private siembraVecinos(): void { this.di('n.hola', {}); }
  private origen(p: Planeta): Planeta { return this.mios().filter((m) => m !== p).reduce((a, b) => (distancia(b, p) < distancia(a, p) ? b : a)); }
  private gasta(c: Coste): void { this.res.cosecha -= c[0]; this.res.cristal -= c[1]; }
  private cumple(x: Paso): void { if (this.pasos.has(x)) return; this.pasos.add(x); const pr = PREMIOS[x]; for (const k in pr) this.res[k as Recurso] += pr[k as Recurso] ?? 0; this.di('n.paso.' + x, {}, true); }
  private di(clave: string, p: Noticia['p'], propia = false): void { const n = { t: this.t, clave, p, propia }; this.cronica.unshift(n); this.cronica.length = Math.min(this.cronica.length, 40); if (propia) this.avisos.push(n); }
}
const guardaVuelo = (v: Vuelo): VueloGuardado => ({ nave: v.nave.id, o: v.o.id, a: v.a.id, mision: v.mision, sale: v.sale, llega: v.llega, vuelta: v.vuelta, ...(v.esp ? { esp: v.esp } : {}) });
