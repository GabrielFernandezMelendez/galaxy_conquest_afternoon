import { Component, computed, effect, inject, OnDestroy, signal, untracked } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { CAZAS, IdCaza, MINUTOS_TALLER, PROTECCION } from '../../dominio/catalogo';
import { Batalla, cuantas, Escuadra, pelea, semilla } from '../../dominio/combate';
import type { Jugador, Sitio } from '../../dominio/partida';
import type { Funcion, Teatro } from '../../infraestructura/render/escena.js';
import { Cara } from '../atomos/cara';
import { Icono } from '../atomos/icono';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Proyecta una batalla ya decidida: el resultado sale del dominio y aquí se ve cómo pasó. */
@Component({ selector: 'gc-batalla', imports: [Cara, Icono, TPipe], template: `
  @if (d(); as x) { @if (!fin()) {
    <header>@for (l of x.lados; track l.bando) { <div class="vidrio lado" [class.b]="$index"><gc-cara [j]="l.j" /><div class="tx"><b>{{ (l.bando ? 'ba.defiende' : 'ba.ataca') | t: { n: l.j.id ? l.j.n : ('li.tu' | t), p: x.planeta } }}</b><span class="barra"><i [style.width.%]="aguante()[l.bando] * 100" [style.background]="l.j.col"></i></span><small>@for (c of cazas; track c.id) { @if (l.esc[c.id]) { <span [class.cero]="!(quedan()[l.bando][c.id] ?? 0)">{{ 'ca.' + c.id | t }} {{ quedan()[l.bando][c.id] ?? 0 }}</span> } }@if (l.bando && x.torres) { <span>{{ 'ba.torres' | t: { n: x.torres } }}</span> }</small></div></div> }</header>
    <footer><button type="button" class="vidrio sec" (click)="salta()"><gc-icono n="salta" />{{ 'ba.salta' | t }}</button></footer>
  } @else { <div class="velo"><section class="vidrio" role="dialog"><small>{{ 'ba.batalla' | t: { p: x.planeta } }}</small><h2>{{ x.titulo }}</h2><p>{{ x.texto }}</p>
    <dl>@if (x.bajas) { <div><dt>{{ 'ba.taller' | t }}</dt><dd>{{ x.bajas }}</dd></div> }@if (x.botin) { <div><dt>{{ x.botin }}</dt><dd>{{ i.num(x.b.botin) }} {{ 'ba.decada' | t }}</dd></div> }<div><dt>{{ 'ba.protege' | t }}</dt><dd>{{ 'ba.protege.d' | t: { p: x.planeta, t: i.dura(proteccion) } }}</dd></div></dl>
    @if (devuelve()) { <button type="button" class="go" (click)="cierra()">{{ 'ba.quedo' | t: { p: x.planeta } }}</button><button type="button" class="sec" (click)="entrega()">{{ 'ba.devuelve' | t: { n: x.rival.n } }}</button><small>{{ 'ba.devuelve.d' | t: { n: x.rival.n } }}</small> } @else { <button type="button" class="go" (click)="cierra()">{{ 'cerrar' | t }}</button> }<button type="button" class="enlace" (click)="repite()">{{ 'ba.repite' | t }}</button></section></div> } }`,
  styles: `:host { position: fixed; inset: 0; z-index: 7; pointer-events: none; } header { position: absolute; left: 12px; right: 12px; top: calc(12px + var(--arriba)); display: flex; justify-content: space-between; gap: 10px; } .lado { width: min(340px, 48%); display: grid; grid-template-columns: 44px 1fr; gap: 11px; align-items: center; padding: 10px 14px 10px 10px; border-radius: 24px; } .lado b { font: 600 16px/1.15 var(--marca); display: block; margin-bottom: 6px; } .lado .barra { height: 11px; } .lado .barra i { transition: width 0.25s; } .lado small { display: flex; flex-wrap: wrap; gap: 2px 10px; margin-top: 6px; } .cero { opacity: 0.45; text-decoration: line-through; }
  footer { position: absolute; left: 0; right: 0; bottom: calc(18px + var(--abajo)); display: grid; place-items: center; } footer .sec { pointer-events: auto; border-radius: 18px; } .velo { position: absolute; inset: 0; pointer-events: auto; display: grid; place-items: center; padding: 16px; background: rgb(3 10 28 / 0.35); } section { width: min(100%, 420px); padding: 24px; border-radius: 30px; display: grid; gap: 12px; } section > small { font-weight: 800; } dl { margin: 0; display: grid; gap: 8px; } dl div { background: var(--cristal-2); border-radius: 15px; padding: 9px 13px; } dt { font-size: 13px; color: var(--tinta-2); } dd { margin: 0; font: 600 16px/1.25 var(--marca); }
  @media (max-width: 760px) { header { left: 8px; right: 8px; top: calc(8px + var(--arriba)); gap: 6px; } .lado { width: 50%; grid-template-columns: 1fr; padding: 9px 11px; } .lado gc-cara { display: none; } .lado b { font-size: 14px; min-height: 32px; } }` })
