import { Component, input } from '@angular/core';
/** Retrato de un habitante de tu planeta. El color del aro dice si pide algo o si ya lo tiene. */
@Component({ selector: 'gc-habitante', template: `<img [src]="'habitantes/' + id() + '.webp'" alt="" />`, host: { '[style.--t.px]': 't()', '[class.ok]': 'ok()' }, styles: `:host { display: inline-block; width: var(--t); height: var(--t); border-radius: 50%; overflow: hidden; flex: none; background: radial-gradient(circle at 50% 35%, #3f73b4, #23487f); box-shadow: 0 0 0 2.5px var(--manteca); } :host(.ok) { box-shadow: 0 0 0 2.5px var(--menta); } img { width: 100%; height: 100%; display: block; object-fit: cover; }` })
export class Habitante { readonly id = input.required<string>(); readonly t = input(48); readonly ok = input(false); }
