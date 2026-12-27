import { Component, computed, inject } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Icono } from '../atomos/icono';
import { HechoVista } from '../moleculas/hecho';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Las últimas líneas del registro, sobre el mapa de la galaxia. Al tocarlas se abre entero. */
@Component({ selector: 'gc-bitacora', imports: [HechoVista, Icono, TPipe], template: `@if (ultimas().length) { <button type="button" class="vidrio" data-g="registro" (click)="abre()" [attr.aria-label]="'rg.abre' | t"><span class="l">@for (h of ultimas(); track h.t + '.' + h.k + '.' + h.de + '.' + h.p) { <span class="f" [class.vivo]="h.k === 'pelea'"><time>{{ i.horaDe(h.t) }}</time><gc-hecho [h]="h" /></span> }</span><gc-icono n="sigue" [t]="18" /></button> }`,
  styles: `:host { position: fixed; left: 12px; bottom: calc(98px + var(--abajo)); width: 372px; z-index: 2; } :host(.sobre) { bottom: calc(182px + var(--abajo)); } button { width: 100%; display: grid; grid-template-columns: 1fr 18px; align-items: center; gap: 8px; padding: 9px 10px 9px 14px; border-radius: 22px; text-align: left; } .l { display: grid; gap: 4px; min-width: 0; } .f { display: grid; grid-template-columns: 42px 1fr; font-size: 14px; line-height: 1.3; } .f gc-hecho { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } time { font: 500 14px/1.3 var(--marca); color: var(--tinta-2); font-variant-numeric: tabular-nums; } .vivo time { color: #ffa08a; } gc-icono { color: var(--tinta-2); }
  @media (max-width: 760px) { :host { left: 8px; right: 62px; width: auto; bottom: calc(86px + var(--abajo)); } :host(.sobre) { bottom: calc(164px + var(--abajo)); } }`, host: { '[class.sobre]': 'g.p().guia' } })
export class Bitacora {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly ultimas = computed(() => this.g.p().registro().slice(0, 3));
  protected abre(): void { this.nav.registro.set(true); this.g.sonido.suena('toque'); }
}
