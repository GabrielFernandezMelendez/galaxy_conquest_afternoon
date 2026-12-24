import { Component, input } from '@angular/core';
import { CAZAS } from '../../dominio/catalogo';
import type { Bando, Escuadra } from '../../dominio/combate';
import type { Jugador } from '../../dominio/partida';
import { Cara } from '../atomos/cara';
import { TPipe } from '../idiomas/idioma';

export interface Lado { bando: Bando; j: Jugador; esc: Escuadra }
/** Las dos barras de aguante de una batalla, con las naves que le quedan a cada uno. Sirve para el combate en vivo y para la repetición. */
@Component({ selector: 'gc-bandos', imports: [Cara, TPipe], template: `@for (l of lados(); track l.bando) { <div class="vidrio lado"><gc-cara [j]="l.j" /><div><b>{{ (l.bando ? 'ba.defiende' : 'ba.ataca') | t: { n: l.j.id ? l.j.n : ('li.tu' | t), p: planeta() } }}</b><span class="barra"><i [style.width.%]="aguante()[l.bando] * 100" [style.background]="l.j.col"></i></span><small>@for (c of cazas; track c.id) { @if (l.esc[c.id]) { <span [class.cero]="!(quedan()[l.bando][c.id] ?? 0)">{{ 'ca.' + c.id | t }} {{ quedan()[l.bando][c.id] ?? 0 }}</span> } }@if (l.bando && torres()) { <span>{{ 'ba.torres' | t: { n: torres() } }}</span> }</small></div></div> }`,
  styles: `:host { display: flex; justify-content: space-between; gap: 10px; } .lado { width: min(340px, 48%); display: grid; grid-template-columns: 44px 1fr; gap: 11px; align-items: center; padding: 10px 14px 10px 10px; border-radius: 24px; } b { font: 600 16px/1.15 var(--marca); display: block; margin-bottom: 6px; } .barra { height: 11px; } .barra i { transition: width 0.25s; } small { display: flex; flex-wrap: wrap; gap: 2px 10px; margin-top: 6px; } .cero { opacity: 0.45; text-decoration: line-through; } @media (max-width: 760px) { :host { gap: 6px; } .lado { width: 50%; grid-template-columns: 1fr; padding: 9px 11px; } gc-cara { display: none; } b { font-size: 14px; min-height: 32px; } }` })
export class Bandos { readonly lados = input.required<Lado[]>(); readonly planeta = input(''); readonly torres = input(0); readonly aguante = input.required<[number, number]>(); readonly quedan = input.required<[Escuadra, Escuadra]>(); protected readonly cazas = CAZAS; }
