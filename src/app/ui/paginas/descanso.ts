import { Component, computed, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { HORAS_DESCANSO } from '../../dominio/descanso';
import { PODER } from '../../dominio/reliquias';
import { Icono } from '../atomos/icono';
import { Idioma, TPipe } from '../idiomas/idioma';
import { Esfera, hhmm } from '../moleculas/esfera';
import { Navegacion } from '../navegacion';
import { Hoja } from '../plantillas/hoja';

/** Horas de descanso: ocho al día en las que nadie puede pelear contigo. */
@Component({ selector: 'gc-descanso', imports: [Esfera, Hoja, Icono, TPipe], template: `<gc-hoja [titulo]="'de.t' | t" (atras)="nav.vuelve()"><p>{{ (horas() > 8 ? 'de.campana' : 'de.d') | t }}</p>
  @if (ahora(); as f) { <div class="dato pila s"><div><b>{{ 'de.ahora' | t: { h: i.horaDe(f) } }}</b><small>{{ 'de.ahora.d' | t }}</small></div><button type="button" class="sec" (click)="g.despierta()">{{ 'de.acaba' | t }}</button></div> }
  <gc-esfera [v]="v()" [horasDe]="horas()" (vChange)="v.set($event)" [attr.aria-label]="'de.esfera' | t" />
  <div class="rejilla2"><button type="button" class="sec" (click)="mueve(-30)" [attr.aria-label]="'de.antes' | t"><gc-icono n="menos" />{{ 'de.media' | t }}</button><button type="button" class="sec" (click)="mueve(30)" [attr.aria-label]="'de.despues' | t"><gc-icono n="mas" />{{ 'de.media' | t }}</button></div>
  <ul><li><gc-icono n="escudo" />{{ 'de.1' | t: { h: fin() } }}</li><li><gc-icono n="flota" />{{ 'de.2' | t }}</li><li><gc-icono n="casco" />{{ 'de.3' | t }}</li></ul>
  <div class="pila s fin"><button type="button" class="go" [disabled]="v() === guardado()" (click)="guarda()">{{ 'de.guarda' | t }}</button><small>{{ 'de.manana' | t }}</small></div></gc-hoja>`,
  styles: `ul { display: grid; gap: 12px; } li { display: grid; grid-template-columns: 38px 1fr; gap: 12px; align-items: center; line-height: 1.4; } li gc-icono { width: 38px; height: 38px; place-items: center; border-radius: 50%; background: var(--cristal-3); color: var(--cian); } li:nth-child(2) gc-icono { color: #ff9f86; } li:nth-child(3) gc-icono { color: var(--manteca); } .fin { position: sticky; bottom: -20px; margin: 0 -20px -20px; padding: 14px 20px 16px; background: linear-gradient(transparent, var(--macizo) 14px); } .fin small { text-align: center; }` })
export class DescansoPagina {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly guardado = computed(() => this.g.descanso()); protected readonly v = signal(this.g.descanso());
  /** Con la Campana de la Calma son doce. */ protected readonly horas = computed(() => HORAS_DESCANSO + (this.g.partida() && this.g.p().tiene('campana') ? PODER.descanso : 0));
  protected readonly fin = computed(() => hhmm(this.v() + this.horas() * 60)); protected readonly ahora = computed(() => (this.g.partida() ? this.g.p().descansa() : 0));
  protected mueve(d: number): void { this.v.update((m) => (m + d + 1440) % 1440); }
  protected guarda(): void { this.g.ponDescanso(this.v()); this.g.sonido.suena('logro'); this.nav.avisa(this.i.t('de.guardado')); this.nav.vuelve(); }
}
