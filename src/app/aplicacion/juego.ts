import { computed, inject, Injectable, signal } from '@angular/core';
import { EDICION, HORAS_AUSENTE, RECUERDO_MAX, Recurso, RECURSOS, Tamano } from '../dominio/catalogo';
import { creaAzar, nuevoCodigo, Universo } from '../dominio/galaxia';
import type { Adorno } from '../dominio/encargos';
import type { IdHallazgo } from '../dominio/expediciones';
import { PREMIO_FARO } from '../dominio/faro';
import { ordenPlazas } from '../dominio/llegada';
import { LUCEROS } from '../dominio/luceros';
import { claveApodo, Guardado, Jugador, Noticia, Partida } from '../dominio/partida';
import { Almacen } from './puertos/almacen';
import { Cuentas } from './puertos/cuentas';
import { Red } from './puertos/red';
import { Sonido } from './puertos/sonido';

export type Idioma = 'es' | 'en';
export type Graficos = 'ligeros' | 'normales' | 'altos';
export interface Perfil { apodo: string; apodoFirme: boolean; idioma: Idioma; musica: number; efectos: number; graficos: Graficos; recuerdo: number; ultimo: string | null; recuerdos: { nombre: string; dominio: number }[]; edicion?: number; /** Luceros en el monedero. Valen en todas las partidas. */ luceros?: number; /** Capítulos del tutorial ya vistos. Si no está, todavía no se ha preguntado. */ tutorial?: { readonly hechos: readonly string[]; readonly premio?: boolean }; /** Adornos ganados en cualquier temporada, con su sitio. */ adornos?: readonly Adorno[]; /** Hallazgos de las expediciones, de cualquier temporada. */ hallazgos?: readonly IdHallazgo[]; /** Faros que ha ayudado a encender. */ faros?: number; /** La última novedad que ha visto. */ novedades?: string; /** Minuto del día, en hora local, en que empieza el descanso. */ descanso?: number }
interface Ficha { universo: Universo; plaza: number; uid: string; guardado: Guardado; real: number; edicion?: number; luceros?: number }
/** Lo que se cuenta al volver. `desde`: minuto de juego en que se cerró la partida. */
export interface Regreso { minutos: number; ganado: Partial<Record<Recurso, number>>; desde: number }
/** Minutos del día entre la hora de quien juega y la UTC, que es la que se comparte. */
const aUtc = (m: number): number => (((m + new Date().getTimezoneOffset()) % 1440) + 1440) % 1440;
export const DESCANSO_INICIAL = 23 * 60;
/** Universo de la partida de prácticas. Con esta semilla hay un planeta helado libre al lado y un vecino que admite pactos a dos saltos. */
const PRACTICA = { semilla: 3424, ritmo: 30, /** Empieza con la galaxia ya algo poblada. */ dia: 2.4 };

/** Casos de uso: une la partida con el reloj, el guardado y la red. La interfaz solo habla con esta clase. */
@Injectable({ providedIn: 'root' })
export class Juego {
  private readonly almacen = inject(Almacen); readonly red = inject(Red); readonly cuentas = inject(Cuentas); readonly sonido = inject(Sonido);
  readonly perfil = signal<Perfil>({ apodo: '', apodoFirme: false, idioma: navigator.language.startsWith('es') ? 'es' : 'en', musica: 60, efectos: 80, graficos: 'normales', recuerdo: 0, ultimo: null, recuerdos: [], ...this.almacen.lee<Partial<Perfil>>('perfil') });
  readonly partida = signal<Partida | null>(null); readonly regreso = signal<Regreso | null>(null); readonly cuenta = signal<string | null>(null);
  /** Hay abierta una partida de prácticas: no se guarda, no se comparte y sus luceros son prestados. */ readonly practica = signal(false); private readonly prestados = signal(0);
  /** Luceros que se pueden gastar ahora. */ readonly luceros = computed(() => (this.practica() ? this.prestados() : (this.perfil().luceros ?? 0)));
  private readonly tic = signal(0);
  /** La partida, renotificada en cada latido. Leerla en una plantilla la mantiene al día. */
  readonly p = computed(() => { this.tic(); return this.partida() as Partida; }, { equal: () => false });
  private uid = ''; private baja: (() => void) | null = null; private latido = 0; private ultimoGuardado = 0; private ultimaNube = 0; private publicado = '';

