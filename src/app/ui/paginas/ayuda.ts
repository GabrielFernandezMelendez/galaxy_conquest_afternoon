import { Component, inject } from '@angular/core';
import { Icono } from '../atomos/icono';
import { Juego } from '../../aplicacion/juego';
import { Navegacion } from '../navegacion';
import { Hoja } from '../plantillas/hoja';
import { TPipe } from '../idiomas/idioma';
const TEMAS: [id: string, icono: string, puntos: number][] = [['meta', 'liga', 3], ['recursos', 'cosecha', 4], ['obras', 'hogar', 3], ['doctrinas', 'constelacion', 5], ['encargos', 'regalo', 4], ['viajes', 'flota', 3], ['colonias', 'planeta', 3], ['vecinos', 'vecinos', 3], ['pactos', 'pacto', 4], ['combate', 'laser', 8], ['descanso', 'luna', 3]];
/** Guía del juego: se puede abrir en cualquier momento. */
@Component({ selector: 'gc-ayuda', imports: [Hoja, Icono, TPipe], template: `<gc-hoja [titulo]="'ay.t' | t" (atras)="nav.vuelve()"><div class="pila s">@for (x of temas; track x[0]) { <details class="dato" name="guia" [open]="$first"><summary><gc-icono [n]="x[1]" [t]="22" />{{ 'ay.' + x[0] | t }}</summary><ul>@for (k of puntos(x[2]); track k) { <li>{{ 'ay.' + x[0] + '.' + k | t }}</li> }</ul></details> }</div>@if (g.partida()) { <button type="button" class="sec" (click)="repite()">{{ 'ay.repite' | t }}</button> }</gc-hoja>`,
  styles: `summary { display: flex; align-items: center; gap: 11px; min-height: 40px; cursor: pointer; font: 600 17px/1.2 var(--marca); list-style: none; } summary::-webkit-details-marker { display: none; } summary gc-icono { color: var(--cian); } details[open] summary { color: var(--manteca); } ul { display: grid; gap: 8px; padding: 4px 4px 10px 33px; } li { line-height: 1.45; }` })
export class Ayuda {
  protected readonly nav = inject(Navegacion); protected readonly g = inject(Juego); protected readonly temas = TEMAS; protected puntos(n: number): number[] { return Array.from({ length: n }, (_, i) => i); }
  protected repite(): void { this.g.ajusta({ bienvenida: false }); this.nav.vuelve(); this.nav.pagina.set('juego'); this.nav.ve('planeta'); this.g.refresca(); }
}
