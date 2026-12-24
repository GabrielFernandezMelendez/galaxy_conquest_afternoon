import { Component, computed, effect, inject, OnDestroy, signal, untracked } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Batalla, cuantas, Escuadra, semilla } from '../../dominio/combate';
import type { Cerco } from '../../infraestructura/render/escena.js';
import { Icono } from '../atomos/icono';
import { Bandos } from '../moleculas/bandos';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';
import { DesenlaceVista, relata } from './desenlace';

/** Combate en vivo en el planeta que se está mirando. Se puede dar vueltas alrededor o dejarlo en manos de la cámara de cine hasta que acabe. */
@Component({ selector: 'gc-asedio', imports: [Bandos, DesenlaceVista, Icono, TPipe], template: `
  @if (nav.combate(); as b) { @if (d(); as x) { <gc-bandos [lados]="x.lados" [planeta]="x.pl.n" [torres]="x.torres" [aguante]="aguante()" [quedan]="quedan()" [class.solo]="nav.cine()" />
    <footer [class.solo]="nav.cine()"><p class="vidrio"><i></i>{{ 'as.vivo' | t }}<b>{{ i.reloj(quedaT()) }}</b></p><button type="button" class="vidrio sec" data-g="cine" (click)="cine(!nav.cine())"><gc-icono [n]="nav.cine() ? 'pasos' : 'cine'" />{{ (nav.cine() ? 'as.libre' : 'as.cine') | t }}</button></footer> } }
  @if (visto(); as b) { <gc-desenlace [b]="b" (cierra)="visto.set(null)" (repite)="repite(b)" /> }`,
  styles: `:host { position: fixed; inset: 0; z-index: 4; pointer-events: none; } :host:has(.solo), :host:has(gc-desenlace) { z-index: 7; } gc-bandos { position: absolute; left: 12px; right: 12px; top: calc(82px + var(--arriba)); } gc-bandos.solo { top: calc(12px + var(--arriba)); } footer { position: absolute; left: 0; right: 0; bottom: calc(100px + var(--abajo)); display: flex; justify-content: center; align-items: center; gap: 9px; } footer.solo { bottom: calc(18px + var(--abajo)); } footer .sec { pointer-events: auto; border-radius: 22px; } footer p { display: flex; align-items: center; gap: 9px; min-height: 48px; padding: 0 17px; border-radius: 22px; font: 600 16px var(--marca); font-variant-numeric: tabular-nums; } footer i { width: 10px; height: 10px; border-radius: 50%; background: var(--coral); animation: late 1.2s ease-in-out infinite; } @keyframes late { 50% { opacity: 0.25; } }
  @media (max-width: 760px) { gc-bandos { left: 8px; right: 8px; top: calc(62px + var(--arriba)); } gc-bandos.solo { top: calc(8px + var(--arriba)); } footer { bottom: calc(88px + var(--abajo)); gap: 6px; } footer .sec, footer p { font-size: 15px; padding: 6px 14px; white-space: nowrap; } }` })
export class AsedioVista implements OnDestroy {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma);
  protected readonly aguante = signal<[number, number]>([1, 1]); protected readonly quedan = signal<[Escuadra, Escuadra]>([{}, {}]); protected readonly quedaT = signal(0); /** Batalla que se ha visto acabar. */ protected readonly visto = signal<Batalla | null>(null);
  private f: Cerco | null = null; private reloj = 0; private de = ''; private ultima: Batalla | null = null; private vivo = true;
  protected readonly d = computed(() => { const b = this.nav.combate(), p = this.g.partida(); return b && p ? relata(b, p) : null; });
  constructor() { effect(() => { const b = this.nav.combate(), e = this.nav.escena(); untracked(() => { const k = b && e ? b.id + JSON.stringify([b.atq, b.def, b.torres]) : ''; if (k === this.de) return; const antes = this.ultima; this.de = k; this.ultima = b; this.suelta(); if (b && e) void this.monta(); else if (antes) this.acaba(antes); }); }); }
  ngOnDestroy(): void { this.vivo = false; this.suelta(); this.nav.cine.set(false); }
  private segundo(b: Batalla): number { const p = this.g.p(); return ((p.t - b.t) * 60) / p.universo.ritmo; }
  private async monta(): Promise<void> {
    const x = this.d(), e = this.nav.escena(), k = this.de; if (!x || !e) return; const p = this.g.p(), dura = (p.acta(x.b).dura * 60) / p.universo.ritmo; this.visto.set(null); this.aguante.set([1, 1]); this.quedan.set([x.b.atq, x.b.def]); this.nav.cierra();
    const f = await e.asedia({ guion: { atq: x.b.atq, def: x.b.def, torres: x.b.torres, fin: x.r }, mio: x.mio, colores: x.colores, semilla: semilla(x.b.id), segundos: dura, t: this.segundo(x.b), parcelas: p.sitiosDe(x.pl) }); if (!f) return; if (!this.vivo || this.de !== k) { f.acaba(); return; }
    this.f = f; f.alSoltar(() => this.cine(false)); if (this.nav.cine()) f.cine(true); let antes = -1; if (f.t < 8) this.g.sonido.suena('alarma');
    this.reloj = window.setInterval(() => { f.pon(this.segundo(x.b)); this.aguante.set(f.aguante()); const q = f.quedan(), n = cuantas(q[0]) + cuantas(q[1]); this.quedan.set(q); if (antes >= 0 && n < antes) this.g.sonido.suena('boom'); antes = n; this.quedaT.set(Math.max(0, dura - f.t)); }, 200);
  }
  private suelta(): void { clearInterval(this.reloj); this.f?.acaba(); this.f = null; }
  /** Solo se enseña el resultado si se estaba mirando ese planeta cuando terminó. */
  private acaba(b: Batalla): void { this.nav.cine.set(false); const p = this.g.partida(); if (!p || p.mundo.id !== b.planeta || this.nav.vista() !== 'planeta' || p.t < p.finDe(b)) return; this.visto.set(b); p.porVer = p.porVer.filter((x) => x.id !== b.id); const x = relata(b, p); this.g.sonido.suena(x.r.gana === x.mio ? 'logro' : 'no'); }
  protected cine(v: boolean): void { this.nav.cine.set(v); this.f?.cine(v); this.g.sonido.suena('toque'); }
  protected repite(b: Batalla): void { this.visto.set(null); this.nav.batalla.set(b); }
}
