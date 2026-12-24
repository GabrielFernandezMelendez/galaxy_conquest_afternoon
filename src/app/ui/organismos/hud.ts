import { Component, computed, inject } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { RECURSOS } from '../../dominio/catalogo';
import { retratos } from '../../infraestructura/render/escena.js';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Icono } from '../atomos/icono';
import { Orbita } from '../atomos/orbita';
import { Navegacion, Vista } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

const MENU: { v: Vista; i: string }[] = [{ v: 'planeta', i: 'planeta' }, { v: 'galaxia', i: 'galaxia' }, { v: 'flota', i: 'flota' }, { v: 'saber', i: 'constelacion' }, { v: 'vecinos', i: 'vecinos' }, { v: 'liga', i: 'liga' }];
/** Barra de recursos, incursiones, noticias, menú principal y botones de cámara. */
@Component({ selector: 'gc-hud', imports: [FichaRecurso, Icono, Orbita, TPipe], template: `
  <header><div class="vidrio res">@for (r of recursos; track r) { <div [title]="'r.' + r | t"><gc-recurso [r]="r" /><span><b>{{ i.num(g.p().res[r]) }}</b><small>+{{ i.cada(ritmo()[r]) }}/{{ 'min' | t }}</small></span></div> }</div>
    <button type="button" class="vidrio dia" (click)="nav.va('ajustes')" [attr.aria-label]="'ini.ajustes' | t"><span><small>{{ (g.p().universo.ritmo > 1 ? 'hud.solo' : 'hud.dia') | t: { dia: g.p().dia, hora: hora() } }}</small><b>{{ i.pct(g.p().dominio()) }}</b></span><gc-icono n="ajustes" [t]="22" /></button></header>
  @if (mapa()) {
    <section class="ran">@for (v of ranuras(); track $index) { @if (v) { <button type="button" class="vidrio" (click)="nav.mapa(v.a)"><gc-orbita [v]="(g.p().t - v.sale) / (v.llega - v.sale)"><img [src]="fotos()[v.nave.id]" alt="" /></gc-orbita><span><b>{{ (v.vuelta ? 'ran.vuelve' : 'ran.va') | t: { n: v.a.n } }}</b><small>{{ i.dura(v.llega - g.p().t) }}</small></span></button> } @else { <button type="button" class="vidrio no" (click)="nav.ve('galaxia')"><gc-orbita [v]="0"><gc-icono n="mas" /></gc-orbita><span><b>{{ 'ran.libre' | t }}</b><small>{{ 'ran.elige' | t }}</small></span></button> } }</section>
    <div class="lupa"><button type="button" class="vidrio redondo" (click)="nav.escena()?.zoom(0.8)" [attr.aria-label]="'acercar' | t"><gc-icono n="mas" /></button><button type="button" class="vidrio redondo" (click)="nav.escena()?.zoom(1.25)" [attr.aria-label]="'alejar' | t"><gc-icono n="menos" /></button><button type="button" class="vidrio redondo" (click)="centra()" [attr.aria-label]="'centrar' | t"><gc-icono n="hogar" /></button>@if (nav.vista() === 'planeta') { <button type="button" class="vidrio redondo" (click)="pasea()" [attr.aria-label]="'si.vecino' | t"><gc-icono n="pasos" /></button> }</div>
    @if (g.p().pasos.size > 4) { <section class="cron" [class.oculto]="nav.planeta() || nav.sitio() !== null">@for (n of g.p().cronica.slice(0, 4); track n) { <p [class.k]="n.propia">{{ i.noticia(n) }}</p> }</section> }
  }
  <nav class="vidrio">@for (m of menu; track m.v) { <button type="button" (click)="nav.ve(m.v)" [attr.aria-current]="nav.vista() === m.v ? 'page' : null"><gc-icono [n]="m.i" [t]="24" /><span>{{ 'nav.' + m.v | t }}</span>@if (m.v === 'vecinos' && avisos()) { <em>{{ avisos() }}</em> }</button> }</nav>`,
  styles: `
  header { position: fixed; left: 12px; right: 12px; top: calc(12px + var(--arriba)); display: flex; justify-content: space-between; gap: 8px; pointer-events: none; z-index: 4; } header > * { pointer-events: auto; border-radius: 22px; }
  .res { display: flex; padding: 5px 6px; } .res div { display: flex; align-items: center; gap: 8px; padding: 4px 12px 4px 7px; } .res b { display: block; font: 600 18px/1.1 var(--marca); font-variant-numeric: tabular-nums; } .res small, .dia small { display: block; line-height: 1.15; white-space: nowrap; }
  .dia { display: flex; align-items: center; gap: 12px; padding: 7px 14px 7px 16px; text-align: right; } .dia b { font: 600 18px/1.1 var(--marca); }
  .ran { position: fixed; left: 12px; top: calc(82px + var(--arriba)); width: 232px; display: grid; gap: 7px; } .ran button { display: grid; grid-template-columns: 56px 1fr; align-items: center; gap: 10px; padding: 6px 12px 6px 7px; border-radius: 34px; text-align: left; width: 100%; } .ran img { width: 50px; } .ran b { display: block; font: 600 15px/1.2 var(--marca); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .ran gc-orbita { width: 48px; height: 48px; } .ran .no { --cristal: rgb(9 24 56 / 0.4); }
  .lupa { position: fixed; right: 12px; bottom: calc(98px + var(--abajo)); display: grid; gap: 7px; } .lupa .redondo { border-radius: 50%; }
  .cron { position: fixed; left: 14px; bottom: calc(98px + var(--abajo)); width: 290px; font-size: 14px; line-height: 1.3; text-shadow: 0 1px 4px #04101a, 0 0 10px #04101a; pointer-events: none; } .cron p { padding: 3px 0; } .cron .k { color: var(--manteca); } .cron p:nth-child(n + 3) { opacity: 0.6; }
  nav { position: fixed; left: 50%; bottom: calc(12px + var(--abajo)); translate: -50% 0; display: flex; gap: 2px; padding: 6px; border-radius: 28px; z-index: 5; } nav button { position: relative; display: grid; justify-items: center; gap: 1px; min-width: 78px; padding: 8px 10px 6px; border-radius: 22px; font: 500 14px/1.2 var(--marca); color: var(--tinta-2); }
  nav button[aria-current] { color: var(--tinta); background: rgb(116 228 245 / 0.16); box-shadow: inset 0 0 0 1.5px rgb(116 228 245 / 0.7); } nav button[aria-current]::after { content: ''; position: absolute; top: -4px; right: 16px; width: 11px; height: 11px; border-radius: 50%; background: var(--coral); box-shadow: 0 0 12px var(--coral); } nav em { position: absolute; top: 2px; left: 54%; min-width: 20px; height: 20px; border-radius: 10px; background: var(--coral); color: var(--brasa); font: 600 13px/20px var(--marca); }
  @media (max-width: 1000px) { .res small { display: none; } nav button { min-width: 62px; } }
  @media (max-width: 760px) { header { left: 8px; right: 8px; top: calc(8px + var(--arriba)); gap: 6px; } .res { flex: 1; justify-content: space-between; padding: 6px 4px; } .res div { padding: 2px 4px; gap: 4px; } .res gc-recurso { --t: 24px !important; } .res b { font-size: 15px; } .dia { padding: 6px 11px; gap: 7px; } .dia small { display: none; } .dia b { font-size: 15px; }
    .ran { left: 8px; right: 8px; top: calc(62px + var(--arriba)); width: auto; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; } .ran button { grid-template-columns: 38px 1fr; gap: 6px; padding: 5px 8px 5px 5px; } .ran gc-orbita { width: 36px; height: 36px; } .ran img { width: 34px; } .ran b { font-size: 13px; } .ran .no { grid-template-columns: 1fr; justify-items: center; } .ran .no span { display: none; }
    .lupa { right: 8px; bottom: calc(90px + var(--abajo)); } .cron { bottom: calc(92px + var(--abajo)); right: 66px; width: auto; } .cron p:nth-child(n + 3), .cron.oculto { display: none; } nav { left: 8px; right: 8px; translate: none; bottom: calc(8px + var(--abajo)); padding: 5px; } nav button { flex: 1; min-width: 0; padding: 7px 0 5px; font-size: 13px; } nav button[aria-current]::after { right: 8px; } }` })
