import { Component, computed, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { Hecho } from '../../dominio/registro';
import { Icono } from '../atomos/icono';
import { HechoVista } from '../moleculas/hecho';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Icono y color de cada clase: verde crecer, coral pelear, crema acuerdos y logros, cian lo demás. */
const ASPECTO: Readonly<Record<Hecho['k'], [icono: string, color: string]>> = { piso: ['faro', 'm'], faro: ['faro', 'm'], reliquia: ['reliquia', 'm'], llega: ['cohete', 'c'], funda: ['planeta', 'v'], convence: ['embajada', 'v'], conquista: ['laser', 'r'], saquea: ['laser', 'r'], pierde: ['escudo', 'r'], pelea: ['laser', 'r'], pacto: ['pacto', 'm'], alianza: ['pacto', 'm'], era: ['corona', 'm'], doctrina: ['constelacion', 'm'], hallazgo: ['regalo', 'c'] };
const FILTROS = ['todo', 'mio', 'combates', 'planetas'] as const; type Filtro = (typeof FILTROS)[number];
const DE: Readonly<Record<'combates' | 'planetas', readonly Hecho['k'][]>> = { combates: ['conquista', 'saquea', 'pierde', 'pelea'], planetas: ['funda', 'convence', 'conquista'] };
const TOPE = 200;

/** El registro entero: lo que ha hecho cada jugador en los dos últimos días. Cada línea lleva a su sitio. */
@Component({ selector: 'gc-registro', imports: [HechoVista, Icono, TPipe], template: `<section class="vidrio encima" role="dialog" aria-modal="true" [attr.aria-label]="'rg.t' | t"><header><div><h2>{{ 'rg.t' | t }}</h2><p>{{ 'rg.d' | t }}</p></div><button type="button" class="redondo" (click)="cierra()" [attr.aria-label]="'cerrar' | t"><gc-icono n="x" /></button></header>
  <div class="fil" role="group">@for (f of filtros; track f) { <button type="button" [attr.aria-pressed]="filtro() === f" (click)="pon(f)">{{ 'rg.f.' + f | t }}</button> }</div>
  <div class="lista">@for (d of dias(); track d.n) { <h3>{{ d.n }}</h3><ol>@for (h of d.l; track h.t + '.' + h.k + '.' + h.de + '.' + h.p) { <li [class]="aspecto[h.k][1]"><button type="button" [disabled]="!lleva(h)" (click)="ve(h)"><i><gc-icono [n]="aspecto[h.k][0]" [t]="20" /></i><gc-hecho [h]="h" />@if (h.k === 'pelea') { <em>{{ 'as.vivo' | t }}</em> } @else { <time>{{ i.horaDe(h.t) }}</time> }</button></li> }</ol> } @empty { <p class="nada">{{ 'rg.nada' | t }}</p> }</div></section>`,
  styles: `:host { position: fixed; inset: 0; z-index: 9; display: grid; place-items: center; padding: calc(12px + var(--arriba)) 10px calc(10px + var(--abajo)); background: rgb(3 10 28 / 0.5); } section { width: min(100%, 480px); height: min(100%, 760px); display: grid; grid-template-rows: auto auto minmax(0, 1fr); gap: 14px; padding: 20px 18px 0; border-radius: 30px; overflow: hidden; } header { display: flex; align-items: start; gap: 12px; } header div { flex: 1; display: grid; gap: 4px; } header p { color: var(--tinta-2); }
  .fil { display: grid; grid-template-columns: repeat(4, auto); gap: 6px; } .fil button { min-height: 44px; padding: 0 6px; border-radius: 22px; background: var(--cristal-2); font: 600 14px var(--marca); color: var(--tinta-2); } .fil [aria-pressed='true'] { color: var(--tinta); background: rgb(116 228 245 / 0.16); box-shadow: inset 0 0 0 1.5px rgb(116 228 245 / 0.7); }
  .lista { overflow: auto; margin: 0 -18px; padding: 0 18px calc(18px); overscroll-behavior: contain; } h3 { position: sticky; top: 0; z-index: 1; margin: 0 -18px; padding: 8px 20px; font: 600 15px var(--marca); color: var(--tinta-2); background: var(--macizo); } ol { margin: 0; padding: 0; list-style: none; } li button { width: 100%; min-height: 50px; padding: 6px 0; display: grid; grid-template-columns: 36px 1fr auto; align-items: center; gap: 12px; text-align: left; font-size: 16px; line-height: 1.3; } li button:disabled { opacity: 1; cursor: default; } li + li { border-top: 1px solid var(--cristal-3); } li i { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px currentColor; } .v i { color: var(--menta); } .m i { color: var(--manteca); } .c i { color: var(--cian); } .r i { color: #ffa08a; } time { font: 500 14px var(--marca); color: var(--tinta-2); font-variant-numeric: tabular-nums; } em { padding: 3px 9px; border-radius: 11px; background: rgb(92 24 22 / 0.88); color: #ffc3b1; font: 600 13px var(--marca); } .nada { padding: 30px 10px; text-align: center; color: var(--tinta-2); }` })
export class Registro {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly aspecto = ASPECTO; protected readonly filtros = FILTROS; protected readonly filtro = signal<Filtro>('todo');
  protected readonly dias = computed(() => {
    const p = this.g.p(), f = this.filtro(), yo = p.yo.plaza, l = p.registro().filter((h) => f === 'todo' || (f === 'mio' ? h.de === yo || h.o === yo : DE[f].includes(h.k))).slice(0, TOPE), dias: { n: string; l: Hecho[] }[] = [];
    for (const h of l) { const n = h.k === 'pelea' ? this.i.t('rg.ahora') : this.i.dia(h.t); if (dias[dias.length - 1]?.n !== n) dias.push({ n, l: [] }); dias[dias.length - 1].l.push(h); } return dias;
  });
  protected pon(f: Filtro): void { this.filtro.set(f); this.g.sonido.suena('toque'); }
  protected cierra(): void { this.nav.registro.set(false); this.g.sonido.suena('toque'); }
  protected lleva(h: Hecho): boolean { return h.p !== undefined || h.de !== this.g.p().yo.plaza; }
  /** Un combate en marcha se ve en directo; lo demás enseña su planeta en el mapa. Si no hay planeta, el natal de quien lo hizo. */
  protected ve(h: Hecho): void { const p = this.g.p(), b = h.k === 'pelea' && p.combates.find((x) => x.planeta === h.p); this.nav.registro.set(false); if (b) this.nav.acude(b); else this.nav.mapa(h.p === undefined ? p.enPlaza(h.de)!.natal : p.planetas[h.p]); }
}
