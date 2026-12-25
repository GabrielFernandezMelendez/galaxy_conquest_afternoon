import { Component, computed, inject, input, output } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { CAZAS, IdCaza, MINUTOS_TALLER, PROTECCION } from '../../dominio/catalogo';
import { Batalla, cuantas, Desenlace, Escuadra } from '../../dominio/combate';
import type { Planeta } from '../../dominio/galaxia';
import type { Jugador, Partida } from '../../dominio/partida';
import type { Lado } from '../moleculas/bandos';
import { Idioma, TPipe } from '../idiomas/idioma';

export interface Relato { b: Batalla; r: Desenlace; pl: Planeta; /** Mi bando; quien mira de fuera ve como si defendiera. */ mio: 0 | 1; mia: boolean; rival: Jugador; torres: number; lados: Lado[]; colores: [string, string] }
/** Reúne lo que hace falta para enseñar una batalla: quién es quién, de qué color y cómo acaba. */
export function relata(b: Batalla, p: Partida): Relato {
  const de = p.jug.find((j) => j.plaza === b.de) as Jugador, contra = p.jug.find((j) => j.plaza === b.contra) as Jugador, mio: 0 | 1 = de.id === 0 ? 0 : 1, ajuste = (j: Jugador, otro: Jugador) => (j.id && j.col === otro.col ? '#8f7ae0' : j.col);
  return { b, r: p.acta(b).r, pl: p.planetas[b.planeta], mio, mia: !de.id || !contra.id, rival: mio ? de : contra, torres: b.torres.l + b.torres.m + b.torres.e, lados: [{ bando: 1, j: contra, esc: b.def }, { bando: 0, j: de, esc: b.atq }], colores: [ajuste(de, contra), ajuste(contra, de)] };
}
/** Cómo ha acabado una batalla y qué ha cambiado. */
@Component({ selector: 'gc-desenlace', imports: [TPipe], template: `@if (d(); as x) { <section class="vidrio" role="dialog"><small>{{ 'ba.batalla' | t: { p: x.pl.n } }}</small><h2>{{ x.titulo }}</h2><p>{{ x.texto }}</p>
    <dl>@if (x.bajas) { <div [class.malo]="x.perdido"><dt>{{ (x.perdido ? 'ba.perdidas' : 'ba.taller') | t }}</dt><dd>{{ x.bajas }}</dd></div> }@if (x.botin) { <div><dt>{{ x.botin }}</dt><dd>{{ i.num(x.b.botin) }} {{ 'ba.decada' | t }}</dd></div> }<div><dt>{{ 'ba.protege' | t }}</dt><dd>{{ 'ba.protege.d' | t: { p: x.pl.n, t: i.dura(proteccion) } }}</dd></div></dl>
    @if (devuelve()) { <button type="button" class="go" (click)="cierra.emit()">{{ 'ba.quedo' | t: { p: x.pl.n } }}</button><button type="button" class="sec" (click)="entrega()">{{ 'ba.devuelve' | t: { n: x.rival.n } }}</button><small>{{ 'ba.devuelve.d' | t: { n: x.rival.n } }}</small> } @else { <button type="button" class="go" data-g="cierra-batalla" (click)="cierra.emit()">{{ 'cerrar' | t }}</button> }<button type="button" class="enlace" (click)="repite.emit()">{{ 'ba.repite' | t }}</button></section> }`,
  styles: `:host { position: absolute; inset: 0; pointer-events: auto; display: grid; place-items: center; padding: 16px; background: rgb(3 10 28 / 0.35); } section { width: min(100%, 420px); max-height: 100%; overflow: auto; padding: 24px; border-radius: 30px; display: grid; gap: 12px; } section > small { font-weight: 800; } dl { margin: 0; display: grid; gap: 8px; } dl div { background: var(--cristal-2); border-radius: 15px; padding: 9px 13px; } .malo { background: rgb(255 125 92 / 0.2); } dt { font-size: 13px; color: var(--tinta-2); } dd { margin: 0; font: 600 16px/1.25 var(--marca); }` })
export class DesenlaceVista {
  readonly b = input.required<Batalla>(); readonly cierra = output(); readonly repite = output(); private readonly g = inject(Juego); protected readonly i = inject(Idioma); protected readonly proteccion = PROTECCION;
  protected readonly d = computed(() => {
    const x = relata(this.b(), this.g.p()), { b, r, mio, mia, pl, rival } = x, contra = x.lados[0].j, gano = r.gana === mio, perdido = mia && r.sinRetorno && !gano && cuantas(mio ? b.def : b.atq) > 0, v = Math.round((r.aguante.at(-1)?.[mio] ?? 0) * 100), datos = { p: pl.n, n: mia ? rival.n : contra.n, v: mia ? v : 0 };
    const lista = (e: Escuadra) => CAZAS.filter((c) => e[c.id]).map((c) => `${e[c.id as IdCaza]} ${this.i.t('ca.' + c.id)}`).join(', '), caso = !mia ? (r.gana ? 'aguanta' : 'cae') : mio ? (gano ? 'defiendo' : 'pierdo') : gano ? 'gano' : 'nogano';
    return { ...x, perdido, titulo: this.i.t(caso === 'gano' && pl.natal ? 'ba.gano.natal.t' : `ba.${caso}.t`, datos), texto: this.i.t(perdido ? `ba.${caso}.sr` : `ba.${caso}${mia && pl.natal && !r.gana ? '.natal' : ''}`, datos), bajas: mia && cuantas(r.bajas[mio]) ? `${lista(r.bajas[mio])}. ${this.i.t(perdido ? 'ba.perdidas.d' : 'ba.taller.d', { t: this.i.dura(MINUTOS_TALLER) })}` : '', botin: mia && !r.gana && b.botin ? this.i.t(mio ? 'ba.pierdes' : 'ba.llevas') : '' };
  });
  protected readonly devuelve = computed(() => { const x = this.d(), p = this.g.p(); return x.mia && x.mio === 0 && !x.r.gana && !x.pl.natal && x.pl.de === 0 && p.t - x.b.t < PROTECCION; });
  protected entrega(): void { const x = this.d(); this.g.p().devuelve(x.pl, x.rival.plaza); this.g.refresca(); this.cierra.emit(); }
}
