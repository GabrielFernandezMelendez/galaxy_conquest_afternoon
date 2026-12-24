import { Component, computed, inject, input, output } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { saber } from '../../dominio/catalogo';
import { DOCTRINAS, IdDoctrina } from '../../dominio/doctrinas';
import { Icono } from '../atomos/icono';
import { TPipe } from '../idiomas/idioma';
import { ASPECTO, Eleccion, estadoDe, estadoDoctrina, ICONOS } from '../saberes';

/** Una doctrina en lista, de la era II a la IV. Es el árbol del móvil. */
@Component({ selector: 'gc-rama', imports: [Icono, TPipe], template: `@for (f of filas(); track $index) { <div class="f" [class.uno]="f.length === 1">@for (n of f; track n.k) { <button type="button" [class]="n.st" [class.sel]="n.sel" [attr.aria-pressed]="n.sel" [attr.data-g]="n.st === 'ya' ? 'saber-ya' : null" [style.--c]="c()" (click)="elige.emit(n.e)"><i><gc-icono [n]="n.i" [t]="22" /></i><span><b>{{ n.n | t }}</b><small>{{ n.d | t }}</small></span></button> }</div> }`,
  styles: `:host { display: grid; gap: 9px; align-content: start; } .f { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .uno { grid-template-columns: minmax(0, 250px); justify-content: center; } button { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 9px; align-items: center; min-height: 66px; padding: 7px 9px; border-radius: 20px; border: 2px solid var(--c); background: #122a59; text-align: left; } b { display: block; font: 600 15.500px/1.12 var(--marca); hyphens: auto; } small { line-height: 1.2; color: var(--tinta); } i { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: #1f3f7c; color: var(--c); } .si i { background: var(--c); color: #0b1d40; } .ya, .cur { box-shadow: 0 0 16px color-mix(in srgb, var(--c) 40%, transparent); } .luego { border-style: dashed; } .no { border-color: #4a679e; background: #0f2349; } .no i { color: #9db4dc; } .no b, .no small { color: #b9cbea; } .sel { outline: 3px solid #fff; outline-offset: -1px; }` })
export class Rama {
  private readonly g = inject(Juego); readonly d = input.required<IdDoctrina>(); readonly sel = input<Eleccion | null>(null); readonly elige = output<Eleccion>(); protected readonly c = computed(() => ASPECTO[this.d()].color);
  private nodo(id: string) { const q = saber(id), st = estadoDe(this.g.p(), q); return { k: id, e: { saber: q } as Eleccion, n: 's.' + id, d: 'sa.st.' + st, i: ICONOS[id], st: st as string, sel: this.sel()?.saber === q }; }
  protected readonly filas = computed(() => { const d = this.d(), p = this.g.p(); const e = estadoDoctrina(p, d), l = DOCTRINAS[d].saberes.map((id) => this.nodo(id)), centro = { k: d as string, e: { doctrina: d } as Eleccion, n: 'do.' + d, d: 'do.' + e, i: e === 'cerrada' || e === 'fuera' ? 'candado' : ASPECTO[d].icono, st: { main: 'si', seg: 'si', cerrada: 'no', fuera: 'no', posible: 'ya', espera: 'luego' }[e] as string, sel: this.sel()?.doctrina === d }; return [[centro], l.slice(0, 2), l.slice(2, 4), l.slice(4)]; });
}