  constructor() {
    if (this.perfil().edicion !== EDICION) this.deCero();
    this.sonido.volumen(this.perfil().musica / 100, this.perfil().efectos / 100);
    if (this.cuentas.disponible) this.cuentas.actual().then((c) => this.cuenta.set(c), () => undefined);
    addEventListener('pointerdown', () => this.sonido.arranca(), { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.guarda(true); else this.late(); }); addEventListener('pagehide', () => this.guarda(true));
  }
  ajusta(c: Partial<Perfil>): void { this.perfil.update((p) => ({ ...p, ...c })); this.almacen.escribe('perfil', this.perfil()); this.sonido.volumen(this.perfil().musica / 100, this.perfil().efectos / 100); }
  /** Borra las partidas de este dispositivo y deja el juego como el primer día, con el tutorial. Se conservan el apodo, el idioma, el sonido y los gráficos. */
  deCero(): void {
    clearInterval(this.latido); this.baja?.(); this.baja = null; this.practica.set(false); this.partida.set(null); this.regreso.set(null);
    for (const k of this.almacen.claves()) if (/^(partida|sala)\./.test(k)) this.almacen.borra(k);
    this.ajusta({ ultimo: null, recuerdo: 0, recuerdos: [], adornos: [], hallazgos: [], faros: 0, luceros: 0, tutorial: undefined, edicion: EDICION });
  }
  /** Comprueba el apodo y, si está libre, lo reserva y lo guarda. */
  async ponApodo(apodo: string): Promise<'ok' | 'corto' | 'ocupado' | 'error'> {
    const a = apodo.trim().replace(/\s+/g, ' '), n = this.perfil(); if (claveApodo(a).length < 2) return 'corto'; if (n.apodoFirme && a === n.apodo) return 'ok';
    try { if (!(await this.red.reserva(a, n.apodoFirme ? n.apodo : ''))) return 'ocupado'; } catch { return 'error'; } this.ajusta({ apodo: a, apodoFirme: true }); return 'ok';
  }
  refresca(): void { const p = this.partida(); if (p) this.ingresa(p); this.tic.update((n) => n + 1); }
  ficha(codigo: string | null): { universo: Universo; dia: number } | null { const f = codigo && this.almacen.lee<Ficha>('partida.' + codigo); return f ? { universo: f.universo, dia: Math.floor((this.ahora(f.universo)) / 1440) + 1 } : null; }

  async crea(o: { nombre: string; tamano: Tamano; bots: boolean; robots?: number; abierto: boolean; ritmo: number }): Promise<void> {
    this.uid = await this.red.uid(); const semilla = Math.floor(Math.random() * 2 ** 31), codigo = nuevoCodigo(creaAzar(semilla ^ Date.now()));
    const u: Universo = { ...o, codigo, semilla, creado: Date.now(), creador: this.uid, edicion: EDICION }; await this.red.crea(u); await this.entra(u);
  }
  /** Entra en un universo nuevo o vuelve a uno en el que ya jugaba. */
  async entra(u: Universo, invita: number | null = null): Promise<boolean> {
    this.uid = await this.red.uid(); const plaza = await this.red.entra(u, this.uid, ordenPlazas(u, invita)); if (plaza < 0) return false; const f = this.almacen.lee<Ficha>('partida.' + u.codigo);
    this.abre(u, plaza, f?.uid === this.uid && f.plaza === plaza ? f : null, invita); return true;
  }
  async continua(): Promise<boolean> {
    const c = this.perfil().ultimo, f = c && this.almacen.lee<Ficha>('partida.' + c); if (!f) return false;
    try { this.uid = await this.red.uid(); } catch { this.uid = f.uid; } if (this.uid !== f.uid) return this.entra(f.universo); this.abre(f.universo, f.plaza, f); return true;
  }
  sale(): void { this.guarda(true); clearInterval(this.latido); this.baja?.(); this.baja = null; this.partida.set(null); this.regreso.set(null); }

