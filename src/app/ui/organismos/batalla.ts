import { Component, computed, effect, inject, OnDestroy, signal, untracked } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Batalla, cuantas, Escuadra, semilla } from '../../dominio/combate';
import type { Sitio } from '../../dominio/partida';
import type { Funcion, Teatro } from '../../infraestructura/render/escena.js';
import { Icono } from '../atomos/icono';
import { Bandos } from '../moleculas/bandos';
import { Navegacion } from '../navegacion';
import { TPipe } from '../idiomas/idioma';
import { DesenlaceVista, relata } from './desenlace';

/** Resumen en película de una batalla que ya terminó: el resultado sale del dominio y aquí se ve cómo pasó. */
@Component({ selector: 'gc-batalla', imports: [Bandos, DesenlaceVista, Icono, TPipe], template: `
  @if (d(); as x) { @if (!fin()) { <gc-bandos [lados]="x.lados" [planeta]="x.pl.n" [torres]="x.torres" [aguante]="aguante()" [quedan]="quedan()" /><footer><button type="button" class="vidrio sec" (click)="salta()"><gc-icono n="salta" />{{ 'ba.salta' | t }}</button></footer> }
  @else { <gc-desenlace [b]="x.b" (cierra)="nav.batalla.set(null)" (repite)="repite()" /> } }`,
  styles: `:host { position: fixed; inset: 0; z-index: 7; pointer-events: none; } gc-bandos { position: absolute; left: 12px; right: 12px; top: calc(12px + var(--arriba)); } footer { position: absolute; left: 0; right: 0; bottom: calc(18px + var(--abajo)); display: grid; place-items: center; } footer .sec { pointer-events: auto; border-radius: 18px; } @media (max-width: 760px) { gc-bandos { left: 8px; right: 8px; top: calc(8px + var(--arriba)); } }` })
export class BatallaVista implements OnDestroy {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion);
  protected readonly fin = signal(false); protected readonly aguante = signal<[number, number]>([1, 1]); protected readonly quedan = signal<[Escuadra, Escuadra]>([{}, {}]); private f: Funcion | null = null; private reloj = 0; private de: Batalla | null = null; private viva = true;
  protected readonly d = computed(() => { const b = this.nav.batalla(), p = this.g.partida(); return b && p ? relata(b, p) : null; });
  constructor() { effect(() => { const b = this.nav.batalla(), e = this.nav.escena(); if (!e || !b) return; untracked(() => { if (this.de !== b) { this.de = b; void this.monta(); } }); }); }
  ngOnDestroy(): void { this.viva = false; clearInterval(this.reloj); this.f?.acaba(); }
  private async monta(): Promise<void> {
    const x = this.d(), e = this.nav.escena(); if (!x || !e) return; this.fin.set(false); this.aguante.set([1, 1]); this.quedan.set([x.b.atq, x.b.def]); const p = this.g.p(), s = (q: Sitio['e'], nv: number): Sitio => ({ e: nv ? q : null, nv }), t = x.b.torres;
    // En un planeta mío se ve lo que hay construido; en uno ajeno, sus torres entre un par de casas
    const teatro: Teatro = { tipo: x.pl.tipo, id: x.pl.natal ? 0 : x.pl.id, parcelas: x.pl.de === 0 && x.mio ? p.sitiosDe(x.pl) : [s('hogar', x.pl.natal ? 3 : 2), s('laser', Math.min(5, t.l)), s('misiles', Math.min(5, t.m)), s('escudo', Math.min(5, t.e)), s('huerto', 2), s('mina', 1)] };
    const f = await e.pelea({ guion: { atq: x.b.atq, def: x.b.def, torres: t, fin: x.r }, mio: x.mio, colores: x.colores, semilla: semilla(x.b.id), teatro }); if (!f) return; if (!this.viva) { f.acaba(); return; }
    this.f = f; this.g.sonido.suena('alarma'); let antes = x.r.caidas.length; clearInterval(this.reloj); this.reloj = window.setInterval(() => { this.aguante.set(f.aguante()); const q = f.quedan(); this.quedan.set(q); const n = cuantas(q[0]) + cuantas(q[1]); if (n < antes) this.g.sonido.suena('boom'); antes = n; if (f.t >= f.dura - 0.05) this.acaba(); }, 160);
  }
  private acaba(): void { clearInterval(this.reloj); this.fin.set(true); const x = this.d(); this.g.sonido.suena(x && x.r.gana === x.mio ? 'logro' : 'no'); }
  protected salta(): void { this.f?.pon(this.f.dura); this.f?.para(true); this.acaba(); }
  protected repite(): void { void this.monta(); }
}