export class BatallaVista implements OnDestroy {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly cazas = CAZAS; protected readonly proteccion = PROTECCION;
  protected readonly fin = signal(false); protected readonly aguante = signal<[number, number]>([1, 1]); protected readonly quedan = signal<[Escuadra, Escuadra]>([{}, {}]); private f: Funcion | null = null; private reloj = 0; private de: Batalla | null = null; private viva = true;
  protected readonly d = computed(() => {
    const b = this.nav.batalla(), p = this.g.partida(); if (!b || !p) return null; const de = p.jug.find((j) => j.plaza === b.de) as Jugador, contra = p.jug.find((j) => j.plaza === b.contra) as Jugador, r = pelea(b), pl = p.planetas[b.planeta], mio: 0 | 1 = de.id === 0 ? 0 : 1, mia = !de.id || !contra.id, gano = r.gana === mio, rival = mio ? de : contra;
    const lista = (e: Escuadra) => CAZAS.filter((c) => e[c.id]).map((c) => `${e[c.id as IdCaza]} ${this.i.t('ca.' + c.id)}`).join(', '), t = (k: string) => this.i.t(k, { p: pl.n, n: rival.n, v: Math.round((r.aguante.at(-1)?.[mio] ?? 0) * 100) });
    const caso = !mia ? (r.gana ? 'aguanta' : 'cae') : mio ? (gano ? 'defiendo' : 'pierdo') : gano ? 'gano' : 'nogano', torres = b.torres.l + b.torres.m + b.torres.e;
    return { b, r, pl, mio, planeta: pl.n, rival, torres, lados: [{ bando: 1, j: contra, esc: b.def }, { bando: 0, j: de, esc: b.atq }], titulo: mia ? t(`ba.${caso}.t`) : this.i.t(`ba.${caso}.t`, { p: pl.n, n: contra.n, v: 0 }), texto: mia ? t(`ba.${caso}${pl.natal && !r.gana ? '.natal' : contra.id || !de.bot ? '' : ''}`) : this.i.t(`ba.${caso}`, { p: pl.n, n: contra.n, v: 0 }), bajas: mia && cuantas(r.bajas[mio]) ? `${lista(r.bajas[mio])}. ${this.i.t('ba.taller.d', { t: this.i.dura(MINUTOS_TALLER) })}` : '', botin: mia && !r.gana && b.botin ? this.i.t(mio ? 'ba.pierdes' : 'ba.llevas') : '' };
  });
  protected readonly devuelve = computed(() => { const x = this.d(), p = this.g.p(); return !!x && x.mio === 0 && !x.r.gana && !x.pl.natal && x.pl.de === 0 && p.t - x.b.t < PROTECCION; });
  constructor() { effect(() => { const b = this.nav.batalla(), e = this.nav.escena(); if (!e || !b) return; untracked(() => { if (this.de !== b) { this.de = b; void this.monta(); } }); }); }
  ngOnDestroy(): void { this.viva = false; clearInterval(this.reloj); this.f?.acaba(); }
  private async monta(): Promise<void> {
    const x = this.d(), e = this.nav.escena(); if (!x || !e) return; this.fin.set(false); this.aguante.set([1, 1]); this.quedan.set([x.b.atq, x.b.def]); const p = this.g.p(), s = (q: Sitio['e'], nv: number): Sitio => ({ e: nv ? q : null, nv }), t = x.b.torres;
    // En un planeta mío se ve lo que hay construido; en uno ajeno, sus torres entre un par de casas
    const teatro: Teatro = { tipo: x.pl.tipo, id: x.pl === p.natal ? 0 : x.pl.id, parcelas: x.pl.de === 0 && x.mio ? p.sitiosDe(x.pl) : [s('hogar', x.pl.natal ? 3 : 2), s('laser', Math.min(5, t.l)), s('misiles', Math.min(5, t.m)), s('escudo', Math.min(5, t.e)), s('huerto', 2), s('mina', 1)] };
    const col = (j: Jugador, otro: Jugador) => (j.id && j.col === otro.col ? '#8f7ae0' : j.col), [def, atq] = x.lados.map((l) => l.j), f = await e.pelea({ guion: { atq: x.b.atq, def: x.b.def, torres: t, fin: x.r }, mio: x.mio, colores: [col(atq, def), col(def, atq)], semilla: semilla(x.b.id), teatro }); if (!f) return; if (!this.viva) { f.acaba(); return; }
    this.f = f; this.g.sonido.suena('alarma'); let antes = x.r.caidas.length; clearInterval(this.reloj); this.reloj = window.setInterval(() => { this.aguante.set(f.aguante()); const q = f.quedan(); this.quedan.set(q); const n = cuantas(q[0]) + cuantas(q[1]); if (n < antes) this.g.sonido.suena('boom'); antes = n; if (f.t >= f.dura - 0.05) this.acaba(); }, 160);
  }
  private acaba(): void { clearInterval(this.reloj); this.fin.set(true); const x = this.d(); this.g.sonido.suena(x && x.r.gana === x.mio ? 'logro' : 'no'); }
  protected salta(): void { this.f?.pon(this.f.dura); this.f?.para(true); this.acaba(); }
  protected repite(): void { void this.monta(); }
  protected cierra(): void { this.nav.batalla.set(null); }
  protected entrega(): void { const x = this.d(); if (x) this.g.p().devuelve(x.pl, x.rival.plaza); this.g.refresca(); this.cierra(); }
}
