import { inject, Injectable, signal } from '@angular/core';
import { Juego } from '../aplicacion/juego';
import type { Planeta } from '../dominio/galaxia';
import type { Escena } from '../infraestructura/render/escena.js';
import { NAVES } from '../dominio/catalogo';

export type Pagina = 'inicio' | 'crear' | 'unirse' | 'ajustes' | 'cuenta' | 'juego';
export type Vista = 'planeta' | 'galaxia' | 'flota' | 'saber' | 'vecinos' | 'liga';
/** Qué se ve en pantalla. La escena 3D sigue a estas señales. */
@Injectable({ providedIn: 'root' })
export class Navegacion {
  private readonly juego = inject(Juego);
  readonly pagina = signal<Pagina>('inicio'); readonly vista = signal<Vista>('planeta'); readonly escena = signal<Escena | null>(null); readonly codigo = signal('');
  readonly sitio = signal<number | null>(null); readonly planeta = signal<Planeta | null>(null); readonly tarjeta = signal(false); readonly mensajes = signal<{ id: number; txt: string }[]>([]);
  private antes: Pagina = 'inicio'; private seq = 0;
  va(p: Pagina): void { if (p === 'ajustes' || p === 'cuenta') { if (this.pagina() !== 'ajustes' && this.pagina() !== 'cuenta') this.antes = this.pagina(); } this.pagina.set(p); this.juego.sonido.suena('toque'); }
  vuelve(): void { this.pagina.set(this.antes); }
  ve(v: Vista): void { this.cierra(); this.tarjeta.set(false); this.vista.set(v); const e = this.escena(); if (e) { e.vista.sigue = null; if (v === 'planeta' || v === 'galaxia') e.vista.m = v; } this.juego.sonido.suena('toque'); }
  cierra(): void { this.sitio.set(null); this.planeta.set(null); const e = this.escena(); e?.elige(null); e?.alcance(0); }
  abreSitio(i: number): void { this.planeta.set(null); this.sitio.set(i); this.juego.sonido.suena('toque'); }
  abrePlaneta(p: Planeta | null): void { if (!p) return this.cierra(); this.sitio.set(null); this.planeta.set(p); this.escena()?.elige(p); this.escena()?.ve(p); this.juego.sonido.suena('toque'); }
  mapa(p: Planeta): void { this.ve('galaxia'); const e = this.escena(); if (e) e.vista.D = Math.min(e.vista.D, 11); this.abrePlaneta(p); }
  avisa(txt: string): void { const id = this.seq++; this.mensajes.update((l) => [...l.slice(-1), { id, txt }]); setTimeout(() => this.mensajes.update((l) => l.filter((m) => m.id !== id)), 4500); }
  /** Planeta libre más cercano que se pueda colonizar con lo que hay en el hangar. */
  libreCercano(): Planeta | undefined { const p = this.juego.p(), n = [...NAVES].reverse().find((x) => p.naves[x.id])?.alcance ?? 3; return p.planetas.filter((x) => x.de < 0 && !x.va && !x.reservado && p.lejos(x) <= n).sort((a, b) => p.lejos(a) - p.lejos(b))[0]; }
}