  // ---- Tutorial
  /** Abre la partida de prácticas. La de verdad se guarda antes y no se toca. */
  ensaya(): void {
    this.guarda(true); clearInterval(this.latido); this.baja?.(); this.baja = null; this.regreso.set(null); const { semilla, ritmo, dia } = PRACTICA;
    const p = new Partida({ codigo: 'PRACTICA', nombre: '', tamano: 'pequeno', bots: true, abierto: false, ritmo, semilla, creado: Date.now() - ((dia * 1440) / ritmo) * 60000, creador: '' }, { uid: 'practica', nick: this.perfil().apodo || 'Nova', plaza: 0 }, null, 0, creaAzar(semilla));
    p.avanza(this.ahora(p.universo), 0); this.prestados.set(5); this.practica.set(true); this.partida.set(p); this.latido = window.setInterval(() => this.late(), 500);
  }
  /** Luceros prestados para una lección. */
  presta(n: number): void { this.prestados.set(n); }
  /** Cierra la partida de prácticas y vuelve a la de verdad, si había una abierta. */
  async deja(vuelve: boolean): Promise<boolean> { if (!this.practica()) return false; clearInterval(this.latido); this.practica.set(false); this.partida.set(null); if (!vuelve || !(await this.continua())) return false; this.regreso.set(null); return true; }
  /** Apunta un capítulo del tutorial. Sin capítulo, solo deja dicho que ya se ha preguntado. */
  aprende(capitulo?: string): void { const x = this.perfil().tutorial, h = x?.hechos ?? []; this.ajusta({ tutorial: { ...x, hechos: capitulo && !h.includes(capitulo) ? [...h, capitulo] : h } }); }
  /** Premio por acabar el tutorial: solo la primera vez. Devuelve los luceros que se ganan. */
  gradua(): number { const x = this.perfil().tutorial; if (x?.premio) return 0; this.ajusta({ tutorial: { hechos: x?.hechos ?? [], premio: true }, luceros: (this.perfil().luceros ?? 0) + LUCEROS.tutorial }); return LUCEROS.tutorial; }

  /** Termina ya la obra de una parcela a cambio de luceros. */
  acelera(i: number): boolean { const p = this.p(), c = p.precioObra(i); if (!c || this.luceros() < c || !p.acelera(i)) return false; if (this.practica()) this.prestados.update((n) => n - c); else this.ajusta({ luceros: this.luceros() - c }); this.late(); this.guarda(); return true; }
  /** Pasa al monedero lo ganado en la partida. */
  private ingresa(p: Partida): void { if (!p.luceros) return; const n = p.luceros; p.luceros = 0; if (!this.practica()) this.ajusta({ luceros: (this.perfil().luceros ?? 0) + n }); }

