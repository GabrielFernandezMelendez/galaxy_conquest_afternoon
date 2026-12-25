import { Component, computed, effect, ElementRef, inject, OnDestroy, signal, untracked, viewChild } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { LUCEROS } from '../../dominio/luceros';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Habitante } from '../atomos/habitante';
import { Icono } from '../atomos/icono';
import { CAPITULOS } from '../guia/capitulos';
import { Guia } from '../guia/guia';
import { Idioma, TPipe } from '../idiomas/idioma';
import { Navegacion } from '../navegacion';
import { Caja, Senales } from '../senales';

const MARGEN = 10, AIRE = 16;
/** Panel en el que está lo señalado: el globo se pone fuera de él si cabe, para no taparlo. */
const PANEL = 'aside, .hoja, gc-charla section, gc-encargos section, gc-desenlace section';

/**
 * Tutorial guiado: Cosmo explica cada paso, se ilumina lo que hay que tocar y el resto de la pantalla no responde.
 * Si lo señalado no aparece, la pantalla se libera y sale un botón para saltar el paso: nadie se queda atrapado.
 */
@Component({ selector: 'gc-guia', imports: [FichaRecurso, Habitante, Icono, TPipe], template: `@if (guia.paso(); as x) {
  @if (tapa()) { @if (hueco(); as h) { <i class="t" [style.height.px]="h[1]"></i><i class="t" [style.top.px]="h[1] + h[3]" [style.bottom.px]="0"></i><i class="t" [style.top.px]="h[1]" [style.height.px]="h[3]" [style.width.px]="h[0]"></i><i class="t" [style.top.px]="h[1]" [style.height.px]="h[3]" [style.left.px]="h[0] + h[2]" [style.right.px]="0"></i> } @else { <i class="t" [style.bottom.px]="0"></i> } }
  @if (aro(); as h) { <i class="aro" [class.toca]="!!x.hecho" [style.left.px]="h[0]" [style.top.px]="h[1]" [style.width.px]="h[2]" [style.height.px]="h[3]"></i> }
  <section #globo role="dialog" aria-live="polite" [style.left.px]="sitio()[0]" [style.top.px]="sitio()[1]" [class.fin]="x.id === 'fin'"><header><gc-habitante id="cosmo" [t]="44" /><div><b>{{ 'cap.' + guia.capitulo()?.id | t }}</b><small>{{ 'gu.de' | t: { n: guia.cap() + 1, m: total } }}</small></div><button type="button" class="redondo" (click)="cierra()" [attr.aria-label]="'gu.sale' | t"><gc-icono n="x" /></button></header>
    <span class="marcha">@for (p of guia.capitulo()?.pasos; track p.id) { <i [class.s]="$index <= guia.n()"></i> }</span><p>{{ 'gu.' + x.id | t: datos() }}</p>
    @if (pista()) { <p class="pista"><gc-icono n="sigue" [t]="18" />{{ pista() }}</p> }
    @if (x.id === 'fin') { @if (guia.premio()) { <p class="premio"><gc-recurso r="lucero" [t]="34" />{{ 'gu.premio' | t: { n: guia.premio() } }}</p> } @else if (guia.faltan()) { <p class="premio"><gc-recurso r="lucero" [t]="34" />{{ 'gu.faltan' | t: { n: guia.faltan(), l: LUCEROS } }}</p> }<button type="button" class="go" (click)="guia.avanza()">{{ (guia.vuelve() ? 'gu.fin.vuelve' : nav.codigo() ? 'gu.fin.amigo' : 'gu.fin.crea') | t }}</button> }
    @else { <footer><button type="button" class="enlace" (click)="guia.salta()">{{ 'gu.salta' | t }}</button>@if (!x.hecho) { <button type="button" class="go s" (click)="guia.avanza()">{{ 'gu.sigue' | t }}</button> } @else if (perdido()) { <button type="button" class="sec" (click)="guia.avanza()">{{ 'gu.saltapaso' | t }}</button> }</footer> }</section> }`,
  styles: `:host { position: fixed; inset: 0; z-index: 13; pointer-events: none; } .t { position: fixed; left: 0; right: 0; top: 0; pointer-events: auto; } .aro { position: fixed; border-radius: 24px; box-shadow: 0 0 0 3px var(--manteca), 0 0 0 200vmax rgb(3 10 28 / 0.34); transition: left 0.22s, top 0.22s, width 0.22s, height 0.22s; } .aro.toca { animation: gclatido 1.4s ease-in-out infinite; } @keyframes gclatido { 50% { box-shadow: 0 0 0 6px rgb(255 215 122 / 0.75), 0 0 0 200vmax rgb(3 10 28 / 0.34); } }
  section { position: fixed; pointer-events: auto; width: min(384px, calc(100vw - 20px)); padding: 14px 16px 12px; border-radius: 26px; display: grid; gap: 9px; background: #12305f; box-shadow: inset 0 0 0 1.5px rgb(255 215 122 / 0.7), 0 14px 40px rgb(2 8 24 / 0.6); transition: left 0.22s, top 0.22s; } header { display: flex; align-items: center; gap: 11px; } header div { flex: 1; } header b { display: block; font: 600 18px/1.15 var(--marca); } .marcha { display: flex; gap: 4px; } .marcha i { flex: 1; height: 4px; border-radius: 4px; background: rgb(255 255 255 / 0.16); } .marcha .s { background: var(--manteca); }
  p { font-size: 16px; line-height: 1.42; } .pista { display: flex; align-items: flex-start; gap: 5px; color: var(--manteca); font: 600 16px/1.3 var(--marca); } .pista gc-icono { margin: 1px 0 0 -4px; } footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 44px; } footer .enlace { min-height: 44px; padding: 0 4px; font-size: 14px; } footer .go, footer .sec { width: auto; min-width: 132px; min-height: 44px; padding: 4px 18px; } .premio { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 18px; background: rgb(142 100 220 / 0.32); font: 600 17px/1.25 var(--marca); }` })