export class Hud {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly recursos = RECURSOS; protected readonly menu = MENU;
  protected readonly mapa = computed(() => this.nav.vista() === 'planeta' || this.nav.vista() === 'galaxia');
  protected readonly fotos = computed(() => { const e = this.nav.escena(); return e ? retratos(e.nave) : ({} as Record<string, string>); });
  protected readonly ritmo = computed(() => { const p = this.g.p(), r = p.ritmo(), k = p.universo.ritmo; return { cosecha: r.cosecha * k, cristal: r.cristal * k, saber: r.saber * k, influencia: r.influencia * k }; });
  protected readonly hora = computed(() => { const h = this.g.p().hora; return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; });
  protected readonly ranuras = computed(() => { const v = this.g.p().misVuelos(); return [v[0], v[1], v[2]]; });
  protected readonly avisos = computed(() => this.g.p().ofertas.length + this.g.p().tratosRecibidos().length);
  protected centra(): void { const e = this.nav.escena(); if (!e) return; if (this.nav.vista() === 'galaxia') { e.ve(this.g.p().natal); e.vista.D = 11; } else Object.assign(e.vista, { yaw: 0.12, pit: 0.3, d: 4.1, sigue: null }); }
  protected pasea(): void { const e = this.nav.escena(); if (!e) return; const l = e.vp.gente.filter((o) => o.p), a = l.indexOf(e.vista.sigue as { p: unknown }); e.vista.sigue = l[(a + 1 + (a < 0 ? 4 : 0)) % l.length]; e.vista.d = Math.min(e.vista.d, 1.17); }
}
