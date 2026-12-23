import { Component, computed, inject } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Deslizador } from '../moleculas/deslizador';
import { Selector } from '../moleculas/selector';
import { Navegacion } from '../navegacion';
import { Hoja } from '../plantillas/hoja';
import { Idioma, TPipe } from '../idiomas/idioma';

@Component({ selector: 'gc-ajustes', imports: [Deslizador, Hoja, Selector, TPipe], template: `<gc-hoja [titulo]="'aj.t' | t" (atras)="nav.vuelve()">
  <gc-deslizador id="mus" [n]="'aj.musica' | t" [v]="g.perfil().musica" (vChange)="g.ajusta({ musica: $event })" /><gc-deslizador id="efe" [n]="'aj.efectos' | t" [v]="g.perfil().efectos" (vChange)="g.ajusta({ efectos: $event })" (change)="g.sonido.suena('aviso')" />
  <div class="pila s"><h3>{{ 'aj.idioma' | t }}</h3><gc-selector [ops]="[{ v: 'es', n: 'Español' }, { v: 'en', n: 'English' }]" [v]="g.perfil().idioma" (vChange)="g.ajusta({ idioma: $any($event) })" /></div>
  <div class="pila s"><h3>{{ 'aj.graficos' | t }}</h3><gc-selector [ops]="graficos()" [v]="g.perfil().graficos" (vChange)="g.ajusta({ graficos: $any($event) })" /><small>{{ 'aj.graficos.d' | t }}</small></div>
  <div class="dato pila s"><div><b>{{ (g.cuenta() ? 'aj.conectado' : 'aj.invitado') | t }}</b><small>{{ g.cuenta() ?? ('aj.invitado.d' | t) }}</small></div><button type="button" class="sec" (click)="nav.va('cuenta')">{{ 'ini.cuenta' | t }}</button></div>
  @if (g.partida()) { <button type="button" class="sec" (click)="g.sale(); nav.va('inicio')">{{ 'aj.salir' | t }}</button> }</gc-hoja>` })
export class Ajustes { protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); private readonly i = inject(Idioma); protected readonly graficos = computed(() => ['ligeros', 'normales', 'altos'].map((v) => ({ v, n: this.i.t('gr.' + v) }))); }
