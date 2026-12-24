import { Component, input, model } from '@angular/core';
export interface Opcion { v: string; n: string; g?: string }
@Component({ selector: 'gc-selector', template: `@for (o of ops(); track o.v) { <button type="button" [attr.data-g]="o.g" [attr.aria-pressed]="v() === o.v" (click)="v.set(o.v)">{{ o.n }}</button> }`, host: { role: 'group', '[style.--n]': 'cols() || ops().length' },
  styles: `:host { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 7px; } button { min-height: 46px; border-radius: 15px; padding: 6px 8px; background: var(--cristal-2); box-shadow: inset 0 0 0 1px var(--filo); font: 500 16px/1.15 var(--marca); } button[aria-pressed='true'] { background: rgb(116 228 245 / 0.2); box-shadow: inset 0 0 0 2px var(--cian); }` })
export class Selector { readonly ops = input.required<Opcion[]>(); readonly cols = input(0); readonly v = model.required<string>(); }
