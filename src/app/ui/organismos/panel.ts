import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { DEFENSAS, Edificio, MAX_OBRAS, MINUTOS_OBRA, NAVES, Nave, NIVEL_MAX, Oficio, OFICIOS, PRODUCCION, PRODUCE, RINDE_COLONIA, TIPOS, TORRES } from '../../dominio/catalogo';
import { cuantas, Escuadra, fuerza, fuerzaTorres, plazas, pronostico } from '../../dominio/combate';
import type { Mision } from '../../dominio/partida';
import { retratos } from '../../infraestructura/render/escena.js';
import { Icono } from '../atomos/icono';
import { CosteVista } from '../moleculas/coste';
import { EscuadraVista } from '../moleculas/escuadra';
import { Selector } from '../moleculas/selector';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Ficha lateral de lo que se ha tocado: una parcela del planeta o un planeta del mapa. */
@Component({ selector: 'gc-panel', imports: [CosteVista, EscuadraVista, Icono, Selector, TPipe], template: `
  <aside class="vidrio"><button type="button" class="redondo x" (click)="nav.cierra()" [attr.aria-label]="'cerrar' | t"><gc-icono n="x" /></button>
  @if (sitio(); as s) {
    @if (s.obra; as o) { <h2>{{ 'ed.' + o.e | t }}</h2><p>{{ (s.nv ? 'ob.mejora' : 'ob.nueva') | t: { n: s.nv + 1 } }}</p><div><small>{{ 'ob.queda' | t: { t: i.dura(o.fin - g.p().t) } }}</small><span class="barra"><i [style.width.%]="((g.p().t - o.ini) / (o.fin - o.ini)) * 100"></i></span></div> }
    @else if (s.e; as e) { <h2>{{ 'ed.' + e | t }}</h2><p>{{ 'ed.' + e + '.d' | t }}</p><div class="rejilla2"><div class="dato"><small>{{ 'si.nivel' | t }}</small><b>{{ 'si.nivelde' | t: { n: s.nv } }}</b></div><div class="dato"><small>{{ 'si.cada' | t }}</small><b>{{ da(e) }}</b></div></div>
      @if (s.nv < max) { <gc-coste [c]="g.p().costeEdificio(e, s.nv)" /><div class="pie"><button type="button" class="go" data-g="mejora" [disabled]="!!g.p().pegaObra(k(), e)" (click)="construye(e)">{{ (g.p().pegaObra(k(), e) === 'pega.obras' ? 'pega.obras' : 'si.mejora') | t: { n: s.nv + 1 } }} · {{ tarda(s.nv) }}</button></div> } @else { <p>{{ 'si.max' | t }}</p> }
      @if (e === 'hangar') { <button type="button" class="sec" (click)="nav.ve('flota')">{{ 'fl.aescuadra' | t }}</button> }
    } @else { <h2>{{ 'si.libre' | t }}</h2><p>{{ (g.p().obras() >= maxObras ? 'pega.obras' : 'si.que') | t: { n: g.p().mundo.n } }}</p><gc-selector [ops]="clases()" [v]="clase()" (vChange)="clase.set($event)" />@if (clase() === 'def' || g.p().mundo !== g.p().natal) { <small>{{ 'si.' + clase() + '.d' | t }}</small> }<small>{{ 'ob.tarda' | t: { t: tarda(0) } }}</small><div class="pila s">@for (e of clase() === 'def' ? defensas : produccion; track e) { <button type="button" class="opcion ed" [attr.data-g]="e === 'lab' || e === 'laser' ? 'ed-' + e : 'opcion'" [disabled]="!!g.p().pegaObra(k(), e)" (click)="construye(e)"><span class="ic"><gc-icono [n]="e" [t]="22" /></span><span><b>{{ 'ed.' + e | t }}</b><small>{{ da(e) }}</small><gc-coste [c]="g.p().costeEdificio(e, 0)" /></span></button> }</div> }
  } @else if (pl(); as q) {
    <h2>{{ q.p.n }}</h2><p>{{ q.quien }}</p><div class="rejilla2"><div class="dato"><small>{{ 'pl.tipo' | t }}</small><b>{{ 'ti.' + q.p.tipo | t }}</b></div><div class="dato"><small>{{ (q.p.esp ? 'pl.oficio' : 'pl.bien') | t }}</small><b>{{ (q.p.natal ? 'pl.capital' : 'of.' + (q.p.esp ?? tipos[q.p.tipo])) | t }}</b></div></div>
    @if (q.p.inf; as f) { <div><small>{{ 'pl.influencia' | t: { v: f.v } }}</small><span class="barra"><i [style.width.%]="f.v"></i></span></div> }
    @if (q.mio) { <div class="dato"><small>{{ 'pl.defensa' | t }}</small><b>{{ 'pl.defensa.n' | t: { a: q.naves0, b: q.torres0 } }}</b></div><button type="button" class="go" data-g="entra" (click)="nav.pisa(q.p)">{{ 'pl.entrar' | t: { n: q.p.n } }}</button> @if (!q.p.natal && g.p().tec.has('c2')) { <h3>{{ 'pl.cambia' | t }}</h3><gc-selector [ops]="oficios()" [cols]="2" [v]="q.p.esp ?? ''" (vChange)="g.p().cambiaOficio(q.p, $any($event)); g.refresca()" /><small>{{ 'pl.cambia.d' | t }}</small> } }
    @else if (q.va) { <p>{{ 'pl.llega' | t: { t: i.dura(q.va.llega - g.p().t) } }}</p><span class="barra"><i [style.width.%]="((g.p().t - q.va.sale) / (q.va.llega - q.va.sale)) * 100"></i></span><button type="button" class="sec" (click)="g.p().retira(q.va.id); g.refresca()">{{ 'pl.media' | t }}</button> }
    @else if (!q.p.reservado) {
      @if (q.j) { @if (q.pacto; as x) { <p class="tira"><gc-icono n="pacto" />{{ 'pl.pacto' | t: { v: x.v } }}</p> } @else if (g.p().admite(q.p)) { <p class="tira"><gc-icono n="pacto" />{{ 'pl.admite' | t }}</p> } @if (q.j.rel || !q.j.bot) { <button type="button" class="sec" (click)="nav.habla(q.j.plaza)"><gc-icono n="charla" />{{ 'pl.habla' | t: { n: q.j.n } }}</button> }
        <h3>{{ 'pl.como' | t }}</h3><gc-selector [ops]="misiones()" [cols]="misiones().length" [v]="mision()" (vChange)="elige($any($event))" /><small>{{ 'mi.' + mision() + '.d' | t: { c: i.num(g.p().costeInfluencia()) } }}</small>
        @if (mision() === 'visita') { <input class="campo" maxlength="140" [attr.aria-label]="'pl.saludo' | t" [placeholder]="'pl.saludo' | t" [value]="saludo()" (input)="saludo.set($any($event.target).value)" /> }
        @if (mision() === 'asalto') { @if (g.p().pegaAsalto(q.p); as m) { <p class="error">{{ m | t }}@if (m === 'pega.protegido') { ({{ i.dura(g.p().protegido(q.p)) }}) }</p> }
          @if (!hay(q.casa)) { <p>{{ (g.p().plazasHangar() ? 'as.sinnaves' : 'as.sinhangar') | t }}</p><button type="button" class="sec" (click)="g.p().plazasHangar() ? nav.ve('flota') : nav.pisa(g.p().natal)">{{ (g.p().plazasHangar() ? 'fl.aescuadra' : 'as.hangar') | t }}</button> }
          @else { <h3>{{ 'as.escuadra' | t }} <small>{{ 'as.plazas' | t: { n: lleva(), m: nave()?.plazas ?? 0 } }}</small></h3><div class="dato pulso"><div><small>{{ 'as.tu' | t }}</small><b>{{ poder() }}</b></div><div><small>{{ 'as.defensa' | t: { n: q.j.n } }}</small><b>{{ q.naves0 + q.torres0 }}</b></div><p [class]="'c' + consejo()">{{ 'as.c' + consejo() | t }}</p></div><gc-escuadra [hay]="q.casa" [quedan]="(nave()?.plazas ?? 0) - lleva()" [(v)]="escuadra" /> } } } @else { <h3>{{ 'pl.queoficio' | t }}</h3><gc-selector [ops]="oficios()" [cols]="2" [v]="esp()" (vChange)="esp.set($any($event))" /> }
      <div><h3>{{ 'pl.quenave' | t }}</h3><small>{{ 'pl.saltos' | t: { d: i.num(techo(q.d * 10) / 10, 1) } }}</small></div>
      <div class="pila s">@for (n of q.naves; track n.id) { <button type="button" class="opcion" [attr.aria-pressed]="nave()?.id === n.id" [disabled]="n.alcance < q.d" (click)="nave.set(n)"><img [src]="fotos()[n.id]" alt="" /><span><b>{{ 'na.' + n.id | t }}</b><small>{{ n.alcance < q.d ? ('na.solo' | t: { n: n.alcance }) : g.p().naves[n.id] ? ('na.libres' | t: { q: g.p().libres(n.id), n: g.p().naves[n.id] }) : ('na.ninguna' | t) }}</small></span>@if (n.alcance >= q.d) { <b>{{ i.dura(g.p().duracion(n, q.p, lento())) }}</b> }</button> }</div>
      @if (!q.j) { @if (g.p().universo.ritmo === 1) { <gc-selector [ops]="viajes()" [v]="lento() ? '1' : '0'" (vChange)="lento.set($event === '1')" /> } <gc-coste [c]="g.p().costeColonia(lento())" /> }
      <div class="pie"><button type="button" class="go" data-g="lanza" [disabled]="!!pega()" (click)="lanza()">{{ (pega() || 'go.' + mision()) | t }}</button></div>
    }
  }</aside>`,
  styles: `aside { position: fixed; right: 12px; top: calc(82px + var(--arriba)); max-height: calc(100% - 184px - var(--arriba) - var(--abajo)); width: 344px; padding: 20px; border-radius: 28px; overflow: auto; z-index: 3; display: grid; gap: 14px; } h2 { padding-right: 44px; } .x { position: absolute; right: 12px; top: 12px; } .opcion.ed { grid-template-columns: 44px 1fr; } .ic { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; background: rgb(116 228 245 / 0.16); color: var(--cian); } .opcion small { display: block; } .opcion gc-coste { font-size: 14px; margin-top: 3px; } .tira { display: flex; align-items: center; gap: 8px; color: var(--cian); font-weight: 800; } h3 small { float: right; } .pulso { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 10px; } .pulso p { grid-column: 1 / -1; font-weight: 800; } .c0 { color: #ffb3a0; } .c1 { color: var(--manteca); } .c2 { color: #a5efab; } .pie { position: sticky; bottom: -20px; margin: 0 -20px -20px; padding: 10px 20px 20px; background: linear-gradient(transparent, var(--macizo) 26%); }
  @media (max-width: 760px) { aside { left: 8px; right: 8px; width: auto; top: auto; bottom: calc(84px + var(--abajo)); max-height: 52vh; padding: 16px; } .pie { bottom: -16px; margin: 0 -16px -16px; padding: 10px 16px 18px; } }` })
