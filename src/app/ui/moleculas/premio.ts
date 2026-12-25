import { Component, computed, inject, input } from '@angular/core';
import { Recurso, RECURSOS } from '../../dominio/catalogo';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Idioma } from '../idiomas/idioma';
/** Lo que se gana, recurso a recurso. */
@Component({ selector: 'gc-premio', imports: [FichaRecurso], template: `@for (x of l(); track x.r) { <span><gc-recurso [r]="x.r" [t]="26" />+{{ i.num(x.v) }}</span> }@if (luceros()) { <span><gc-recurso r="lucero" [t]="26" />+{{ luceros() }}</span> }`, styles: `:host { display: flex; flex-wrap: wrap; gap: 5px 14px; font: 600 16px var(--marca); } span { display: inline-flex; align-items: center; gap: 6px; }` })
export class Premio { protected readonly i = inject(Idioma); readonly v = input.required<Partial<Record<Recurso, number>>>(); readonly luceros = input(0); protected readonly l = computed(() => RECURSOS.filter((r) => this.v()[r]).map((r) => ({ r, v: this.v()[r] ?? 0 }))); }
