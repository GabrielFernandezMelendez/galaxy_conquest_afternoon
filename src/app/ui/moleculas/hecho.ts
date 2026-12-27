import { Component, computed, inject, input } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { Hecho } from '../../dominio/registro';
import { Idioma } from '../idiomas/idioma';

/** Quién y qué ha hecho, en una frase. Lo mío va en coral, como mi planeta en el mapa. */
@Component({ selector: 'gc-hecho', template: `<b [style.color]="mio() ? '#ffc3b1' : quien().col">{{ quien().n }}</b> {{ que() }}{{ lleva() }}`, styles: `b { font-weight: 600; }` })
export class HechoVista {
  readonly h = input.required<Hecho>(); private readonly g = inject(Juego); private readonly i = inject(Idioma);
  protected readonly quien = computed(() => { const p = this.g.p(); return p.enPlaza(this.h().de) ?? p.jug[0]; }); protected readonly mio = computed(() => !this.quien().id);
  /** Con el planeta se va su reliquia. */ protected readonly lleva = computed(() => { const p = this.g.p(), h = this.h(), r = (h.k === 'convence' || h.k === 'conquista') && h.p !== undefined && p.reliquiaEn(p.planetas[h.p]); return r ? this.i.t('rg.lleva', { r: this.i.t('rq.' + r) }) : ''; });
  protected readonly que = computed(() => { const p = this.g.p(), h = this.h(), v = h.v ?? ''; return this.i.t('rg.' + h.k + (h.k === 'llega' && h.o !== undefined ? '.con' : (h.k === 'convence' || h.k === 'conquista' || h.k === 'pacto') && (h.k === 'pacto' ? h.p : h.o) === undefined ? '.solo' : ''), { p: h.p === undefined ? '' : p.planetas[h.p].n, o: h.o === undefined ? '' : (p.enPlaza(h.o)?.n ?? ''), v: h.k === 'era' ? 'I'.repeat(+v).replace('IIII', 'IV') : v && this.i.t({ doctrina: 'do.', hallazgo: 'hz.', reliquia: 'rq.', piso: 'fr.p.' }[h.k as string] + v) }); });
}
