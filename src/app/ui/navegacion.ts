import { computed, inject, Injectable, signal } from '@angular/core';
import { Juego } from '../aplicacion/juego';
import type { Batalla } from '../dominio/combate';
import type { IdAdorno } from '../dominio/encargos';
import type { IdDestino } from '../dominio/expediciones';
import type { Planeta } from '../dominio/galaxia';
import { Escena, retratosCaza } from '../infraestructura/render/escena.js';
import { NAVES } from '../dominio/catalogo';

export type Pagina = 'inicio' | 'crear' | 'unirse' | 'ajustes' | 'cuenta' | 'ayuda' | 'descanso' | 'tutorial' | 'novedades' | 'juego';
export type Vista = 'planeta' | 'galaxia' | 'flota' | 'saber' | 'vecinos' | 'liga';
export type HojaFlota = 'tra' | 'esc' | 'rut' | 'exp';
/** Expedición a pantalla completa: prepararla, seguirla o ver qué han traído. */
export type HojaExpedicion = { v: 'prepara'; d: IdDestino } | { v: 'camino' } | { v: 'vuelta' };
/** Reliquias: la lista, una por dentro o la que se acaba de conseguir. */
export type HojaReliquia = { v: 'lista' } | { v: 'una' | 'logro'; p: number };
/** Lo que se ve de los encargos: la ficha de quien pide algo, la lista, la fiesta por cumplir los tres o el adorno que se está colocando. */
export type HojaEncargos = { v: 'uno'; i: number } | { v: 'lista' } | { v: 'fiesta' } | { v: 'mueve'; id: IdAdorno };
/** Qué se ve en pantalla. La escena 3D sigue a estas señales. */
@Injectable({ providedIn: 'root' })
export class Navegacion {
  private readonly juego = inject(Juego);
  readonly pagina = signal<Pagina>('inicio'); readonly vista = signal<Vista>('planeta'); readonly escena = signal<Escena | null>(null); readonly codigo = signal(''); /** Plaza de quien invita, si se llega con su enlace. */ readonly invita = signal<number | null>(null);
  readonly sitio = signal<number | null>(null); readonly planeta = signal<Planeta | null>(null); readonly tarjeta = signal(false); readonly batalla = signal<Batalla | null>(null); /** Plaza del vecino con el que se habla. */ readonly charla = signal<number | null>(null); /** La mano de los primeros pasos. */ readonly guia = signal(true); readonly fotosCaza = signal<Record<string, string>>({}); readonly mensajes = signal<{ id: number; txt: string }[]>([]);
  readonly encargos = signal<HojaEncargos | null>(null);
  /** Pestaña con la que se abre la flota y, si se viene de un planeta, con quién abrir la ruta. */ readonly flota = signal<HojaFlota | null>(null); readonly ruta = signal<Planeta | null>(null);
  /** Abre las rutas. Con planeta, va directa a abrir una con él. */
  rutas(p: Planeta | null = null): void { this.flota.set('rut'); this.ruta.set(p); this.ve('flota'); }
  readonly expedicion = signal<HojaExpedicion | null>(null);
  expediciones(): void { this.flota.set('exp'); this.ve('flota'); }
  readonly reliquia = signal<HojaReliquia | null>(null);
  /** El Faro: cómo va, lo de hoy o la última noche. */ readonly faro = signal<'faro' | 'llevar' | 'final' | null>(null);
  /** El registro de la galaxia, abierto entero. */ readonly registro = signal(false);
  /** Combate que se ha visto acabar, mientras se enseña su resultado. */ readonly visto = signal<Batalla | null>(null);
  /** Cámara de cine en el combate que se está viendo. */ readonly cine = signal(false);
  /** Combate en marcha en el planeta que se tiene delante, o `null`. */
  readonly combate = computed<Batalla | null>(() => { const p = this.juego.p(); return p && this.pagina() === 'juego' && this.vista() === 'planeta' && !this.batalla() ? (p.combateEn(p.mundo) ?? null) : null; });
  private antes: Pagina = 'inicio'; private seq = 0;
  va(p: Pagina): void { const fuera = ['ajustes', 'cuenta', 'ayuda', 'descanso', 'tutorial', 'novedades']; if (fuera.includes(p) && !fuera.includes(this.pagina())) this.antes = this.pagina(); this.pagina.set(p); this.juego.sonido.suena('toque'); }
  /** Vuelve al inicio como si se abriera la web por primera vez. */
  reinicia(): void { this.cierra(); this.tarjeta.set(false); this.charla.set(null); this.batalla.set(null); this.cine.set(false); this.guia.set(true); this.antes = 'inicio'; this.va('inicio'); this.vista.set('planeta'); }
  vuelve(): void { this.pagina.set(this.antes); }
  ve(v: Vista): void { this.cierra(); this.tarjeta.set(false); this.charla.set(null); this.visto.set(null); this.vista.set(v); const e = this.escena(); if (e) { e.vista.sigue = null; if (v === 'planeta' || v === 'galaxia') e.vista.m = v; } this.juego.sonido.suena('toque'); }
  cierra(): void { this.expedicion.set(null); this.registro.set(false); this.reliquia.set(null); this.faro.set(null); this.sitio.set(null); this.planeta.set(null); this.encargos.set(null); const e = this.escena(); e?.elige(null); e?.alcance(0); }
  abreSitio(i: number): void { this.planeta.set(null); this.encargos.set(null); this.sitio.set(i); this.juego.sonido.suena('toque'); }
  abrePlaneta(p: Planeta | null): void { if (!p) return this.cierra(); this.sitio.set(null); this.planeta.set(p); this.escena()?.elige(p); this.escena()?.ve(p); this.juego.sonido.suena('toque'); }
  /** Aterriza en uno de mis planetas para verlo y construir. */
  pisa(p: Planeta): void { if (this.juego.p().pisa(p)) this.ve('planeta'); this.juego.refresca(); }
  /** Se acerca al planeta de otro. Con `ficha`, abre además el panel con sus defensas y los viajes. */
  observa(p: Planeta, ficha = true): void { this.juego.p().mira(p); this.ve('planeta'); if (ficha && !this.juego.p().combateEn(p)) this.planeta.set(p); this.juego.refresca(); }
  /** Va a ver un combate en marcha. */
  acude(b: Batalla): void { this.observa(this.juego.p().planetas[b.planeta], false); }
  habla(plaza: number): void { this.cierra(); this.charla.set(plaza); this.juego.sonido.suena('toque'); }
  /** Las naves de combate pesan: se descargan la primera vez que hay que enseñarlas. */
  cargaCazas(): void { const e = this.escena(); if (e && !this.fotosCaza()['centella']) retratosCaza(e).then((f) => this.fotosCaza.set(f), () => undefined); }
  /** Si la temporada ha acabado, enseña la última noche. */
  abreFaro(): void { const p = this.juego.p(); p.sabeFaro = true; this.faro.set(p.terminada ? 'final' : 'faro'); this.juego.sonido.suena('toque'); }
  mapa(p: Planeta): void { this.ve('galaxia'); const e = this.escena(); if (e) e.vista.D = Math.min(e.vista.D, 11); this.abrePlaneta(p); }
  avisa(txt: string): void { const id = this.seq++; this.mensajes.update((l) => [...l.slice(-1), { id, txt }]); setTimeout(() => this.mensajes.update((l) => l.filter((m) => m.id !== id)), 4500); }
  /** Planeta libre más cercano que se pueda colonizar con lo que hay en el hangar. */
  libreCercano(): Planeta | undefined { const p = this.juego.p(), n = [...NAVES].reverse().find((x) => p.naves[x.id])?.alcance ?? 3; return p.planetas.filter((x) => x.de < 0 && !x.va && !x.reservado && p.lejos(x) <= n).sort((a, b) => p.lejos(a) - p.lejos(b))[0]; }
}