export class Panel {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly max = NIVEL_MAX; protected readonly maxObras = MAX_OBRAS; protected readonly techo = Math.ceil; protected readonly tipos = TIPOS; protected readonly produccion = PRODUCCION; protected readonly defensas = DEFENSAS; protected readonly clase = signal('prod'); protected readonly escuadra = signal<Escuadra>({}); protected readonly saludo = signal('');
  protected readonly mision = signal<Mision>('colonia'); protected readonly nave = signal<Nave | null>(null); protected readonly esp = signal<Oficio>('cultivo'); protected readonly lento = signal(false);
  protected readonly fotos = computed(() => { const e = this.nav.escena(); return e ? retratos(e.nave) : ({} as Record<string, string>); });
  protected readonly sitio = computed(() => { const k = this.nav.sitio(); return k === null ? null : { ...this.g.p().parcelas[k] }; });
  protected readonly clases = computed(() => ['prod', 'def'].map((v) => ({ v, n: this.i.t('si.' + v), g: 't-' + v }))); protected readonly lleva = computed(() => plazas(this.escuadra())); protected readonly poder = computed(() => fuerza(this.escuadra()));
  /** 0 vas a perder, 1 está igualado, 2 lo tienes ganado. */
  protected readonly consejo = computed(() => { const q = this.pl(), e = this.escuadra(); if (!q || !cuantas(e)) return 0; const v = pronostico(e, q.def.def, q.def.torres); return v > 0.8 ? 2 : v > 0.25 ? 1 : 0; });
  protected readonly pl = computed(() => {
    const x = this.nav.planeta(), p = this.g.p(); if (!x) return null; const j = x.de > 0 ? p.jug[x.de] : null, mio = x.de === 0, d = p.lejos(x), primera = NAVES.find((n) => n.alcance >= d);
    const quien = mio ? this.i.t(x.natal ? 'pl.minatal' : 'pl.micolonia') : j ? `${this.i.t(x.natal ? 'pl.natalde' : 'pl.coloniade', { n: j.n })} · ${this.i.t('rel.' + j.rel)}` : this.i.t(x.reservado ? 'pl.reservado' : x.va && !p.misVuelos().some((v) => v.a === x) ? 'pl.otra' : 'pl.nadie');
    const def = p.defensaDe(x); return { p: x, j, mio, d, quien, def, naves0: fuerza(def.def), torres0: fuerzaTorres(def.torres), casa: p.escuadraEnCasa(), pacto: p.pactoEn(x)?.x ?? null, va: p.misVuelos().find((v) => v.a === x && !v.vuelta), naves: NAVES.filter((n) => p.naves[n.id] || n === primera) };
  });
  protected readonly pega = computed(() => { const q = this.pl(), n = this.nave(); return q ? (n ? this.g.p().pega(q.p, this.mision(), n, this.lento(), this.escuadra()) : 'pega.lejos') : ''; });
  protected readonly oficios = computed(() => Object.keys(OFICIOS).map((v) => ({ v, n: this.i.t('of.' + v) }))); protected readonly misiones = computed(() => { const q = this.pl(); return ['visita', ...(q && !q.p.natal && (q.j?.rel ?? 0) < 3 ? ['influencia'] : []), 'asalto'].map((v) => ({ v, n: this.i.t('mi.' + v) })); }); protected readonly viajes = computed(() => [{ v: '0', n: this.i.t('pl.normal') }, { v: '1', n: this.i.t('pl.noche') }]);
  constructor() {
    effect(() => { const x = this.nav.planeta(); if (x) untracked(() => { const p = this.g.p(), d = p.lejos(x); this.esp.set(TIPOS[x.tipo]); this.lento.set(false); this.mision.set(x.de < 0 ? 'colonia' : 'visita'); this.escuadra.set({}); this.saludo.set(''); this.nave.set(NAVES.find((n) => d <= n.alcance && p.libres(n.id) > 0) ?? NAVES.find((n) => d <= n.alcance && p.naves[n.id] > 0) ?? NAVES.find((n) => d <= n.alcance) ?? null); }); });
    effect(() => { const x = this.nav.planeta(), n = this.nave(); this.nav.escena()?.alcance(x && x.de !== 0 && !x.reservado && n ? n.alcance : 0); });
  }
  protected k(): number { return this.nav.sitio() ?? 0; }
  /** Para pelear conviene la nave más grande que llegue y esté libre. */
  protected elige(m: Mision): void { this.mision.set(m); const q = this.pl(), n = m === 'asalto' && q ? [...NAVES].reverse().find((x) => q.d <= x.alcance && this.g.p().libres(x.id) > 0) : null; if (n) this.nave.set(n); }
  protected hay(e: Escuadra): boolean { return cuantas(e) > 0; }
  protected tarda(nv: number): string { return this.i.dura(MINUTOS_OBRA[nv]); }
  protected da(e: Edificio): string { const p = this.g.p(), k = p.mundo === p.natal ? 1 : RINDE_COLONIA, v = (PRODUCE as Partial<Record<Edificio, number>>)[e], f = (TORRES as Partial<Record<Edificio, { fuerza: number }>>)[e]?.fuerza; return this.i.t(`ed.${e}.da`, { v: f ?? (v ? this.i.cada(v * k * p.universo.ritmo) : this.i.num((e === 'puerto' ? 4 : 6) * k)) }); }
  protected construye(e: Edificio): void { const k = this.nav.sitio(); if (k === null) return; this.g.sonido.suena(this.g.p().construye(k, e) ? 'obra' : 'no'); this.g.refresca(); }
  protected lanza(): void { const q = this.pl(), n = this.nave(); if (!q || !n) return; const m = this.g.p().envia(q.p, this.mision(), n, this.esp(), this.lento(), { escuadra: this.escuadra(), saludo: this.saludo() }); if (!m) this.escuadra.set({}); this.g.sonido.suena(m ? 'no' : 'despega'); if (m) this.nav.avisa(this.i.t(m)); this.g.refresca(); }
}
