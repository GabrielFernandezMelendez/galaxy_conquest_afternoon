import { Component, computed, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { NAVES } from '../../dominio/catalogo';
import { distancia } from '../../dominio/galaxia';
import { Paso, PASOS } from '../../dominio/partida';
import { Icono } from '../atomos/icono';
import { Orbita } from '../atomos/orbita';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Tutorial elegido: lista de primeros pasos con premio, sin bloquear el juego. */
@Component({ selector: 'gc-tutorial', imports: [Icono, Orbita, TPipe], template: `
  @if (abierto()) { <section class="vidrio"><header><h2>{{ 'tu.t' | t }}</h2><span>{{ 'tu.de' | t: { n: g.p().pasos.size } }}</span><button type="button" class="redondo" (click)="abierto.set(false)" [attr.aria-label]="'tu.plegar' | t"><gc-icono n="abajo" /></button></header>
    <ul>@for (x of pasos; track x) { <li [class.ok]="g.p().pasos.has(x)" [class.ahora]="x === paso()"><i>@if (g.p().pasos.has(x)) { <gc-icono n="ok" [t]="15" /> }</i>{{ 'tu.' + x | t }}</li> }</ul>
    <button type="button" class="go" (click)="lleva()">{{ 'tu.' + paso() + '.go' | t }}</button><button type="button" class="enlace" (click)="salta()">{{ 'tu.saltar' | t }}</button></section> }
  @else { <button type="button" class="vidrio pildora" (click)="abierto.set(true)"><gc-orbita [v]="g.p().pasos.size / 5"><b>{{ g.p().pasos.size }}/5</b></gc-orbita><span><b>{{ 'tu.' + paso() | t }}</b><small>{{ 'tu.' + paso() + '.d' | t }}</small></span></button> }`,
  styles: `:host { position: fixed; left: 12px; bottom: calc(98px + var(--abajo)); width: 320px; z-index: 3; } section { padding: 18px 16px 8px; display: grid; gap: 10px; border-radius: 28px; } header { display: flex; align-items: center; gap: 10px; padding-left: 6px; } h2 { flex: 1; font-size: 22px; } ul { display: grid; gap: 2px; } li { display: flex; align-items: center; gap: 12px; min-height: 38px; padding: 0 12px; border-radius: 14px; font: 500 16px/1.2 var(--marca); } li i { width: 25px; height: 25px; border-radius: 50%; box-shadow: inset 0 0 0 2.5px var(--tinta-2); display: grid; place-items: center; flex: none; } li.ok { color: var(--tinta-2); } li.ok i { background: var(--cian); color: #06203a; box-shadow: none; } li.ahora { background: rgb(255 125 92 / 0.18); font-weight: 600; } li.ahora i { box-shadow: inset 0 0 0 2.5px var(--coral); }
  .pildora { display: flex; align-items: center; gap: 12px; width: 100%; padding: 7px 18px 7px 8px; border-radius: 36px; text-align: left; } .pildora b { font: 600 17px/1.15 var(--marca); display: block; } .pildora gc-orbita { width: 52px; height: 52px; } .pildora gc-orbita b { font-size: 15px; } @media (max-width: 760px) { :host { left: 8px; right: 62px; width: auto; bottom: calc(86px + var(--abajo)); } :host:has(section) { right: 8px; z-index: 5; } }` })
export class Tutorial {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly pasos = PASOS; protected readonly abierto = signal(this.g.p().pasos.size === 0);
  protected readonly paso = computed<Paso>(() => PASOS.find((x) => !this.g.p().pasos.has(x)) ?? 'visita');
  protected salta(): void { const p = this.g.p(); for (const x of PASOS) p.pasos.add(x); this.g.refresca(); }
  protected lleva(): void {
    this.abierto.set(false); const p = this.g.p(), x = this.paso();
    if (x === 'lab') { this.nav.ve('planeta'); const k = p.sitios.findIndex((s) => !s.e && !s.obra); if (k >= 0) this.nav.abreSitio(k); }
    else if (x === 'nave') { const q = this.nav.libreCercano(); if (q) this.nav.mapa(q); else this.nav.ve('galaxia'); }
    else if (x === 'colonia') { const v = p.misVuelos().find((y) => y.mision === 'colonia'), q = v?.a ?? this.nav.libreCercano(); if (q) this.nav.mapa(q); }
    else if (x === 'saber') this.nav.ve('saber');
    else {
      // Un planeta vecino al alcance; si no hay ninguno, el sitio libre que más acerca al vecino más próximo
      const cerca = p.planetas.filter((q) => q.de > 0).sort((a, b) => p.lejos(a) - p.lejos(b))[0], llega = Math.max(0, ...NAVES.filter((n) => p.naves[n.id]).map((n) => n.alcance));
      if (!cerca) return this.nav.ve('vecinos'); if (p.lejos(cerca) <= llega) return this.nav.mapa(cerca);
      const puente = p.planetas.filter((q) => q.de < 0 && !q.va && !q.reservado && p.lejos(q) <= llega).sort((a, b) => distancia(a, cerca) - distancia(b, cerca))[0]; this.nav.mapa(puente ?? cerca); this.nav.avisa(this.i.t('tu.puente', { n: p.jug[cerca.de].n }));
    }
  }
}
