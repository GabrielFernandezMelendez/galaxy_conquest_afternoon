import { Component, effect, inject, untracked } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { RECURSOS } from '../../dominio/catalogo';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { AsedioVista } from '../organismos/asedio';
import { BatallaVista } from '../organismos/batalla';
import { CharlaVista } from '../organismos/charla';
import { Encargos } from '../organismos/encargos';
import { Hud } from '../organismos/hud';
import { Flota, Liga, Vecinos } from '../organismos/menus';
import { Mano } from '../organismos/mano';
import { Panel } from '../organismos/panel';
import { SaberVista } from '../organismos/saber';
import { TarjetaEmbarque } from '../organismos/tarjeta-embarque';
import { Tutorial } from '../organismos/tutorial';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

@Component({ selector: 'gc-juego', imports: [AsedioVista, BatallaVista, CharlaVista, Encargos, Mano, FichaRecurso, Flota, Hud, Liga, Panel, SaberVista, TarjetaEmbarque, TPipe, Tutorial, Vecinos], template: `@if (nav.batalla()) { <gc-batalla /> } @else { @if (nav.vista() === 'planeta') { <gc-asedio /> } @if (!nav.cine()) { <gc-hud />
  @switch (nav.vista()) { @case ('flota') { <gc-flota /> } @case ('saber') { <gc-saber /> } @case ('vecinos') { <gc-vecinos /> } @case ('liga') { <gc-liga /> } @default { @if (nav.sitio() !== null || nav.planeta()) { <gc-panel /> } @else if ((!g.perfil().bienvenida || !g.perfil().titulado) && !nav.combate()) { @if (nav.charla() === null) { <gc-tutorial /> } } @else if (nav.vista() === 'planeta' && !nav.combate() && nav.charla() === null) { <gc-encargos /> } } }
  @if (nav.charla() !== null) { <gc-charla /> } @if (nav.guia() && !g.perfil().titulado) { <gc-mano /> }
  @if (nav.tarjeta()) { <gc-tarjeta /> }
  @if (g.regreso(); as r) { <div class="velo"><section class="vidrio" role="dialog"><h2>{{ 're.t' | t }}</h2><p>{{ 're.d' | t: { t: i.dura(r.minutos, 1) } }}</p><ul>@for (k of recursos; track k) { @if ((r.ganado[k] ?? 0) >= 1) { <li><gc-recurso [r]="k" [t]="36" /><b>+{{ i.num(r.ganado[k] ?? 0) }}</b></li> } }</ul><button type="button" class="go" (click)="g.regreso.set(null)">{{ 're.ok' | t }}</button></section></div> } } }`,
  styles: `.velo { position: fixed; inset: 0; z-index: 9; display: grid; place-items: center; padding: 20px; background: rgb(3 10 28 / 0.5); } .velo section { width: min(100%, 360px); padding: 24px; border-radius: 30px; display: grid; gap: 14px; text-align: center; } ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } li { display: flex; align-items: center; justify-content: center; gap: 9px; font: 600 20px var(--marca); }` })
export class JuegoPagina {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly recursos = RECURSOS;
  constructor() { effect(() => { this.g.p(); untracked(() => { const l = this.g.vaciaAvisos(); for (const n of l) this.nav.avisa(this.i.noticia(n)); if (l.length) this.g.sonido.suena(l.some((n) => /paso|encargo|colonia|conquista|trato|saber|victoria|defiendes|pacto|general|era|doctrina|segunda|chispa/.test(n.clave)) ? 'logro' : l.some((n) => n.clave === 'n.amenaza' || n.clave === 'n.combate.def') ? 'alarma' : 'aviso'); }); }); }
}
