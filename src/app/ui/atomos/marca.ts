import { Component, input } from '@angular/core';
/** Logo elegido: la G es una órbita y el planeta coral va en la punta. */
@Component({ selector: 'gc-marca', template: `<svg viewBox="0 0 512 512" aria-hidden="true" [attr.width]="t()" [attr.height]="t()"><path d="M352 146A150 150 0 1 0 406 262H292" fill="none" stroke="#eef5ff" stroke-width="60" stroke-linecap="round" stroke-linejoin="round" /><circle cx="386" cy="128" r="42" fill="#ff7d5c" /><path d="M386 86a42 42 0 0 1 0 84 60 60 0 0 0 0-84z" fill="#d9583a" /><circle cx="372" cy="116" r="8" fill="#ffb59f" /></svg>`, styles: `:host { display: inline-grid; }` })
export class Marca { readonly t = input(56); }
