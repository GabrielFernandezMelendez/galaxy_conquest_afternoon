import { Component, computed, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { NAVES } from '../../dominio/catalogo';
import { HORAS_DESCANSO } from '../../dominio/descanso';
import type { Jugador } from '../../dominio/partida';
import { DIA_RELIQUIAS, FASES, hechas, IDS_RELIQUIA, MINIMO_FASE, MINUTOS_FASE, PODER, Reliquia } from '../../dominio/reliquias';
import { Cara } from '../atomos/cara';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Icono } from '../atomos/icono';
import { Estampa } from '../moleculas/estampa';
import { Navegacion } from '../navegacion';
import { Escenario } from '../plantillas/escenario';
import { Idioma, TPipe } from '../idiomas/idioma';

interface Socio { j: Jugador; pone: number; pedido: boolean }

/** Las reliquias: la lista, cada una por dentro (descifrarla, cuidarla o ir a por ella) y la fiesta al conseguirla. */
@Component({ selector: 'gc-reliquias', imports: [Cara, Escenario, Estampa, FichaRecurso, Icono, TPipe], template: `@switch (nav.reliquia()?.v) {
  @case ('lista') { <section class="vidrio encima lista" role="dialog"><header><div><h2>{{ 'rq.t' | t }}</h2><p>{{ 'rq.d' | t }}</p></div><button type="button" class="redondo" (click)="cierra()" [attr.aria-label]="'cerrar' | t"><gc-icono n="x" /></button></header>
    <div class="cartas">@for (c of cartas(); track c.r.planeta) { <button type="button" (click)="abre(c.r)"><gc-estampa [img]="'reliquias/' + c.r.id + '.jpg'" [titulo]="'rq.' + c.r.id | t" [aviso]="c.mia" [chip]="c.chip" [izq]="'rq.' + c.r.id + '.s' | t" /></button> }</div></section> }
  @case ('una') { @if (una(); as u) { <gc-escenario [alta]="'reliquias/' + u.r.id + '-alta.jpg'" [ancha]="'reliquias/' + u.r.id + '.jpg'" (atras)="nav.reliquia.set({ v: 'lista' })"><header><h2>{{ 'rq.' + u.r.id | t }}</h2><p>{{ 'rq.' + u.r.id + '.d' | t }}</p></header>
    @if (u.dueno; as d) {
      <p class="dato">{{ (d.id ? 'rq.otro' : u.activa ? 'rq.tuya' : 'rq.guardada') | t: { n: d.n, p: u.p.n } }}</p>
      @if (d.id) { <button type="button" class="go" (click)="nav.mapa(u.p)">{{ 'rq.mapa' | t: { p: u.p.n } }}</button> }
      @else { @if (u.r.id === 'espejo' && u.activa) { <p>{{ (g.p().prestado ? 'rq.espejo.ya2' : 'rq.espejo.elige') | t: { s: 's.' + g.p().prestado | t } }}</p>@if (!g.p().prestado) { <button type="button" class="go" (click)="nav.ve('saber')">{{ 'rq.saber' | t }}</button> } }
        @if (!u.activa) { <button type="button" class="go" (click)="usa(u.r)">{{ 'rq.usa' | t }}</button> } <button type="button" class="sec" (click)="nav.pisa(u.p)">{{ 'rq.defiende' | t: { p: u.p.n } }}</button> }
    } @else {
      <div><div class="fila2"><b>{{ (u.con ? 'rq.llevais' : 'rq.llevas') | t: { n: u.n, m: FASES } }}</b><small>{{ u.rival }}</small></div><div class="fases" [attr.aria-hidden]="true">@for (f of u.fases; track $index) { <i [class]="f"></i> }</div></div>
      @if (u.marcha; as m) { <div class="dato"><div class="fila2"><b>{{ 'rq.fase' | t: { n: u.va } }}</b><small>{{ 'ob.queda' | t: { t: i.dura(m.fin - g.p().t) } }}</small></div><span class="barra"><i [style.width.%]="((g.p().t - m.ini) / (m.fin - m.ini)) * 100"></i></span></div> }
      @else if (g.p().haySenales && u.n < FASES) { <div class="dato"><div class="fila2"><b>{{ 'rq.fase.t' | t: { n: u.n + 1, t: i.dura(MINUTOS_FASE) } }}</b><span class="precio"><gc-recurso r="saber" [t]="22" />{{ i.num(u.coste.saber) }}<gc-recurso r="influencia" [t]="22" />{{ i.num(u.coste.influencia) }}</span></div><small>{{ (u.minimo ? 'rq.precio.min' : 'rq.precio') | t: { t: i.dura(MINUTOS_FASE) } }}</small></div> }
      @for (s of u.socios; track s.j.plaza) { <div class="dato socio"><gc-cara [j]="s.j" /><span><b>{{ 'rq.aliado' | t: { n: s.j.n } }}</b><small>{{ (s.pone ? 'rq.pone' : 'rq.juntos') | t: { n: s.pone } }}</small></span>@if (u.mia && !s.pone) { <button type="button" class="sec" [disabled]="s.pedido" (click)="pide(s.j, u.r)">{{ (s.pedido ? 'rq.pedida' : 'rq.pide') | t }}</button> }</div> }
      @if (!u.marcha) { @if (u.pega === 'pega.pagafase') { <p class="falta">{{ u.falta }}</p> } <button type="button" class="go" data-g="descifra" [disabled]="!!u.pega" (click)="empieza(u.r)">{{ (u.pega || (u.con && !u.mia ? 'rq.suma' : 'rq.empieza')) | t: { n: u.n + 1, d: dia, p: u.otra } }}</button> }
      <small class="centro">{{ 'rq.mitad' | t }}</small>@if (u.mia) { @if (seguro()) { <div class="rejilla2"><button type="button" class="sec" (click)="seguro.set(false)">{{ 'rq.sigo' | t }}</button><button type="button" class="sec malo" (click)="deja()">{{ 'rq.deja.si' | t }}</button></div> } @else { <button type="button" class="enlace" (click)="seguro.set(true)">{{ 'rq.deja' | t }}</button> } }
    }</gc-escenario> } }
  @case ('logro') { @if (una(); as u) { <gc-escenario class="logro" [alta]="'reliquias/' + u.r.id + '-alta.jpg'" [ancha]="'reliquias/' + u.r.id + '.jpg'" (atras)="cierra()"><header><h2>{{ 'rq.' + u.r.id + '.ya' | t }}</h2><p>{{ 'rq.logro' | t: { p: u.p.n } }}</p></header>
    <ul class="dato">@for (c of cambios(); track c.a) { <li><span>{{ c.a }}</span><small>{{ c.b }}</small><gc-icono n="flecha" [t]="18" /><b>{{ c.c }}</b></li> }</ul><p class="oro"><gc-icono n="escudo" [t]="28" />{{ 'rq.cuida' | t }}</p>
    <div class="rejilla2"><button type="button" class="sec" (click)="nav.pisa(u.p)">{{ 'rq.defensas' | t }}</button><button type="button" class="go" (click)="u.r.id === 'espejo' ? nav.ve('saber') : cierra()">{{ (u.r.id === 'espejo' ? 'rq.saber' : 'rq.seguir') | t }}</button></div></gc-escenario> } } }`,
  styles: `:host { position: fixed; inset: 0; z-index: 8; display: grid; place-items: center; padding: calc(12px + var(--arriba)) 8px calc(10px + var(--abajo)); background: rgb(3 10 28 / 0.5); } .lista { width: min(100%, 460px); max-height: 100%; min-height: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 12px; padding: 18px 14px 0; border-radius: 30px; overflow: hidden; } .lista header { display: flex; align-items: start; gap: 10px; padding: 0 4px; } .lista header div { flex: 1; } header p { margin-top: 4px; font-size: 16px; line-height: 1.4; color: #dbe8ff; } .cartas { display: grid; gap: 11px; overflow: auto; margin: 0 -14px; padding: 2px 14px 14px; overscroll-behavior: contain; } .cartas button { display: block; border-radius: 24px; height: 150px; flex: none; } gc-estampa { min-height: 150px; }
  .fila2 { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; } .fila2 b { font: 600 17px/1.2 var(--marca); } .fases { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; margin-top: 9px; } .fases i { height: 12px; border-radius: 6px; background: #24427a; } .fases .yo { background: var(--cian); } .fases .otro { background: var(--manteca); } .fases .va { background: linear-gradient(90deg, var(--cian) 45%, #24427a 45%); }
  .dato { padding: 12px 15px 13px; border-radius: 20px; } .dato .barra { margin-top: 9px; } .precio { display: inline-flex; align-items: center; gap: 5px; font: 600 17px var(--marca); } .precio gc-recurso + gc-recurso, .precio gc-recurso:nth-of-type(2) { margin-left: 8px; } .socio { display: grid; grid-template-columns: 42px 1fr auto; align-items: center; gap: 12px; padding: 9px 10px 9px 12px; } .socio b { display: block; font: 600 16px/1.2 var(--marca); } .socio .sec { min-height: 44px; } .falta { color: #ffc1b0; font-weight: 800; text-align: center; } .centro { text-align: center; text-wrap: balance; } .enlace { min-height: 44px; margin: -8px 0 -6px; justify-self: center; padding: 0 14px; text-decoration: underline; text-underline-offset: 3px; color: var(--tinta-2); font-weight: 700; } .malo { color: #ffc1b0; }
  .logro header { text-align: center; } .logro h2 { font-size: 27px; } ul { margin: 0; list-style: none; } li { display: grid; grid-template-columns: 1fr auto 18px minmax(52px, auto); align-items: center; gap: 10px; min-height: 32px; } li small { font: 600 16px var(--marca); } li gc-icono { color: var(--tinta-2); } li b { text-align: right; font: 600 18px var(--marca); color: #8dffb0; } .oro { display: grid; grid-template-columns: 30px 1fr; gap: 13px; align-items: center; padding: 13px 16px; border-radius: 22px; background: #3b3115; box-shadow: inset 0 0 0 1.5px #a88a3c; color: #ffe7b0; line-height: 1.4; } .oro gc-icono { color: var(--manteca); }` })
