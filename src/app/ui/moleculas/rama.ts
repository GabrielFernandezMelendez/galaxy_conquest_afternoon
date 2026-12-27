import { Component, computed, inject, input } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { saber } from '../../dominio/catalogo';
import { DOCTRINAS, Era, IdDoctrina } from '../../dominio/doctrinas';
import { TPipe } from '../idiomas/idioma';
import { ASPECTO } from '../saberes';
import { NodoSaber } from './nodo-saber';

/** Lo que tiene una doctrina en cada era: una pareja en la II, otra en la III y el remate en la IV. De cada pareja solo cabe una. */
@Component({ selector: 'gc-rama', imports: [NodoSaber, TPipe], template: `@for (f of filas(); track f.e) { <section [style.--c]="c()"><h4><img [src]="'doctrinas/' + d() + '.jpg'" alt="" />{{ (f.l.length > 1 ? 'sa.par' : 'sa.remate') | t: { n: 'do.' + d() | t } }}@if (muestra()) { <small>{{ 'era.' + f.e | t }}</small> }</h4><div class="par" [class.uno]="f.l.length === 1">@for (x of f.l; track x.id; let ultimo = $last) { <gc-nodo-saber [x]="x" [muestra]="muestra()" />@if (!ultimo) { <em>{{ 'sa.obien' | t }}</em> } }</div></section> }`,
  styles: `:host { display: grid; gap: 14px; } section { position: relative; display: grid; gap: 9px; padding: 11px; border-radius: 26px; background: color-mix(in srgb, var(--c) 13%, #0a1a3c); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--c) 42%, transparent); } h4 { margin: 0; display: flex; align-items: center; gap: 9px; font: 600 16px/1.2 var(--marca); color: var(--c); } h4 img { width: 34px; height: 34px; border-radius: 11px; object-fit: cover; flex: none; } h4 small { margin-left: auto; font: 800 14px/1.2 'Nunito Variable', sans-serif; color: var(--tinta); white-space: nowrap; } .par { display: grid; } em { justify-self: center; z-index: 1; margin: -8px 0; padding: 3px 13px; border-radius: 13px; background: var(--c); color: #0b1d40; font: 600 14px/1.35 var(--marca); }
  @media (min-width: 1000px) { .par { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: stretch; } .uno { grid-template-columns: minmax(0, 1fr); } em { align-self: center; margin: 0 -12px; } }` })
export class Rama {
  private readonly g = inject(Juego); readonly d = input.required<IdDoctrina>(); readonly eras = input<readonly Era[]>([2, 3, 4]); /** Se está mirando qué da, no jugando con ella. */ readonly muestra = input(false);
  protected readonly c = computed(() => ASPECTO[this.d()].color);
  protected readonly filas = computed(() => { this.g.p(); const l = DOCTRINAS[this.d()].saberes.map(saber); return this.eras().map((e) => ({ e, l: l.filter((x) => x.era === e) })).filter((f) => f.l.length); });
}
