import { computed, inject, Injectable, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Navegacion } from '../navegacion';
import { Capitulo, CAPITULOS, Mandos, Pantalla } from './capitulos';

/** Lleva el tutorial guiado: abre la partida de prácticas, coloca cada capítulo, comprueba cuándo se cumple un paso y vuelve a la partida de verdad. */
@Injectable({ providedIn: 'root' })
export class Guia {
  private readonly g = inject(Juego); private readonly nav = inject(Navegacion);
  readonly cap = signal(-1); readonly n = signal(0); /** Luceros ganados al acabar, o 0 si ya se habían ganado antes. */ readonly premio = signal(0); /** Había una partida abierta a la que volver. */ readonly vuelve = signal(false);
  readonly capitulo = computed<Capitulo | null>(() => CAPITULOS[this.cap()] ?? null); readonly paso = computed(() => this.capitulo()?.pasos[this.n()] ?? null);
  /** Primer capítulo sin ver, o el primero si ya están todos. */
  readonly siguiente = computed(() => Math.max(0, CAPITULOS.findIndex((c) => !this.visto(c.id))));
  /** Capítulos sin ver. */ readonly faltan = computed(() => CAPITULOS.filter((c) => !this.visto(c.id)).length);
  /** `sigue`: los que falten, uno tras otro. `solo`: se repite un capítulo. `todo`: se repiten todos. */ private plan: 'sigue' | 'solo' | 'todo' = 'sigue'; private giro = 0; private yaw: number | null = null; private desde = 0;

  visto(id: string): boolean { return !!this.g.perfil().tutorial?.hechos.includes(id); }
  /** Sin capítulo, sigue por donde iba o lo repite todo. */
  empieza(i?: number): void {
    this.plan = i === undefined ? (this.faltan() ? 'sigue' : 'todo') : this.visto(CAPITULOS[i].id) ? 'solo' : 'sigue';
    if (!this.g.practica()) { this.vuelve.set(!!this.g.partida()); this.g.ensaya(); } this.g.aprende(); this.nav.pagina.set('juego'); this.abre(i ?? this.siguiente());
  }
  /** Pasa al paso siguiente. Al acabar un capítulo lo da por visto y abre el que toque. */
  avanza(): void {
    const c = this.capitulo(), x = this.paso(); if (!c || !x) return; x.alSeguir?.(this.mandos());
    if (this.n() < c.pasos.length - 1) { this.n.update((n) => n + 1); if (this.paso()?.id === 'fin') this.g.aprende(c.id); this.entra(); } else { if (x.id !== 'fin') this.g.aprende(c.id); this.otro(); }
  }
  /** Lo saltado no cuenta como visto: queda pendiente en el índice. */
  salta(): void { this.otro(); }
  private otro(): void {
    const i = this.cap(), final = CAPITULOS.length - 1; if (this.paso()?.id === 'fin' || this.plan === 'solo') return void this.sale(); if (this.plan === 'todo') return i < final ? this.abre(i + 1) : void this.sale();
    const j = CAPITULOS.findIndex((c, k) => k > i && !this.visto(c.id)); if (j >= 0) this.abre(j); else if (!this.g.perfil().tutorial?.premio) this.abre(final, CAPITULOS[final].pasos.length - 1); else void this.sale();
  }
  /** Cierra el tutorial. Vuelve a la partida que había o lleva a donde se crea una. */
  async sale(): Promise<void> {
    const fin = this.paso()?.id === 'fin'; this.cap.set(-1); this.limpia(); if (await this.g.deja(this.vuelve())) { this.nav.pagina.set('juego'); this.nav.ve('planeta'); return; }
    this.nav.pagina.set(!fin || !this.g.perfil().apodoFirme ? 'inicio' : this.nav.codigo() ? 'unirse' : 'crear');
  }
  /** Se llama varias veces por segundo mientras el tutorial está abierto. Devuelve si el paso ya está hecho. */
  mira(): boolean {
    const x = this.paso(), e = this.nav.escena(); if (!x || !e || !this.g.practica()) return false; const y = e.vista.yaw; if (this.yaw !== null) this.giro += Math.abs(y - this.yaw); this.yaw = y; x.sigue?.(this.mandos()); if (!x.hecho?.(this.g.p(), this.pantalla())) return false;
    this.g.sonido.suena('logro'); this.avanza(); return true;
  }
  private abre(i: number, n = 0): void { this.cap.set(i); this.n.set(n); CAPITULOS[i].prepara(this.g.p()); this.limpia(); this.entra(); }
  private entra(): void {
    const x = this.paso(); if (!x) return; this.giro = 0; this.yaw = null; this.desde = performance.now(); if (x.id === 'fin') this.premio.set(this.faltan() ? 0 : this.g.gradua());
    if (x.vista) { const p = this.g.p(); if (x.vista === 'planeta') p.pisa(p.natal); this.nav.batalla.set(null); this.nav.ve(x.vista); this.camara(x.vista); } x.antes?.(this.mandos()); this.g.refresca();
  }
  /** Pone la cámara de frente a las parcelas o centrada en casa, para que lo que se señala esté a la vista. */
  private camara(v: 'planeta' | 'galaxia'): void { const e = this.nav.escena(), h = this.g.p().natal; if (!e) return; if (v === 'planeta') { e.vista.sigue = null; e.vista.yaw = 0.12; e.vista.pit = 0.3; e.vista.d = 4.1; } else { e.vista.D = 9; e.ve(h); } }
  private limpia(): void { this.nav.batalla.set(null); this.nav.cine.set(false); if (this.g.partida()) this.nav.ve('planeta'); }
  private mandos(): Mandos { return { p: this.g.p(), presta: (n) => this.g.presta(n), adelanta: (min) => this.g.adelanta(min) }; }
  private pantalla(): Pantalla { const n = this.nav; return { vista: n.vista(), sitio: n.sitio(), planeta: n.planeta(), charla: n.charla(), cine: n.cine(), encargos: n.encargos() !== null, giro: this.giro, segundos: (performance.now() - this.desde) / 1000, hay: (s) => !!document.querySelector(s) }; }
}
