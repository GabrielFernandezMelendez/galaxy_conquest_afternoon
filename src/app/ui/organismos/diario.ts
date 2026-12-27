import { Component, computed, inject } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { HORAS_AUSENTE, RECURSOS } from '../../dominio/catalogo';
import { Batalla, fuerza, fuerzaTorres } from '../../dominio/combate';
import type { Jugador, Noticia } from '../../dominio/partida';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Icono } from '../atomos/icono';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Qué sale en el diario, con qué icono y de qué color. Lo que no está aquí no se cuenta. */
const HECHOS: Readonly<Record<string, [icono: string, color: string]>> = {
  'n.obra': ['casco', 'v'], 'n.mejora': ['casco', 'v'], 'n.saber': ['constelacion', 'm'], 'n.colonia': ['planeta', 'v'], 'n.tarde': ['planeta', 'm'], 'n.nave': ['flota', 'c'], 'n.caza': ['flota', 'c'], 'n.taller': ['flota', 'c'], 'n.visita': ['charla', 'c'], 'n.llegada': ['charla', 'c'], 'n.vete': ['charla', 'r'], 'n.atacada': ['laser', 'r'], 'n.aterriza': ['charla', 'c'], 'n.pide': ['pacto', 'm'], 'n.pidealianza': ['pacto', 'm'], 'n.pacto': ['pacto', 'm'], 'n.general': ['pacto', 'm'], 'n.trato': ['pacto', 'm'], 'n.propone': ['pacto', 'm'], 'n.influencia': ['embajada', 'c'], 'n.conquista': ['embajada', 'v'], 'n.perdida': ['embajada', 'r'],
  'n.victoria': ['ver', 'v'], 'n.saqueo': ['ver', 'v'], 'n.derrota': ['ver', 'r'], 'n.arrasada': ['ver', 'r'], 'n.defiendes': ['escudo', 'v'], 'n.saqueado': ['laser', 'r'], 'n.desiste': ['escudo', 'c'], 'n.nada': ['flota', 'c'], 'n.devuelta': ['pacto', 'm'], 'n.recuperas': ['planeta', 'v'], 'n.nuevo': ['vecinos', 'c'], 'n.invitado': ['regalo', 'm'], 'n.regalo': ['regalo', 'm'], 'n.expe.vuelve': ['cohete', 'm'], 'n.expe.suceso': ['cohete', 'c'], 'n.ruta.fin': ['ruta', 'r'], 'n.cambio.pide': ['cambia', 'm'], 'n.cambio.si': ['cambia', 'v'], 'n.cambio.no': ['cambia', 'c'], 'n.cambio.caduca': ['cambia', 'c'], 'n.cambio.llega': ['ruta', 'v'], 'n.cambio.recibe': ['ruta', 'v'], 'n.encargo': ['regalo', 'm'], 'n.reliquia': ['reliquia', 'v'], 'n.reliquia.pierde': ['reliquia', 'r'], 'n.reliquia.tarde': ['reliquia', 'r'], 'n.reliquia.aliado': ['reliquia', 'v'], 'n.fase': ['reliquia', 'm'], 'n.senales': ['reliquia', 'm'], 'n.era.2': ['corona', 'm'], 'n.era.3': ['corona', 'm'], 'n.era.4': ['corona', 'm'],
};
const CABEN = 7;
interface Linea { t: number; i: string; c: string; txt: string; d: string; visita?: { j: Jugador; id: string }; batalla?: Batalla }

