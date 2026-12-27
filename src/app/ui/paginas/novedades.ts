import { Component, computed, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Icono } from '../atomos/icono';
import { Estampa } from '../moleculas/estampa';
import { Navegacion } from '../navegacion';
import { Noticias } from '../novedades/noticias';
import { Parche, PARCHES } from '../novedades/parches';
import { Hoja } from '../plantillas/hoja';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Qué se ha añadido al juego: una lista de estampas y, al tocar una, sus cambios. */
@Component({ selector: 'gc-novedades', imports: [Estampa, Hoja, Icono, TPipe], template: `@if (abierto(); as p) { <div class="una"><img [src]="p.img" alt="" /><button type="button" class="redondo cierra" (click)="cierra()" [attr.aria-label]="'volver' | t"><gc-icono n="atras" [t]="22" /></button>
    <section class="vidrio encima" role="dialog"><header><small>{{ sello(p) }}</small><h1>{{ 'nv.' + p.id | t }}</h1><p>{{ 'nv.' + p.id + '.d' | t }}</p></header>
      <ul>@for (c of p.cambios; track $index) { <li><span [class]="'tipo ' + c">{{ 'nv.' + c | t }}</span><p>{{ 'nv.' + p.id + '.' + $index | t }}</p></li> }</ul>
      @if (puede(p)) { <button type="button" class="go" (click)="prueba(p)">{{ 'nv.prueba' | t }}</button> } @else { <button type="button" class="sec" (click)="cierra()">{{ 'nv.todas' | t }}</button> }</section></div> }
  @else { <gc-hoja [titulo]="'nv.t' | t" [ancha]="true" (atras)="nav.vuelve()"><div class="lista">@for (p of parches; track p.id) { <button type="button" class="d" [attr.data-g]="'nv-' + p.id" (click)="abre(p)"><gc-estampa [img]="p.img" [titulo]="'nv.' + p.id | t" [chip]="fecha(p)" [aviso]="nuevas.includes(p) ? ('nv.sinver' | t) : ''" [izq]="'nv.' + p.id + '.d' | t" /></button> }</div></gc-hoja> }`,
  styles: `.lista { display: grid; gap: 12px; } .d { display: block; border-radius: 24px; transition: transform 0.15s; } .d:active { transform: scale(0.985); } .d:first-child { height: 224px; }
  .una { position: fixed; inset: 0; z-index: 8; background: #071226; } .una > img { position: absolute; inset: 0 0 auto; width: 100%; height: 56%; object-fit: cover; mask-image: linear-gradient(#000 72%, transparent); } .cierra { position: absolute; left: 12px; top: calc(12px + var(--arriba)); width: 46px; height: 46px; background: rgb(10 27 62 / 0.9); }
  section { --cristal: rgb(10 26 60 / 0.94); position: absolute; left: 8px; right: 8px; bottom: calc(10px + var(--abajo)); max-height: calc(100% - 190px - var(--arriba) - var(--abajo)); overflow: auto; padding: 18px 16px 16px; border-radius: 30px; display: grid; gap: 15px; } header small { font-size: 14px; color: var(--manteca); font-weight: 800; } h1 { font: 600 26px/1.15 var(--marca); margin: 3px 0 5px; } header p { color: var(--tinta-2); }
  ul { display: grid; gap: 13px; } li { display: grid; grid-template-columns: 76px 1fr; gap: 12px; align-items: start; } li p { line-height: 1.42; } .tipo { padding: 4px 0; border-radius: 12px; text-align: center; font: 600 14px/1.2 var(--marca); } .nuevo { background: #8ef0a6; color: #06291a; } .mejora { background: #9fe6f5; color: #06283a; } .arreglo { background: #ffe0a0; color: #3a2606; }
  @media (min-width: 761px) { .lista { grid-template-columns: repeat(3, minmax(0, 1fr)); } .d, .d:first-child { height: 236px; } .una > img { height: 100%; mask-image: none; } section { left: auto; right: 24px; bottom: 24px; width: 460px; max-height: calc(100% - 48px); } }` })
export class NovedadesPagina {
  protected readonly nav = inject(Navegacion); private readonly g = inject(Juego); private readonly i = inject(Idioma); private readonly noticias = inject(Noticias);
  protected readonly parches = PARCHES; protected readonly abierto = signal<Parche | null>(null);
  /** Lo que estaba sin ver al entrar: la marca se queda puesta durante esta visita. */ protected readonly nuevas = this.noticias.nuevas();
  /** Hay una partida que abrir. */ private readonly hay = computed(() => !!this.g.partida() || !!this.g.ficha(this.g.perfil().ultimo));
  constructor() { this.noticias.vistas(); }
  protected fecha(p: Parche): string { return new Date(p.dia + 'T12:00').toLocaleDateString(this.i.actual === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short' }); }
  protected sello(p: Parche): string { return p.v ? this.i.t('nv.version', { v: p.v, d: this.fecha(p) }) : this.fecha(p); }
  protected abre(p: Parche): void { this.abierto.set(p); this.g.sonido.suena('toque'); }
  protected cierra(): void { this.abierto.set(null); this.g.sonido.suena('toque'); }
  protected puede(p: Parche): boolean { return !!p.va && !this.g.practica() && (p.va === 'crear' || p.va === 'tutorial' || this.hay()); }
  /** Lleva al sitio del juego donde se estrena. Desde el inicio, abre antes la última partida. */
  protected async prueba(p: Parche): Promise<void> {
    if (p.va === 'crear' || p.va === 'tutorial') return this.nav.va(p.va); if (!this.g.partida() && !(await this.g.continua())) return; this.nav.va('juego');
    if (p.va === 'expediciones') this.nav.expediciones(); else if (p.va === 'rutas') this.nav.rutas(); else if (p.va === 'saber') this.nav.ve('saber'); else if (p.va === 'faro') { this.nav.ve('galaxia'); if (this.g.p().hayFaro) this.nav.faro.set('faro'); else this.nav.avisa(this.i.t('pega.sinfaro')); } else if (p.va === 'reliquias') { this.nav.ve('galaxia'); this.nav.reliquia.set({ v: 'lista' }); } else if (p.va === 'registro') { this.nav.ve('galaxia'); this.nav.registro.set(true); } else { this.nav.ve('planeta'); this.nav.encargos.set({ v: 'lista' }); }
  }
}
