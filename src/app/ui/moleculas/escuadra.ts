import { Component, inject, input, model } from '@angular/core';
import { CAZAS, IdCaza } from '../../dominio/catalogo';
import { Escuadra } from '../../dominio/combate';
import { Icono } from '../atomos/icono';
import { Navegacion } from '../navegacion';
import { TPipe } from '../idiomas/idioma';
/** Reparte naves de combate con botones de más y menos. */
@Component({ selector: 'gc-escuadra', imports: [Icono, TPipe], template: `@for (c of cazas; track c.id) { @if (hay()[c.id]; as n) { <div class="fila"><img [src]="nav.fotosCaza()[c.id]" alt="" /><div><b>{{ 'ca.' + c.id | t }}</b><small>{{ 'es.ocupa' | t: { p: c.plazas, f: c.fuerza } }}</small></div><div class="bt"><button type="button" class="redondo" [disabled]="!(v()[c.id] ?? 0)" (click)="mueve(c.id, -1)" [attr.aria-label]="'es.menos' | t"><gc-icono n="menos" /></button><output>{{ v()[c.id] ?? 0 }}/{{ n }}</output><button type="button" class="redondo" data-g="mas-caza" [disabled]="(v()[c.id] ?? 0) >= n || c.plazas > quedan()" (click)="mueve(c.id, 1)" [attr.aria-label]="'es.mas' | t"><gc-icono n="mas" /></button></div></div> } }`,
  styles: `:host { display: grid; gap: 7px; } .fila { grid-template-columns: 54px 1fr auto; gap: 8px; padding: 6px 8px 6px 4px; } img { width: 58px; } .bt { align-items: center; } .bt .redondo { width: 40px; height: 40px; } .redondo:disabled { opacity: 0.4; } output { min-width: 38px; text-align: center; font: 600 16px var(--marca); font-variant-numeric: tabular-nums; } @media (max-width: 760px) { .fila .bt { grid-column: auto; } .fila .bt > * { flex: none; } }` })
export class EscuadraVista {
  readonly hay = input.required<Escuadra>(); readonly quedan = input(99); readonly v = model.required<Escuadra>(); protected readonly nav = inject(Navegacion); protected readonly cazas = CAZAS;
  constructor() { this.nav.cargaCazas(); }
  protected mueve(id: IdCaza, n: number): void { this.v.update((e) => ({ ...e, [id]: Math.max(0, (e[id] ?? 0) + n) })); }
}