  /** Propone el siguiente acuerdo a un vecino, sea robot o persona. */
  propone(j: Jugador): void { const p = this.p(), s = p.propone(j); if (s && !j.bot && j.uid) this.red.propone(p.universo.codigo, this.uid, j.uid, s).catch(() => undefined); this.sonido.suena(s ? 'aviso' : 'no'); this.refresca(); }
  contesta(j: Jugador, si: boolean): void { if (j.uid) this.red.contesta(this.p().universo.codigo, this.uid, j.uid, si).catch(() => undefined); this.sonido.suena(si ? 'logro' : 'toque'); }
  private ayudoFaro(): boolean { const p = this.p(), f = p.faro(); return f.encendido !== null && f.ayudan.has(p.yo.plaza); }
  /** El recuerdo con el que empezaría la temporada siguiente si esta acabara ahora. */
  recuerdoDe(): number { const p = this.p(), d = p.alianza().reduce((a, j) => a + p.dominio(j.id), 0); return Math.min(RECUERDO_MAX, this.perfil().recuerdo + 2 + Math.round(d / 5) + (this.ayudoFaro() ? PREMIO_FARO : 0)); }
  /** Guarda el recuerdo de la temporada terminada: hasta un 20 % más de producción en la siguiente. */
  cierraTemporada(): void { const p = this.p(), d = p.alianza().reduce((a, j) => a + p.dominio(j.id), 0), n = this.perfil(); this.ajusta({ recuerdo: this.recuerdoDe(), ...(this.ayudoFaro() ? { faros: (n.faros ?? 0) + 1 } : {}), recuerdos: [...n.recuerdos, { nombre: p.universo.nombre, dominio: d }], ultimo: null }); this.sale(); }
  vaciaAvisos(): Noticia[] { return this.partida()?.avisos.splice(0) ?? []; }

  // ---- Cuenta
  async conecta(como: () => Promise<string>): Promise<void> {
    const quien = await como(); this.cuenta.set(quien); this.uid = await this.red.uid(); let mejor: Ficha | null = null;
    for (const c of await this.cuentas.baja()) { const nube = JSON.parse(c.datos) as Ficha; if (nube.edicion !== EDICION) continue; const aqui = this.almacen.lee<Ficha>('partida.' + c.codigo); if (!aqui || nube.real > aqui.real) this.almacen.escribe('partida.' + c.codigo, nube); if ((nube.luceros ?? 0) > (this.perfil().luceros ?? 0)) this.ajusta({ luceros: nube.luceros }); if (!mejor || nube.real > mejor.real) mejor = nube; }
    if (mejor && !this.perfil().ultimo) this.ajusta({ ultimo: mejor.universo.codigo }); this.ultimaNube = 0; this.guarda(true);
  }
  async desconecta(): Promise<void> { this.guarda(true); await this.cuentas.sale(); this.cuenta.set(null); }