export class Reliquias {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly FASES = FASES; protected readonly MINUTOS_FASE = MINUTOS_FASE; protected readonly dia = DIA_RELIQUIAS; protected readonly seguro = signal(false); private readonly pedidas = signal<readonly number[]>([]);
  /** Una de cada clase: la mía, la que estoy descifrando o la más cercana. En los universos grandes hay varias iguales. */
  protected readonly cartas = computed(() => {
    const p = this.g.p(), va = p.cripta?.p; return IDS_RELIQUIA.flatMap((id) => { const v = (r: Reliquia) => (p.planetas[r.planeta].de === 0 ? -2 : r.planeta === va ? -1 : p.lejos(p.planetas[r.planeta])), r = p.reliquias.filter((x) => x.id === id).sort((a, b) => v(a) - v(b))[0]; return r ? [{ r, ...this.estado(r) }] : []; });
  });
  private estado(r: Reliquia): { chip: string; mia: string } {
    const p = this.g.p(), d = p.planetas[r.planeta].de, j = p.jug[d], c = p.carrerasDe(r.planeta), yo = c.find((x) => x.plazas.includes(p.yo.plaza)), otro = c.filter((x) => x !== yo && hechas(x, p.t)).sort((a, b) => hechas(b, p.t) - hechas(a, p.t))[0], fase = (x: typeof otro) => Math.min(FASES, hechas(x, p.t) + 1);
    return d === 0 ? { mia: this.i.t('rq.e.tuya'), chip: '' } : d > 0 ? { mia: '', chip: this.i.t('rq.e.tiene', { n: j.n }) } : yo ? { mia: this.i.t('rq.e.tu', { n: fase(yo), m: FASES }), chip: '' } : { mia: '', chip: otro ? this.i.t('rq.e.otro', { n: p.enPlaza(otro.de)?.n ?? '', f: fase(otro), m: FASES }) : this.i.t('rq.e.libre') };
  }
  protected readonly una = computed(() => {
    const h = this.nav.reliquia(), p = this.g.p(), r = h && h.v !== 'lista' ? p.reliquias.find((x) => x.planeta === h.p) : null; if (!r) return null;
    const q = p.planetas[r.planeta], mia = p.cripta?.p === r.planeta, l = p.carrerasDe(r.planeta), yo = l.find((x) => x.plazas.includes(p.yo.plaza)), con = yo && yo.plazas.length > 1 ? yo : p.socioEn(r.planeta), mio = yo ?? con, n = mio ? hechas(mio, p.t) : 0, coste = p.costeFase(), rival = l.filter((x) => x !== mio && hechas(x, p.t)).sort((a, b) => hechas(b, p.t) - hechas(a, p.t))[0], marcha = mia ? p.faseEnMarcha() : null, enCurso = mio ? mio.f.length - n : 0;
    const mias = mia ? p.cripta!.f.filter((t) => t <= p.t).length : 0, x = p.ritmo(), faltaS = Math.max(0, coste.saber - p.res.saber), faltaI = Math.max(0, coste.influencia - p.res.influencia), min = Math.max(faltaS ? faltaS / Math.max(1e-6, x.saber) : 0, faltaI ? faltaI / Math.max(1e-6, x.influencia) : 0);
    const socios: Socio[] = p.alianza().filter((j) => j.id).map((j) => ({ j, pone: j.bot ? Number(!!mia && p.cripta!.ayuda.some((y) => y.plaza === j.plaza)) : (p.fasesDe(j, r.planeta)), pedido: this.pedidas().includes(j.plaza) }));
    return { r, p: q, dueno: q.de >= 0 ? p.jug[q.de] : null, activa: p.reliquia?.planeta === r.planeta, mia, con: !!con, n, coste, minimo: coste.saber <= MINIMO_FASE.saber && coste.influencia <= MINIMO_FASE.influencia, marcha, va: mia ? p.faseNumero(marcha?.fin ?? 0) : 0, otra: p.cripta ? this.i.t('rq.' + p.reliquiaEn(p.planetas[p.cripta.p])) : '', socios, pega: p.pegaFase(r.planeta), falta: this.i.t(faltaS && faltaI ? 'rq.falta.dos' : faltaS ? 'rq.falta.s' : 'rq.falta.i', { s: this.i.num(Math.ceil(faltaS)), i: this.i.num(Math.ceil(faltaI)), t: min > 1e6 ? '∞' : this.i.dura(min) }), rival: rival ? this.i.t('rq.rival', { n: p.enPlaza(rival.de)?.n ?? '', f: hechas(rival, p.t) }) : '', fases: Array.from({ length: FASES }, (_, k) => (k < mias ? 'yo' : k < n ? 'otro' : k < n + enCurso ? 'va' : '')) };
  });
  /** Lo que cambia con la reliquia, con números de esta partida. */
  protected readonly cambios = computed(() => {
    const p = this.g.p(), t = (k: string, d = {}) => this.i.t(k, d), id = p.reliquia?.id, x = (a: string, b: string | number, c: string | number) => ({ a, b: String(b), c: String(c) });
    if (id === 'reloj') return [x(t('rq.c.obras'), p.maxObras() - PODER.obras, p.maxObras())]; if (id === 'campana') return [x(t('rq.c.descanso'), `${HORAS_DESCANSO} h`, `${HORAS_DESCANSO + PODER.descanso} h`)]; if (id === 'semilla') return [x(t('rq.c.edificios'), p.tec.has('x2') ? 2 : 0, PODER.edificios)]; if (id === 'espejo') return [x(t('rq.c.saberes'), 0, 1)];
    const l = p.planetas.filter((q) => q.de < 0 && !q.reservado).sort((a, b) => p.lejos(a) - p.lejos(b)); return NAVES.filter((n) => p.naves[n.id]).slice(-2).flatMap((n) => { const q = l.filter((y) => p.lejos(y) <= n.alcance).at(-1); if (!q) return []; const m = p.minutos(n, p.lejos(q)); return [x(t('rq.c.viaje', { n: t('na.' + n.id), p: q.n }), this.i.dura(m / PODER.viajes), this.i.dura(m))]; });
  });
  protected abre(r: Reliquia): void { this.seguro.set(false); this.nav.reliquia.set({ v: 'una', p: r.planeta }); this.g.sonido.suena('toque'); }
  protected cierra(): void { this.nav.reliquia.set(null); this.g.sonido.suena('toque'); }
  protected empieza(r: Reliquia): void { const m = this.g.p().descifra(r.planeta); this.g.sonido.suena(m ? 'no' : 'obra'); if (m) this.nav.avisa(this.i.t(m)); this.g.refresca(); this.g.guarda(); }
  protected pide(j: Jugador, r: Reliquia): void { if (!this.g.p().pideAyuda(j, this.i.t('rq.carta', { r: this.i.t('rq.' + r.id) }))) return; this.pedidas.update((l) => [...l, j.plaza]); this.g.sonido.suena('aviso'); this.nav.avisa(this.i.t(j.bot ? 'rq.ayuda.bot' : 'rq.ayuda', { n: j.n })); this.g.refresca(); }
  protected usa(r: Reliquia): void { this.g.p().usaReliquia(r.planeta); this.g.sonido.suena('logro'); this.g.refresca(); }
  protected deja(): void { this.g.p().abandona(); this.seguro.set(false); this.g.sonido.suena('toque'); this.g.refresca(); }
}
