import { Component, computed, inject, output } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { Era } from '../../dominio/doctrinas';
import { Icono } from '../atomos/icono';
import { TPipe } from '../idiomas/idioma';
import { ROMANO } from '../saberes';
import { Exigencias } from './exigencias';

/** En qué era estás, qué falta para la siguiente y cómo conseguirlo. */
@Component({ selector: 'gc-meta-era', imports: [Exigencias, Icono, TPipe], template: `<ol [attr.aria-label]="'era.' + g.p().era | t">@for (e of eras; track e) { <li [class.ya]="e < g.p().era" [class.aqui]="e === g.p().era" [class.va]="e === sig()"><i>@if (e < g.p().era) { <gc-icono n="ok" [t]="17" /> } @else { {{ rom[e] }} }</i></li> }</ol>
  @if (sig(); as e) { <h3>{{ 'sa.para' | t: { n: rom[e] } }}</h3>@if (g.p().exige(e)) { <gc-exigencias [era]="e" /><div class="pie"><p class="d">@if (baja()) { {{ 'sa.baja' | t }} }</p><button type="button" class="sec" (click)="como.emit()">{{ 'sa.como' | t }}</button></div> } @else { <p>{{ 'sa.sindoc' | t }}</p><button type="button" class="go s" data-g="doctrinas" (click)="doctrinas.emit()">{{ 'do.principal' | t }}</button> } } @else { <h3>{{ 'sa.ultima' | t }}</h3><p>{{ 'sa.ultima.d' | t }}</p> }`,
  styles: `:host { display: grid; gap: 10px; padding: 13px 14px; border-radius: 26px; background: linear-gradient(160deg, #1d3f80, #132a58 60%); box-shadow: inset 0 0 0 1.5px rgb(140 190 255 / 0.35); } ol { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; margin: 0 var(--hueco-x, 0) 0 0; padding: 0; list-style: none; position: relative; } ol::before { content: ''; position: absolute; left: 18px; right: 18px; top: 50%; height: 4px; margin-top: -2px; border-radius: 4px; background: #345c9c; } li { position: relative; } li i { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: #0d1f45; box-shadow: inset 0 0 0 2px #345c9c; color: #a9c1ea; font: 600 15px var(--marca); } .ya i { background: #8df5ab; color: #0b3a22; box-shadow: none; } .aqui i { background: var(--manteca); color: #3a2a05; box-shadow: 0 0 0 5px rgb(255 215 122 / 0.25); } .va i { box-shadow: inset 0 0 0 2.5px var(--manteca); color: #ffe7b0; }
  h3 { font-size: 20px; } .pie { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 12px; } .d { font-size: 14px; line-height: 1.3; color: #c4d6f2; } .sec { min-height: 44px; } .go { width: 100%; }` })
export class MetaEra {
  protected readonly g = inject(Juego); protected readonly eras = [1, 2, 3, 4] as const; protected readonly rom = ROMANO; /** Pide abrir «Cómo llegar». */ readonly como = output<void>(); /** Pide elegir doctrina. */ readonly doctrinas = output<void>();
  protected readonly sig = computed(() => (this.g.p().era < 4 ? ((this.g.p().era + 1) as Era) : null));
  /** ¿Mañana pedirá menos que hoy? */ protected readonly baja = computed(() => { const p = this.g.p(), e = this.sig(); if (!e) return false; const hoy = p.exige(e), luego = p.exige(e, p.dia + 1); return !!hoy?.some((x, i) => x.tiene < x.pide && (luego?.[i].pide ?? x.pide) < x.pide); });
}