  private ahora(u: Universo): number { return Math.max(0, ((Date.now() - u.creado) / 60000) * u.ritmo); }
  private abre(u: Universo, plaza: number, f: Ficha | null, invita: number | null = null): void {
    clearInterval(this.latido); this.baja?.(); const p = new Partida(u, { uid: this.uid, nick: this.perfil().apodo || 'Nova', plaza }, f?.guardado ?? null, this.perfil().recuerdo);
    // Si ha cambiado la hora oficial o la zona de quien juega, el descanso se mueve con él
    if (!p.descanso) p.descanso = { m: aUtc(this.descanso()), desde: 0 }; else if (p.descanso.m !== aUtc(this.descanso())) this.mueveDescanso(p);
    { const ya = new Set(p.adornos.map((a) => a.id)); p.adornos = [...p.adornos, ...(this.perfil().adornos ?? []).filter((a) => !ya.has(a.id))]; p.hallazgos = [...new Set([...p.hallazgos, ...(this.perfil().hallazgos ?? [])])]; }
    if (u.ritmo === 1) { const d = new Date(u.creado); p.amanece = d.getHours() + d.getMinutes() / 60; }
    if (f) { const antes = { ...p.res }, fuera = this.ahora(u) - p.t, desde = p.t; p.avanza(this.ahora(u), HORAS_AUSENTE * 60 * u.ritmo); const min = (Date.now() - f.real) / 60000; if (min > 3 && fuera > 0) this.regreso.set({ minutos: min, ganado: Object.fromEntries(RECURSOS.map((r) => [r, Math.max(0, p.res[r] - antes[r])])), desde }); }
    else p.acoge(this.ahora(u), invita);
    this.partida.set(p); this.publicado = ''; this.ajusta({ ultimo: u.codigo }); this.guarda(true);
    this.baja = this.red.escucha(u.codigo, (e) => { p.recibe(e.jugadores, e.tratos, e.dialogos); this.refresca(); }); this.latido = window.setInterval(() => this.late(), 500);
  }
  /** Hora local, en minutos, a la que empieza el descanso. */
  descanso(): number { return this.perfil().descanso ?? DESCANSO_INICIAL; }
  /** Cambia el descanso. El de hoy no se toca: vale a partir de la próxima medianoche. */
  ponDescanso(m: number): void { this.ajusta({ descanso: m }); const p = this.partida(); if (p) { this.mueveDescanso(p); this.late(); } }
  private mueveDescanso(p: Partida): void { const d = new Date(); d.setHours(24, 0, 0, 0); p.ponDescanso(aUtc(this.descanso()), ((d.getTime() - p.universo.creado) / 60000) * p.universo.ritmo); }
  /** Acaba el descanso de hoy antes de tiempo. */
  despierta(): void { this.partida()?.despierta(); this.sonido.suena('aviso'); this.late(); }
  /** Hace como si el juego hubiera estado cerrado. Solo se usa en las herramientas de prueba. */
  ausenta(min: number): void { const p = this.partida(); if (!p) return; const antes = { ...p.res }, desde = p.t; p.universo.creado -= min * 60000; p.avanza(this.ahora(p.universo), HORAS_AUSENTE * 60 * p.universo.ritmo); this.regreso.set({ minutos: min, desde, ganado: Object.fromEntries(RECURSOS.map((r) => [r, Math.max(0, p.res[r] - antes[r])])) }); this.late(); }
  private late(): void { const p = this.partida(); if (!p) return; p.avanza(this.ahora(p.universo)); if (this.practica()) return this.refresca(); if (p.adornos !== this.perfil().adornos && p.adornos.length) this.ajusta({ adornos: p.adornos }); if (p.hallazgos !== this.perfil().hallazgos && p.hallazgos.length) this.ajusta({ hallazgos: p.hallazgos }); this.refresca(); this.publica(p); this.habla(p); if (Date.now() - this.ultimoGuardado > 10000) this.guarda(); }
  /** Manda lo nuevo de cada charla. Si falla la conexión, se queda pendiente para el siguiente latido. */
  private habla(p: Partida): void { for (const plaza of [...p.sucios]) { p.sucios.delete(plaza); const j = p.jug.find((x) => x.plaza === plaza); if (j && !j.bot && j.uid) this.red.habla(p.universo.codigo, this.uid, j.uid, p.misActos(j)).catch(() => { setTimeout(() => p.sucios.add(plaza), 5000); }); } }
  /** Adelanta el reloj del universo. Solo se usa en las herramientas de prueba. */
  adelanta(min: number): void { const p = this.partida(); if (!p) return; p.universo.creado -= (min / p.universo.ritmo) * 60000; this.late(); }
  private publica(p: Partida): void { const j = p.publico(), t = JSON.stringify(j); if (t === this.publicado) return; const antes = this.publicado; this.publicado = t; this.red.publica(p.universo.codigo, j).catch(() => { this.publicado = antes; }); }
  guarda(nube = false): void {
    const p = this.partida(); if (!p || this.practica()) return; this.ultimoGuardado = Date.now(); const f: Ficha = { universo: p.universo, plaza: p.yo.plaza, uid: this.uid, guardado: p.guarda(), real: Date.now(), edicion: EDICION, luceros: this.perfil().luceros ?? 0 }; this.almacen.escribe('partida.' + p.universo.codigo, f);
    if (this.cuenta() && (nube || Date.now() - this.ultimaNube > 120000)) { this.ultimaNube = Date.now(); this.cuentas.sube({ codigo: p.universo.codigo, datos: JSON.stringify(f), real: f.real }).catch(() => undefined); }
  }
}
