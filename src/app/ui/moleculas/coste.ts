import { Component, computed, inject, input } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { Coste } from '../../dominio/catalogo';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Icono } from '../atomos/icono';
import { Idioma } from '../idiomas/idioma';
/** Precio en cosecha y cristal. Lo que falta sale en rojo, con el tiempo que tardará en juntarse. */
@Component({ selector: 'gc-coste', imports: [FichaRecurso, Icono], template: `<span [class.f]="g.p().res.cosecha < c()[0]"><gc-recurso r="cosecha" [t]="22" />{{ i.num(c()[0]) }}</span><span [class.f]="g.p().res.cristal < c()[1]"><gc-recurso r="cristal" [t]="22" />{{ i.num(c()[1]) }}</span>@if (espera(); as m) { <span class="t"><gc-icono n="reloj" [t]="17" />{{ i.dura(m) }}</span> }`, styles: `:host { display: flex; flex-wrap: wrap; gap: 4px 12px; font-weight: 800; } span { display: flex; align-items: center; gap: 5px; } .f { color: #ffb3a0; } .t { color: var(--manteca); }` })
export class CosteVista { readonly c = input.required<Coste>(); protected readonly g = inject(Juego); protected readonly i = inject(Idioma); protected readonly espera = computed(() => { const m = this.g.p().falta(this.c()).min; return m > 0 && m < Infinity ? m : 0; }); }