export class GuiaVista implements OnDestroy {
  protected readonly guia = inject(Guia); protected readonly nav = inject(Navegacion); private readonly g = inject(Juego); private readonly i = inject(Idioma); private readonly senales = inject(Senales); private readonly globo = viewChild<ElementRef<HTMLElement>>('globo'); protected readonly total = CAPITULOS.length; protected readonly LUCEROS = LUCEROS.tutorial;
  /** Lo señalado, con un poco de aire alrededor. */ protected readonly aro = signal<Caja | null>(null); protected readonly pista = signal(''); protected readonly sitio = signal<readonly [number, number]>([MARGEN, -999]); /** Hace rato que no aparece lo que hay que tocar. */ protected readonly perdido = signal(false);
  /** Lo que se deja tocar: nada si es una explicación. */ protected readonly hueco = computed(() => (this.guia.paso()?.hecho ? this.aro() : null));
  protected readonly tapa = computed(() => { const x = this.guia.paso(); return !!x && !x.libre && !(x.hecho && x.ve && this.perdido()); });
  protected readonly datos = computed(() => { const x = this.guia.paso(); this.g.p(); return x?.datos && this.g.practica() ? x.datos(this.g.p()) : {}; });
  private readonly id = window.setInterval(() => this.mira(), 100); private visto = performance.now(); private panel: DOMRect | null = null;
  constructor() { effect(() => { this.guia.paso(); untracked(() => { this.visto = performance.now(); this.perdido.set(false); this.aro.set(null); this.pista.set(''); }); }); }
  ngOnDestroy(): void { clearInterval(this.id); }
  private mira(): void {
    const x = this.guia.paso(); if (!x || !this.nav.escena() || !this.g.practica() || this.guia.mira()) return; let hay = false;
    for (const [donde, texto] of x.ve ?? []) {
      const r = this.senales.busca(donde); if (!r) continue; hay = true; this.visto = performance.now(); const h: Caja = [r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12], a = this.aro(); if (!a || a.some((v, i) => Math.abs(v - h[i]) > 1)) this.aro.set(h);
      this.panel = donde.startsWith('@') && !donde.includes(' ') ? null : (document.querySelector(donde.replace('@colono ', ''))?.closest(PANEL)?.getBoundingClientRect() ?? null); this.pista.set(!texto ? '' : texto === 'ma.falta' ? this.falta() : this.i.t(texto)); break;
    }
    // Mientras algo se abre o se desplaza hay un instante sin nada que señalar
    const solo = performance.now() - this.visto; if (!hay && solo > 350) { this.aro.set(null); this.panel = null; if (x.hecho) { this.pista.set(''); if (solo > (x.ve ? 6000 : 9000)) this.perdido.set(true); } } else if (hay) this.perdido.set(false);
    this.coloca();
  }
  /** Junto a lo señalado y fuera de su panel; si no cabe, en el borde de la pantalla que quede más lejos. */
  private coloca(): void {
    const e = this.globo()?.nativeElement; if (!e) return; const w = e.offsetWidth, h = e.offsetHeight, W = innerWidth, H = innerHeight, movil = W <= 760, a = this.aro(), arriba = MARGEN + (movil ? 0 : 4), abajo = H - h - MARGEN, x0 = Math.max(MARGEN, Math.min(W - w - MARGEN, a && !movil ? a[0] + a[2] / 2 - w / 2 : (W - w) / 2)); let x = x0, y = movil ? abajo : H - h - 110;
    if (a) {
      const q = this.panel, t = q ? Math.min(q.top, a[1]) : a[1], b = q ? Math.max(q.bottom, a[1] + a[3]) : a[1] + a[3];
      if (!movil && q && q.left > w + 2 * AIRE) { x = q.left - w - AIRE; y = Math.max(arriba, Math.min(abajo, a[1] + a[3] / 2 - h / 2)); }
      else if (t - AIRE - h >= arriba) y = t - AIRE - h; else if (b + AIRE <= abajo) y = b + AIRE; else if (a[1] - AIRE - h >= arriba) y = arriba; else if (a[1] + a[3] + AIRE <= abajo) y = abajo; else y = a[1] > H - a[1] - a[3] ? arriba : abajo;
    }
    const s = this.sitio(); if (Math.abs(s[0] - x) > 1 || Math.abs(s[1] - y) > 1) this.sitio.set([x, y]);
  }
  private falta(): string { const p = this.g.p(), s = p.parcelas[this.nav.sitio() ?? -1]; return s?.e ? this.i.falta(p.costeEdificio(s.e, s.nv)) : ''; }
  protected cierra(): void { const fin = this.guia.paso()?.id === 'fin'; if (fin) this.guia.avanza(); else { void this.guia.sale(); this.nav.avisa(this.i.t('gu.luego')); } }
}
