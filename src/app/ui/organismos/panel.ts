import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Edificio, EDIFICIOS, MAX_OBRAS, MINUTOS_OBRA, NAVES, Nave, NIVEL_MAX, Oficio, OFICIOS, PRODUCE, TIPOS } from '../../dominio/catalogo';
import type { Mision } from '../../dominio/partida';
import { retratos } from '../../infraestructura/render/escena.js';
import { Icono } from '../atomos/icono';
import { CosteVista } from '../moleculas/coste';
import { Selector } from '../moleculas/selector';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Ficha lateral de lo que se ha tocado: una parcela del planeta o un planeta del mapa. */
@Component({ selector: 'gc-panel', imports: [CosteVista, Icono, Selector, TPipe], template: `
  <aside class="vidrio"><button type="button" class="redondo x" (click)="nav.cierra()" [attr.aria-label]="'cerrar' | t"><gc-icono n="x" /></button>
  @if (sitio(); as s) {
    @if (s.obra; as o) { <h2>{{ 'ed.' + o.e | t }}</h2><p>{{ (s.nv ? 'ob.mejora' : 'ob.nueva') | t: { n: s.nv + 1 } }}</p><div><small>{{ 'ob.queda' | t: { t: i.dura(o.fin - g.p().t) } }}</small><span class="barra"><i [style.width.%]="((g.p().t - o.ini) / (o.fin - o.ini)) * 100"></i></span></div> }
    @else if (s.e; as e) { <h2>{{ 'ed.' + e | t }}</h2><p>{{ 'ed.' + e + '.d' | t }}</p><div class="rejilla2"><div class="dato"><small>{{ 'si.nivel' | t }}</small><b>{{ 'si.nivelde' | t: { n: s.nv } }}</b></div><div class="dato"><small>{{ 'si.cada' | t }}</small><b>{{ da(e) }}</b></div></div>
      @if (s.nv < max) { <gc-coste [c]="g.p().costeEdificio(e, s.nv)" /><div class="pie"><button type="button" class="go" [disabled]="!!g.p().pegaObra(k(), e)" (click)="construye(e)">{{ (g.p().pegaObra(k(), e) === 'pega.obras' ? 'pega.obras' : 'si.mejora') | t: { n: s.nv + 1 } }} · {{ tarda(s.nv) }}</button></div> } @else { <p>{{ 'si.max' | t }}</p> }
    } @else { <h2>{{ 'si.libre' | t }}</h2><p>{{ (g.p().obras() >= maxObras ? 'pega.obras' : 'si.que') | t: { n: g.p().natal.n } }}</p><small>{{ 'ob.tarda' | t: { t: tarda(0) } }}</small><div class="pila s">@for (e of edificios; track e) { <button type="button" class="opcion ed" [disabled]="!!g.p().pegaObra(k(), e)" (click)="construye(e)"><span class="ic"><gc-icono [n]="e" [t]="22" /></span><span><b>{{ 'ed.' + e | t }}</b><small>{{ da(e) }}</small><gc-coste [c]="g.p().costeEdificio(e, 0)" /></span></button> }</div> }
  } @else if (pl(); as q) {
    <h2>{{ q.p.n }}</h2><p>{{ q.quien }}</p><div class="rejilla2"><div class="dato"><small>{{ 'pl.tipo' | t }}</small><b>{{ 'ti.' + q.p.tipo | t }}</b></div><div class="dato"><small>{{ (q.p.esp ? 'pl.oficio' : 'pl.bien') | t }}</small><b>{{ (q.p.natal ? 'pl.capital' : 'of.' + (q.p.esp ?? tipos[q.p.tipo])) | t }}</b></div></div>
    @if (q.p.inf; as f) { <div><small>{{ 'pl.influencia' | t: { v: f.v } }}</small><span class="barra"><i [style.width.%]="f.v"></i></span></div> }
    @if (q.mio) { @if (q.p.natal) { <button type="button" class="go" (click)="nav.ve('planeta')">{{ 'pl.entrar' | t: { n: q.p.n } }}</button> } @else if (g.p().tec.has('c2')) { <h3>{{ 'pl.cambia' | t }}</h3><gc-selector [ops]="oficios()" [cols]="2" [v]="q.p.esp ?? ''" (vChange)="g.p().cambiaOficio(q.p, $any($event)); g.refresca()" /><small>{{ 'pl.cambia.d' | t }}</small> } }
    @else if (q.va) { <p>{{ 'pl.llega' | t: { t: i.dura(q.va.llega - g.p().t) } }}</p><span class="barra"><i [style.width.%]="((g.p().t - q.va.sale) / (q.va.llega - q.va.sale)) * 100"></i></span> }
    @else if (!q.p.reservado) {
      @if (q.j) { @if (!q.p.natal && q.j.rel < 3) { <gc-selector [ops]="misiones()" [cols]="2" [v]="mision()" (vChange)="mision.set($any($event))" /> } <small>{{ 'mi.' + mision() + '.d' | t }}</small> } @else { <h3>{{ 'pl.queoficio' | t }}</h3><gc-selector [ops]="oficios()" [cols]="2" [v]="esp()" (vChange)="esp.set($any($event))" /> }
      <div><h3>{{ 'pl.quenave' | t }}</h3><small>{{ 'pl.saltos' | t: { d: i.num(techo(q.d * 10) / 10, 1) } }}</small></div>
      <div class="pila s">@for (n of q.naves; track n.id) { <button type="button" class="opcion" [attr.aria-pressed]="nave()?.id === n.id" [disabled]="n.alcance < q.d" (click)="nave.set(n)"><img [src]="fotos()[n.id]" alt="" /><span><b>{{ 'na.' + n.id | t }}</b><small>{{ n.alcance < q.d ? ('na.solo' | t: { n: n.alcance }) : g.p().naves[n.id] ? ('na.libres' | t: { q: g.p().libres(n.id), n: g.p().naves[n.id] }) : ('na.ninguna' | t) }}</small></span>@if (n.alcance >= q.d) { <b>{{ i.dura(g.p().duracion(n, q.p, lento())) }}</b> }</button> }</div>
      @if (!q.j) { @if (g.p().universo.ritmo === 1) { <gc-selector [ops]="viajes()" [v]="lento() ? '1' : '0'" (vChange)="lento.set($event === '1')" /> } <gc-coste [c]="g.p().costeColonia(lento())" /> }
      <div class="pie"><button type="button" class="go" [disabled]="!!pega()" (click)="lanza()">{{ (pega() || 'go.' + mision()) | t }}</button></div>
    }
  }</aside>`,
  styles: `aside { position: fixed; right: 12px; top: calc(82px + var(--arriba)); max-height: calc(100% - 184px - var(--arriba) - var(--abajo)); width: 344px; padding: 20px; border-radius: 28px; overflow: auto; z-index: 3; display: grid; gap: 14px; } h2 { padding-right: 44px; } .x { position: absolute; right: 12px; top: 12px; } .opcion.ed { grid-template-columns: 44px 1fr; } .ic { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; background: rgb(116 228 245 / 0.16); color: var(--cian); } .opcion small { display: block; } .opcion gc-coste { font-size: 14px; margin-top: 3px; } .pie { position: sticky; bottom: -20px; margin: 0 -20px -20px; padding: 10px 20px 20px; background: linear-gradient(transparent, var(--macizo) 26%); }
  @media (max-width: 760px) { aside { left: 8px; right: 8px; width: auto; top: auto; bottom: calc(84px + var(--abajo)); max-height: 52vh; padding: 16px; } .pie { bottom: -16px; margin: 0 -16px -16px; padding: 10px 16px 18px; } }` })
