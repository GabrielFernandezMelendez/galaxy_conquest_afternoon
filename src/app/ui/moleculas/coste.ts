import { Component, inject, input } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { Coste } from '../../dominio/catalogo';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Idioma } from '../idiomas/idioma';
@Component({ selector: 'gc-coste', imports: [FichaRecurso], template: `<span [class.f]="g.p().res.cosecha < c()[0]"><gc-recurso r="cosecha" [t]="22" />{{ i.num(c()[0]) }}</span><span [class.f]="g.p().res.cristal < c()[1]"><gc-recurso r="cristal" [t]="22" />{{ i.num(c()[1]) }}</span>`, styles: `:host { display: flex; flex-wrap: wrap; gap: 4px 12px; font-weight: 800; } span { display: flex; align-items: center; gap: 5px; } .f { color: #ffb3a0; }` })
export class CosteVista { readonly c = input.required<Coste>(); protected readonly g = inject(Juego); protected readonly i = inject(Idioma); }