/** Lo que ha pasado con el juego cerrado: primero lo urgente y luego el resto, de lo último a lo primero. Se puede actuar desde aquí. */
@Component({ selector: 'gc-diario', imports: [FichaRecurso, Icono, TPipe], template: `@if (g.regreso(); as r) { <section class="vidrio encima" role="dialog"><header><h2>{{ 'di.t' | t }}</h2><p>{{ 'di.d' | t: { t: i.dura(r.minutos, 1) } }}@if (r.minutos > tope) { {{ 'di.tope' | t: { n: tope / 60 } }} }</p></header>
  <div class="gana">@for (k of recursos; track k) { <div><gc-recurso [r]="k" [t]="28" /><b>+{{ i.num(r.ganado[k] ?? 0) }}</b></div> }</div>
  @if (urge(); as u) { <div class="urge"><gc-icono n="laser" [t]="26" /><div><b>{{ u.txt }}</b><small>{{ u.d }}</small></div><div class="bt"><button type="button" class="sec" (click)="sal(); nav.habla(u.j.plaza)">{{ 'di.habla' | t: { n: u.j.n } }}</button><button type="button" class="go s" (click)="ve(u.b, u.p)">{{ (u.b ? 'pl.vercombate' : 'di.defensas') | t }}</button></div></div> }
  <ol>@for (l of lineas(); track $index) { <li [class]="l.c"><i><gc-icono [n]="l.i" /></i><div><b>{{ l.txt }}</b><time>{{ i.cuando(l.t) }}</time>@if (l.d) { <small>{{ l.d }}</small> }
    @if (l.visita; as v) { <div class="bt"><button type="button" class="sec" (click)="recibe(v.j, v.id, 'vete')">{{ 'ch.vete' | t }}</button><button type="button" class="go s" (click)="recibe(v.j, v.id, 'acoge')">{{ 'ch.acoge' | t }}</button></div> } @if (l.batalla; as b) { <button type="button" class="sec" (click)="repite(b)">{{ 'di.repite' | t }}</button> }</div></li> } @empty { <li class="c"><i><gc-icono n="planeta" /></i><div><b>{{ 'di.nada' | t }}</b></div></li> }</ol>
  @if (sobran()) { <small class="mas">{{ 'di.mas' | t: { n: sobran() } }}</small> }<div class="pie"><button type="button" class="go" (click)="sal()">{{ (manana ? 'di.empieza' : 'di.sigue') | t }}</button></div></section> }`,
  styles: `:host { position: fixed; inset: 0; z-index: 9; display: grid; place-items: center; padding: calc(12px + var(--arriba)) 10px calc(10px + var(--abajo)); background: rgb(3 10 28 / 0.5); } section { width: min(100%, 440px); max-height: 100%; overflow: auto; padding: 20px 18px; border-radius: 30px; display: grid; gap: 14px; } header { display: grid; gap: 4px; } header p { color: var(--tinta-2); } .gana { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; } .gana div { display: grid; justify-items: center; gap: 3px; padding: 9px 4px; border-radius: 17px; background: var(--cristal-2); font: 600 16px var(--marca); }
  .urge { display: grid; grid-template-columns: 30px 1fr; gap: 4px 12px; align-items: center; padding: 14px; border-radius: 22px; background: rgb(122 34 24 / 0.72); box-shadow: inset 0 0 0 1.5px var(--coral); } .urge > gc-icono { color: #ffb3a0; } .urge b { font: 600 17px/1.2 var(--marca); display: block; } .urge small { color: #ffd2c6; } .urge .bt { grid-column: 1 / -1; margin-top: 8px; } .bt { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .bt .go { min-height: 46px; } .bt .sec { min-height: 46px; }
  ol { margin: 0; padding: 0; list-style: none; display: grid; } li { position: relative; display: grid; grid-template-columns: 40px 1fr; gap: 12px; padding-bottom: 14px; } li:not(:last-child)::before { content: ''; position: absolute; left: 19px; top: 40px; bottom: 0; width: 2px; background: var(--cristal-3); } li > i { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 0 0 2px currentColor; } .v > i { color: var(--menta); } .m > i { color: var(--manteca); } .c > i { color: var(--cian); } .r > i { color: #ffa08a; } li > div { display: grid; grid-template-columns: 1fr auto; gap: 2px 10px; align-content: center; min-height: 40px; } li b { font: 600 16px/1.25 var(--marca); } time { font: 500 14px/1.4 var(--marca); color: var(--tinta-2); } li small { grid-column: 1 / -1; } li .bt, li .sec:not(.bt *) { grid-column: 1 / -1; margin-top: 7px; }
  .mas { text-align: center; } .pie { position: sticky; bottom: -20px; margin: 0 -18px -20px; padding: 14px 18px 20px; background: linear-gradient(transparent, var(--macizo) 14px); }` })
