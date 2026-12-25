import { Component, computed, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Paso, PASOS } from '../../dominio/partida';
import { LUCEROS } from '../../dominio/luceros';
import { Icono } from '../atomos/icono';
import { Orbita } from '../atomos/orbita';
import { Premio } from '../moleculas/premio';
import { Navegacion } from '../navegacion';
import { TPipe } from '../idiomas/idioma';

/** Primeros pasos en un universo nuevo: ocho metas con premio. Cada una dice qué hacer y para qué sirve; la mano señala dónde tocar. El tutorial guiado va aparte. */
@Component({ selector: 'gc-pasos', imports: [Icono, Orbita, Premio, TPipe], template: `
  @if (hecho()) { <section class="vidrio"><h2>{{ 'tu.fin' | t }}</h2><p>{{ 'tu.fin.d' | t }}</p><gc-premio [v]="{}" [luceros]="premio" /><button type="button" class="go" (click)="acaba()">{{ 'tu.fin.go' | t }}</button><button type="button" class="enlace" (click)="acaba(); nav.va('ayuda')">{{ 'ay.abre' | t }}</button></section> }
  @else if (abierto()) { <section class="vidrio"><header><h2>{{ 'tu.t' | t }}</h2><span>{{ 'tu.de' | t: { n: g.p().pasos.size, m: pasos.length } }}</span><button type="button" class="redondo" (click)="abierto.set(false)" [attr.aria-label]="'tu.plegar' | t"><gc-icono n="abajo" /></button></header>
    <ul>@for (x of pasos; track x) { <li [class.ok]="g.p().pasos.has(x)" [class.ahora]="x === paso()"><i>@if (g.p().pasos.has(x)) { <gc-icono n="ok" [t]="15" /> }</i><span>{{ 'tu.' + x | t }}@if (x === paso()) { <small>{{ 'tu.' + x + '.p' | t }}</small> }</span></li> }</ul>
    <button type="button" class="go" (click)="lleva()">{{ 'tu.lleva' | t }}</button><button type="button" class="enlace" (click)="acaba()">{{ 'tu.oculta' | t }}</button></section> }
  @else { <button type="button" class="vidrio pildora" (click)="abierto.set(true)"><gc-orbita [v]="g.p().pasos.size / pasos.length"><b>{{ g.p().pasos.size }}/{{ pasos.length }}</b></gc-orbita><span><b>{{ 'tu.' + paso() | t }}</b><small>{{ 'tu.' + paso() + '.p' | t }}</small></span></button> }`,
  styles: `:host { position: fixed; left: 12px; bottom: calc(98px + var(--abajo)); width: 330px; z-index: 3; } section { padding: 18px 16px 8px; display: grid; gap: 10px; border-radius: 28px; } header { display: flex; align-items: center; gap: 10px; padding-left: 6px; } h2 { flex: 1; font-size: 22px; } ul { display: grid; gap: 2px; } li { display: flex; align-items: center; gap: 12px; min-height: 36px; padding: 4px 12px; border-radius: 14px; font: 500 16px/1.2 var(--marca); } li small { display: block; margin-top: 4px; font: 600 14px/1.35 'Nunito Variable', sans-serif; color: var(--tinta); } li i { width: 25px; height: 25px; border-radius: 50%; box-shadow: inset 0 0 0 2.5px var(--tinta-2); display: grid; place-items: center; flex: none; } li.ok { color: var(--tinta-2); } li.ok i { background: var(--cian); color: #06203a; box-shadow: none; } li.ahora { background: rgb(255 125 92 / 0.18); font-weight: 600; align-items: flex-start; padding: 9px 12px; } li.ahora i { box-shadow: inset 0 0 0 2.5px var(--coral); }
  .pildora { display: flex; align-items: center; gap: 12px; width: 100%; padding: 7px 18px 7px 8px; border-radius: 30px; text-align: left; } .pildora b { font: 600 17px/1.15 var(--marca); display: block; } .pildora small { display: block; margin-top: 3px; line-height: 1.3; color: var(--tinta); } .pildora gc-orbita { width: 52px; height: 52px; } .pildora gc-orbita b { font-size: 15px; }
  @media (max-width: 760px) { :host { left: 8px; right: 62px; width: auto; bottom: calc(86px + var(--abajo)); } :host:has(section) { right: 8px; z-index: 5; } .pildora small { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; } }` })
export class PrimerosPasos {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly pasos = PASOS; protected readonly premio = LUCEROS.pasos; protected readonly abierto = signal(false);
  protected readonly paso = computed<Paso>(() => PASOS.find((x) => !this.g.p().pasos.has(x)) ?? 'defensa'); protected readonly hecho = computed(() => this.g.p().pasos.size >= PASOS.length);
  /** Deja de enseñarlos en este universo. Los premios de los que falten se siguen dando. */
  protected acaba(): void { this.g.p().guia = false; this.nav.guia.set(false); this.g.guarda(); this.g.refresca(); }
  /** Abre la pantalla donde se hace el paso y enciende la mano. */
  protected lleva(): void { this.abierto.set(false); this.nav.guia.set(true); const x = this.paso(), p = this.g.p(); if (x === 'lab' || x === 'mejora' || x === 'defensa') { p.pisa(p.natal); this.nav.ve('planeta'); } else if (x === 'saber') this.nav.ve('saber'); else this.nav.ve('galaxia'); this.g.refresca(); }
}