export class Panel {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly i = inject(Idioma); protected readonly max = NIVEL_MAX; protected readonly maxObras = MAX_OBRAS; protected readonly techo = Math.ceil; protected readonly tipos = TIPOS; protected readonly edificios = Object.keys(EDIFICIOS) as Edificio[];
  protected readonly mision = signal<Mision>('colonia'); protected readonly nave = signal<Nave | null>(null); protected readonly esp = signal<Oficio>('cultivo'); protected readonly lento = signal(false);
  protected readonly fotos = computed(() => { const e = this.nav.escena(); return e ? retratos(e.nave) : ({} as Record<string, string>); });
  protected readonly sitio = computed(() => { const k = this.nav.sitio(); return k === null ? null : { ...this.g.p().sitios[k] }; });
  protected readonly pl = computed(() => {
    const x = this.nav.planeta(), p = this.g.p(); if (!x) return null; const j = x.de > 0 ? p.jug[x.de] : null, mio = x.de === 0, d = p.lejos(x), primera = NAVES.find((n) => n.alcance >= d);
    const quien = mio ? this.i.t(x.natal ? 'pl.minatal' : 'pl.micolonia') : j ? `${this.i.t(x.natal ? 'pl.natalde' : 'pl.coloniade', { n: j.n })} · ${this.i.t('rel.' + j.rel)}` : this.i.t(x.reservado ? 'pl.reservado' : x.va && !p.misVuelos().some((v) => v.a === x) ? 'pl.otra' : 'pl.nadie');
    return { p: x, j, mio, d, quien, va: p.misVuelos().find((v) => v.a === x && !v.vuelta), naves: NAVES.filter((n) => p.naves[n.id] || n === primera) };
  });
  protected readonly pega = computed(() => { const q = this.pl(), n = this.nave(); return q ? (n ? this.g.p().pega(q.p, this.mision(), n, this.lento()) : 'pega.lejos') : ''; });
  protected readonly oficios = computed(() => Object.keys(OFICIOS).map((v) => ({ v, n: this.i.t('of.' + v) }))); protected readonly misiones = computed(() => (['visita', 'influencia'] as const).map((v) => ({ v, n: this.i.t('mi.' + v) }))); protected readonly viajes = computed(() => [{ v: '0', n: this.i.t('pl.normal') }, { v: '1', n: this.i.t('pl.noche') }]);
  constructor() {
    effect(() => { const x = this.nav.planeta(); if (x) untracked(() => { const p = this.g.p(), d = p.lejos(x); this.esp.set(TIPOS[x.tipo]); this.lento.set(false); this.mision.set(x.de < 0 ? 'colonia' : 'visita'); this.nave.set(NAVES.find((n) => d <= n.alcance && p.libres(n.id) > 0) ?? NAVES.find((n) => d <= n.alcance && p.naves[n.id] > 0) ?? NAVES.find((n) => d <= n.alcance) ?? null); }); });
    effect(() => { const x = this.nav.planeta(), n = this.nave(); this.nav.escena()?.alcance(x && x.de !== 0 && !x.reservado && n ? n.alcance : 0); });
  }
  protected k(): number { return this.nav.sitio() ?? 0; }
  protected tarda(nv: number): string { return this.i.dura(MINUTOS_OBRA[nv]); }
  protected da(e: Edificio): string { const v = (PRODUCE as Partial<Record<Edificio, number>>)[e]; return this.i.t(`ed.${e}.da`, { v: v ? this.i.cada(v * this.g.p().universo.ritmo) : '' }); }
  protected construye(e: Edificio): void { const k = this.nav.sitio(); if (k === null) return; this.g.sonido.suena(this.g.p().construye(k, e) ? 'obra' : 'no'); this.g.refresca(); }
  protected lanza(): void { const q = this.pl(), n = this.nave(); if (!q || !n) return; const m = this.g.p().envia(q.p, this.mision(), n, this.esp(), this.lento()); this.g.sonido.suena(m ? 'no' : 'despega'); if (m) this.nav.avisa(this.i.t(m)); this.g.refresca(); }
}