export class Diario {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly recursos = RECURSOS; protected readonly tope = HORAS_AUSENTE * 60; protected readonly manana = new Date().getHours() >= 5 && new Date().getHours() < 12;
  /** Lo primero que hay que mirar: un combate en marcha contra mí o un ataque que viene. */
  protected readonly urge = computed(() => {
    const p = this.g.p(), b = p.combates.find((x) => x.contra === p.yo.plaza), v = p.amenazas()[0], j = b ? p.jug.find((x) => x.plaza === b.de) : v && p.jug[v.de]; if (!j) return null; const pl = b ? p.planetas[b.planeta] : v.a;
    return b ? { b, j, p: pl, txt: this.i.t('to.combate.def', { n: j.n, p: pl.n }), d: this.i.t('to.combate.d', { t: this.i.reloj(((p.finDe(b) - p.t) * 60) / p.universo.ritmo) }) } : { b: null, j, p: pl, txt: this.i.t('di.ataca', { n: j.n, t: this.i.dura(v.llega - p.t) }), d: v.espera && v.espera <= p.t ? this.i.t('di.espera') : this.i.t('di.viene', { p: pl.n, f: fuerza(v.escuadra ?? {}), d: fuerza(p.escuadraEnCasa()) + fuerzaTorres(p.torres(pl)) }) };
  });
  private readonly todas = computed<Linea[]>(() => {
    const r = this.g.regreso(), p = this.g.p(), l: Linea[] = []; if (!r) return l; const visitas = p.visitasEnEspera(), batallas = p.historial(); let cazas: { x: Linea; n: number } | null = null, libre = p.obras() < p.maxObras(), estudio = !p.estudio;
    for (const n of p.cronica) {
      if (n.t <= r.desde) break; const h = HECHOS[n.clave]; if (!h || (!n.propia && n.clave !== 'n.nuevo')) continue; const x: Linea = { t: n.t, i: h[0], c: h[1], txt: this.i.noticia(n), d: '' };
      // Varias naves de combate seguidas ocupan una sola línea
      if (n.clave === 'n.caza') { if (cazas) { cazas.n++; cazas.x.txt = this.i.t('di.cazas', { n: cazas.n }); continue; } cazas = { x, n: 1 }; }
      if ((n.clave === 'n.obra' || n.clave === 'n.mejora') && libre) { x.d = this.i.t('di.d.obra'); libre = false; } else if (n.clave === 'n.saber' && estudio) { x.d = this.i.t('di.d.saber'); estudio = false; } else if (n.clave === 'n.colonia') x.d = this.i.t('di.d.colonia'); else if (n.clave === 'n.encargo') x.d = this.i.t('di.d.encargo'); else if (n.clave === 'n.pacto') x.d = this.i.t('di.d.pacto.' + (n.p['mio'] ?? 1), { v: n.p['v'] });
      this.une(x, n, visitas, batallas); l.push(x);
    } return l;
  });
  protected readonly lineas = computed(() => { const l = this.todas(), pide = l.filter((x) => x.visita || x.batalla), otras = l.filter((x) => !pide.includes(x)).slice(0, Math.max(3, CABEN - pide.length)); return l.filter((x) => pide.includes(x) || otras.includes(x)); }); protected readonly sobran = computed(() => this.todas().length - this.lineas().length);
  private une(x: Linea, n: Noticia, visitas: { j: Jugador; id: string }[], batallas: Batalla[]): void { const v = n.clave === 'n.aterriza' && visitas.find((y) => y.id === n.p['id']); if (v) { x.visita = { j: v.j, id: v.id }; x.d = this.i.t('di.d.visita'); } const b = n.p['b'] && batallas.find((y) => y.id === n.p['b']); if (b) x.batalla = b; }
  protected sal(): void { this.g.regreso.set(null); }
  protected ve(b: Batalla | null, p: Parameters<Navegacion['pisa']>[0]): void { this.sal(); if (b) this.nav.acude(b); else this.nav.pisa(p); }
  protected recibe(j: Jugador, id: string, k: 'acoge' | 'vete'): void { this.g.p().recibeVisita(j, id, k); this.g.sonido.suena(k === 'acoge' ? 'logro' : 'toque'); this.g.refresca(); }
  protected repite(b: Batalla): void { this.sal(); const p = this.g.p(); p.porVer = p.porVer.filter((x) => x.id !== b.id); this.nav.ve('planeta'); this.nav.batalla.set(b); }
}
