import { Component, computed, inject, signal } from '@angular/core';
import { version } from '../../../../package.json';
import { Juego } from '../../aplicacion/juego';
import { Deslizador } from '../moleculas/deslizador';
import { Selector } from '../moleculas/selector';
import { Navegacion } from '../navegacion';
import { Noticias } from '../novedades/noticias';
import { MINUTOS_TUTORIAL } from '../guia/capitulos';
import { hhmm } from '../moleculas/esfera';
import { Hoja } from '../plantillas/hoja';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Modelos con licencia CC BY 3.0: hay que nombrar a su autor. El resto son CC0. */
const CREDITOS: [autor: string, id: string, uso: string][] = [['mastjie', '8G2xUSbSQT', 'ca.centella'], ['Aaron Clifford', '9teac58P9uv', 'ca.guardian'], ['akushal_hin', 'ud8Y8uanwm', 'ca.martillo'], ['Danni Bittman', 'diV_lzJhYgF', 'ca.aurora'], ['Jacques Fourie', 'd0P6-jqeIzK', 'aj.capitana'], ['Zsky', 'RqnAj5N9fL', 'ed.misiles'], ['Zsky', 'UzYErR2YTd', 'ed.escudo'], ['Poly by Google', 'dLHpzNdygsg', 'aj.astronauta']];
@Component({ selector: 'gc-ajustes', imports: [Deslizador, Hoja, Selector, TPipe], template: `<gc-hoja [titulo]="'aj.t' | t" (atras)="nav.vuelve()">
  <div class="dato pila s"><div><b>{{ 'gu.t' | t }}</b><small>{{ 'aj.tutorial.d' | t: { m: minutos } }}</small></div><button type="button" class="sec" data-g="tutorial" (click)="nav.va('tutorial')">{{ 'aj.tutorial.go' | t }}</button></div>
  <div class="dato pila s"><div><b>{{ 'nv.t' | t }}@if (noticias.hay()) { <i class="nov"></i> }</b><small>{{ 'nv.aj' | t }}</small></div><button type="button" class="sec" data-g="novedades" (click)="nav.va('novedades')">{{ 'nv.abre' | t }}</button></div>
  <gc-deslizador id="mus" [n]="'aj.musica' | t" [v]="g.perfil().musica" (vChange)="g.ajusta({ musica: $event })" /><gc-deslizador id="efe" [n]="'aj.efectos' | t" [v]="g.perfil().efectos" (vChange)="g.ajusta({ efectos: $event })" (change)="g.sonido.suena('aviso')" />
  <div class="pila s"><h3>{{ 'aj.idioma' | t }}</h3><gc-selector [ops]="[{ v: 'es', n: 'Español' }, { v: 'en', n: 'English' }]" [v]="g.perfil().idioma" (vChange)="g.ajusta({ idioma: $any($event) })" /></div>
  <div class="pila s"><h3>{{ 'aj.graficos' | t }}</h3><gc-selector [ops]="graficos()" [v]="g.perfil().graficos" (vChange)="g.ajusta({ graficos: $any($event) })" /><small>{{ 'aj.graficos.d' | t }}</small></div>
  <div class="dato pila s"><div><b>{{ (g.cuenta() ? 'aj.conectado' : 'aj.invitado') | t }}</b><small>{{ g.cuenta() ?? ('aj.invitado.d' | t) }}</small></div><button type="button" class="sec" (click)="nav.va('cuenta')">{{ 'ini.cuenta' | t }}</button></div>
  <div class="dato pila s"><div><b>{{ 'de.t' | t }}</b><small>{{ 'de.aj' | t: { a: hhmm(g.descanso()), b: hhmm(g.descanso() + 480) } }}</small></div><button type="button" class="sec" (click)="nav.va('descanso')">{{ 'de.cambia' | t }}</button></div>
  <button type="button" class="sec" (click)="nav.va('ayuda')">{{ 'ay.abre' | t }}</button>
  <div class="dato pila s"><div><b>{{ 'aj.cero' | t }}</b><small>{{ (seguro() ? 'aj.cero.seguro' : 'aj.cero.d') | t }}</small></div>@if (seguro()) { <div class="dosb"><button type="button" class="sec" (click)="seguro.set(false)">{{ 'aj.cero.no' | t }}</button><button type="button" class="go s" data-g="cero" (click)="cero()">{{ 'aj.cero.si' | t }}</button></div> } @else { <button type="button" class="sec" (click)="seguro.set(true)">{{ 'aj.cero' | t }}</button> }</div>
  <details class="dato"><summary>{{ 'aj.creditos' | t }}</summary><p>{{ 'aj.creditos.d' | t }}</p><ul>@for (c of creditos; track c[1]) { <li>{{ c[0] }}: <a [href]="'https://poly.pizza/m/' + c[1]" target="_blank" rel="noopener">{{ c[2] | t }}</a></li> }</ul></details>
  @if (g.partida()) { <button type="button" class="sec" (click)="g.sale(); nav.va('inicio')">{{ 'aj.salir' | t }}</button> }
  <p class="version">{{ 'aj.version' | t: { v: version } }}</p></gc-hoja>`, styles: `.version { text-align: center; font-size: 14px; color: var(--tinta-2); font-variant-numeric: tabular-nums; } .dosb { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .dosb .go { min-height: 48px; } summary { cursor: pointer; font: 600 17px/1.2 var(--marca); min-height: 28px; } details p { margin: 6px 0; font-size: 14px; } li { font-size: 14px; padding: 3px 0; } a { color: var(--cian); }` })
export class Ajustes { protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly noticias = inject(Noticias); private readonly i = inject(Idioma); protected readonly creditos = CREDITOS; /** Sale de package.json. Sube en cada PR: así se sabe de un vistazo qué hay publicado. */ protected readonly version = version; protected readonly hhmm = hhmm; protected readonly minutos = MINUTOS_TUTORIAL; protected readonly graficos = computed(() => ['ligeros', 'normales', 'altos'].map((v) => ({ v, n: this.i.t('gr.' + v) })));
  /** Primer toque: pregunta. Segundo: borra. */ protected readonly seguro = signal(false);
  protected cero(): void { this.g.deCero(); this.nav.reinicia(); }
}
