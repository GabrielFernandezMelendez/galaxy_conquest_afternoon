import { Component, computed, inject, input } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { RECURSOS } from '../../dominio/catalogo';
import type { Era, Meta } from '../../dominio/doctrinas';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Icono } from '../atomos/icono';
import { Idioma, TPipe } from '../idiomas/idioma';

const SIMBOLO: Partial<Record<Meta, string>> = { saberes: 'constelacion', planetas: 'planeta', batallas: 'espada', convencidas: 'pacto' };
/** Barras con lo que pide una era. `plan` suma a cada recurso lo que daría un plan, para comparar. */
@Component({ selector: 'gc-exigencias', imports: [FichaRecurso, Icono, TPipe], template: `@for (x of l(); track x.meta) { <div>@if (x.s) { <i class="s"><gc-icono [n]="x.s" [t]="20" /></i> } @else { <gc-recurso [r]="x.meta" [t]="34" /> }<span class="tx"><p><span>{{ 'me.' + x.meta | t }}</span><b [class.ok]="x.ok">{{ 'sa.de' | t: { a: x.a, b: x.b } }}</b></p><span class="barra"><i class="plan" [style.width.%]="x.w2"></i><i [class.ok]="x.w >= 100" [style.width.%]="x.w"></i></span></span>@if (x.ok) { <i class="si"><gc-icono n="ok" [t]="16" /></i> }</div> }`,
  styles: `:host { display: grid; gap: 10px; } div { display: flex; align-items: center; gap: 11px; } .tx { flex: 1; } .s { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; flex: none; background: rgb(140 190 255 / 0.2); color: #bcd8ff; } .si { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; flex: none; background: #8df5ab; color: #0b3a22; } p { display: flex; justify-content: space-between; gap: 10px; font-weight: 800; } b { white-space: nowrap; color: #ffe7b0; font-variant-numeric: tabular-nums; } b.ok { color: #b6ffcc; } .barra { position: relative; height: 9px; margin-top: 4px; } .barra i { position: absolute; left: 0; top: 0; background: var(--manteca); transition: width 0.3s; } .barra .ok { background: #8dffb0; } .barra .plan { background: rgb(255 215 122 / 0.42); }` })
export class Exigencias {
  private readonly g = inject(Juego); private readonly i = inject(Idioma); readonly era = input.required<Era>(); readonly plan = input<Partial<Record<Meta, number>>>({});
  protected readonly l = computed(() => { const p = this.g.p(), k = p.universo.ritmo; return (p.exige(this.era()) ?? []).map(({ meta, tiene, pide }) => { const m = (RECURSOS as readonly string[]).includes(meta) ? k : 1, mas = this.plan()[meta] ?? 0; return { meta, s: SIMBOLO[meta] ?? '', ok: tiene + mas >= pide, a: this.i.num(tiene * m) + (mas ? ` + ${this.i.num(mas * m)}` : ''), b: this.i.num(pide * m), w: Math.min(100, (tiene / pide) * 100), w2: Math.min(100, ((tiene + mas) / pide) * 100) }; }); });
}
