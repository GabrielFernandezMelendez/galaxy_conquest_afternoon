import { Component, effect, inject, untracked } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { AsedioVista } from '../organismos/asedio';
import { BatallaVista } from '../organismos/batalla';
import { CharlaVista } from '../organismos/charla';
import { Diario } from '../organismos/diario';
import { Encargos } from '../organismos/encargos';
import { ExpedicionVista } from '../organismos/expediciones';
import { FaroVista } from '../organismos/faro';
import { Hud } from '../organismos/hud';
import { LlegadaVista } from '../organismos/llegada';
import { Flota, Liga, Vecinos } from '../organismos/menus';
import { Mano } from '../organismos/mano';
import { Panel } from '../organismos/panel';
import { PrimerosPasos } from '../organismos/primeros-pasos';
import { SaberVista } from '../organismos/saber';
import { Bitacora } from '../organismos/bitacora';
import { Registro } from '../organismos/registro';
import { Reliquias } from '../organismos/reliquias';
import { TarjetaEmbarque } from '../organismos/tarjeta-embarque';
import { Guia } from '../guia/guia';
import { Navegacion } from '../navegacion';
import { Idioma } from '../idiomas/idioma';

@Component({ selector: 'gc-juego', imports: [AsedioVista, BatallaVista, Bitacora, CharlaVista, Diario, Encargos, ExpedicionVista, FaroVista, Flota, Mano, Hud, Liga, LlegadaVista, Panel, PrimerosPasos, Registro, Reliquias, SaberVista, TarjetaEmbarque, Vecinos], template: `@if (nav.batalla()) { <gc-batalla /> } @else { @if (nav.vista() === 'planeta') { <gc-asedio /> } @if (!nav.cine()) { <gc-hud />
  @switch (nav.vista()) { @case ('flota') { <gc-flota /> } @case ('saber') { <gc-saber /> } @case ('vecinos') { <gc-vecinos /> } @case ('liga') { <gc-liga /> } @default { @if (nav.sitio() !== null || nav.planeta()) { <gc-panel /> } @else if (g.p().guia && !nav.combate()) { @if (nav.charla() === null) { <gc-pasos /> } } @else if ((!g.practica() || guia.capitulo()?.id === 'dia') && nav.vista() === 'planeta' && !nav.combate() && nav.charla() === null) { <gc-encargos /> } } }
  @if (nav.charla() !== null) { <gc-charla /> } @if (nav.guia() && g.p().guia) { <gc-mano /> }
  @if (nav.vista() === 'galaxia' && !nav.planeta() && !g.practica() && nav.charla() === null) { <gc-bitacora /> } @if (nav.registro()) { @defer (on immediate) { <gc-registro /> } }
  @if (nav.reliquia()) { @defer (on immediate) { <gc-reliquias /> } }
  @if (g.p().bienvenida) { @defer (on immediate) { <gc-llegada /> } }
  @if (nav.faro()) { @defer (on immediate) { <gc-faro /> } }
  @if (nav.expedicion()) { <gc-expedicion /> }
  @if (nav.tarjeta()) { <gc-tarjeta /> }
  @if (g.regreso()) { <gc-diario /> } } }` })
export class JuegoPagina {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly guia = inject(Guia); private readonly i = inject(Idioma);
  constructor() { effect(() => { const p = this.g.p(); if (p?.terminada && !p.vistoFinal && !this.g.practica() && !this.g.regreso()) untracked(() => { p.vistoFinal = true; this.nav.ve('galaxia'); this.nav.faro.set('final'); }); }); effect(() => { this.g.p(); untracked(() => { const l = this.g.vaciaAvisos(); if (this.g.regreso() || this.g.practica()) return; for (const n of l) this.nav.avisa(this.i.noticia(n)); if (l.length) this.g.sonido.suena(l.some((n) => /paso|encargo|colonia|conquista|trato|saber|victoria|defiendes|pacto|general|era|doctrina|segunda|chispa|reliquia$|senales|n\.fase|faro|n\.piso/.test(n.clave)) ? 'logro' : l.some((n) => n.clave === 'n.amenaza' || n.clave === 'n.combate.def') ? 'alarma' : 'aviso'); }); }); }
}
