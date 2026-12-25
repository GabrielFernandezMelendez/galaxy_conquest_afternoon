import { Component, inject } from '@angular/core';
import { Icono } from '../atomos/icono';
import { CAPITULOS, MINUTOS_TUTORIAL } from '../guia/capitulos';
import { Guia } from '../guia/guia';
import { TPipe } from '../idiomas/idioma';
import { Navegacion } from '../navegacion';
import { Hoja } from '../plantillas/hoja';

/** Índice del tutorial: se puede hacer entero o repetir solo un capítulo. */
@Component({ selector: 'gc-tutorial', imports: [Hoja, Icono, TPipe], template: `<gc-hoja [titulo]="'gu.t' | t" (atras)="nav.vuelve()"><p>{{ 'gu.d' | t: { n: capitulos.length, m: minutos } }}</p>
  <button type="button" class="go" (click)="guia.empieza()">{{ (guia.faltan() === capitulos.length ? 'gu.empieza' : guia.faltan() ? 'gu.continua' : 'gu.repite') | t: { n: guia.siguiente() + 1 } }}</button>
  <ol class="pila s">@for (c of capitulos; track c.id) { <li><button type="button" class="opcion" (click)="guia.empieza($index)"><span class="ic" [class.ok]="guia.visto(c.id)"><gc-icono [n]="guia.visto(c.id) ? 'ok' : c.icono" [t]="22" /></span><span><b>{{ $index + 1 }}. {{ 'cap.' + c.id | t }}</b><small>{{ 'cap.' + c.id + '.d' | t }}</small></span><gc-icono n="sigue" /></button></li> }</ol></gc-hoja>`,
  styles: `ol { margin: 0; padding: 0; list-style: none; } .opcion { grid-template-columns: 44px 1fr 20px; } .opcion small { display: block; } .ic { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; background: rgb(116 228 245 / 0.16); color: var(--cian); } .ic.ok { background: rgb(120 240 160 / 0.2); color: var(--menta); }` })
export class TutorialPagina {
  protected readonly nav = inject(Navegacion); protected readonly guia = inject(Guia); protected readonly capitulos = CAPITULOS; protected readonly minutos = MINUTOS_TUTORIAL;
}
