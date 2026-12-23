import { Component, input } from '@angular/core';
import { Icono } from './icono';
@Component({ selector: 'gc-recurso', imports: [Icono], template: `<gc-icono [n]="r()" [t]="t() * 0.62" />`, host: { '[class]': 'r()', '[style.--t.px]': 't()' }, styles: `:host { display: inline-grid; place-items: center; width: var(--t); height: var(--t); border-radius: 50%; flex: none; } :host(.cosecha) { background: rgb(143 224 150 / 0.2); color: #a5efab; } :host(.cristal) { background: rgb(116 228 245 / 0.2); color: #8debf8; } :host(.saber) { background: rgb(255 215 122 / 0.2); color: #ffdc8f; } :host(.influencia) { background: rgb(255 150 195 / 0.2); color: #ffb0d2; }` })
export class FichaRecurso { readonly r = input.required<string>(); readonly t = input(30); }
