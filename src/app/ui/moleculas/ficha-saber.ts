import { Component, computed, inject, input, output } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { saber } from '../../dominio/catalogo';
import { CHISPAS, doctrinaDe, IdDoctrina, pareja } from '../../dominio/doctrinas';
import { TPipe, Idioma } from '../idiomas/idioma';
import { Navegacion } from '../navegacion';
import { ASPECTO, Eleccion, estadoDe, estadoDoctrina } from '../saberes';

/** Qué hace lo elegido en el árbol, qué cuesta y el botón para aprenderlo. */
@Component({ selector: 'gc-ficha-saber', imports: [TPipe], template: `@if (f(); as f) { <small [style.color]="f.c">{{ f.donde }}</small><h2>{{ f.n | t }}</h2><p class="e">{{ f.e | t }}</p>
  @if (f.pierde) { <p class="caja malo"><b>{{ 'do.acambio' | t }}</b> {{ f.pierde | t }}</p> }
  @if (f.espejo) { <p class="caja chispa">{{ 'rq.espejo.caja' | t }}</p> }
  @if (f.chispa) { <p class="caja chispa"><b>{{ 'sa.chispa' | t }}</b> {{ 'sa.chispa.d' | t: { x: f.chispa | t } }} {{ 'sa.chispa.va' | t: { a: f.va[0], b: f.va[1] } }}</p> } @else if (f.encendida) { <p class="caja chispa"><b>{{ 'sa.chispa.si' | t }}</b></p> }
  @if (f.otra) { <p class="caja"><b>{{ 'sa.otra' | t: { n: 's.' + f.otra | t } }}</b> {{ 's.' + f.otra + '.d' | t }}</p> }
  <div class="pie" [class.par]="f.bt.length > 1">@if (f.coste) { <p class="coste">{{ f.coste }}</p> }@for (b of f.bt; track b.t) { <button type="button" [class]="b.sec ? 'sec' : 'go'" [attr.data-g]="b.va ? 'estudia' : null" [disabled]="!b.va" (click)="b.va?.()">{{ b.t }}</button> }</div> }`,
  styles: `:host { display: flex; flex-direction: column; gap: 10px; } small { font-weight: 800; } h2 { font-size: 24px; } .e { font-size: 16px; } .caja { padding: 10px 13px; border-radius: 15px; background: rgb(120 170 255 / 0.17); } .caja b { font-weight: 800; } .malo { background: rgb(150 40 40 / 0.42); color: #ffd9d2; } .chispa { background: rgb(150 116 20 / 0.36); color: #ffe7b0; } .coste { color: var(--tinta-2); text-align: center; line-height: 1.2; } .pie { margin-top: auto; padding: 12px 0 4px; display: grid; gap: 7px; position: sticky; bottom: 0; background: linear-gradient(transparent, #0a1838 10px); } .sec { width: 100%; font-size: 15px; } .par { grid-template-columns: 1fr 1fr; } .par .go { font-size: 16px; padding: 8px; } @media (max-width: 999px), (max-height: 619px) { .pie { bottom: -14px; margin: 0 -14px -14px; padding: 12px 14px 14px; border-radius: 0 0 22px 22px; background: linear-gradient(transparent, #0f2147 12px); } h2 { font-size: 21px; } .e { font-size: 15px; } }` })
export class FichaSaber {
  private readonly g = inject(Juego); private readonly i = inject(Idioma); private readonly nav = inject(Navegacion); readonly sel = input.required<Eleccion>(); /** Pide abrir la pantalla de doctrinas. */ readonly doctrinas = output<void>();
  protected readonly f = computed(() => { const s = this.sel(); return s.saber ? this.mejora(s.saber.id) : this.doctrina(s.doctrina); });
  private doctrina(d: IdDoctrina) {
    const p = this.g.p(), e = estadoDoctrina(p, d), t = (k: string, x = {}) => this.i.t(k, x), m = p.doctrina, cambia = !p.pegaDoctrina(d), suma = e === 'seg' || (e === 'posible' && !!m), bt: { t: string; va?: () => void; sec?: boolean }[] = [];
    if (e === 'main') { bt.push({ t: t('pega.yaes') }); if (p.era < 3 && p.cambios > 0) bt.push({ t: t('do.cambiar'), va: () => this.doctrinas.emit(), sec: true }); } else if (!m) bt.push(p.era < 2 ? { t: t('pega.era2') } : { t: t('do.principal'), va: () => this.doctrinas.emit() }); else if (e === 'seg') bt.push({ t: t('do.essegunda') }); else { const x = p.pegaSegunda(d); bt.push(x ? { t: t(x) } : { t: t('do.segunda'), va: () => this.haz(p.eligeSegunda(d)) }); if (cambia) bt.push({ t: t('do.cambiar'), va: () => this.doctrinas.emit(), sec: true }); }
    return { c: ASPECTO[d].color, donde: t('do.donde.' + e), n: 'do.' + d, espejo: false, e: suma ? 'do.sinventaja' : `do.${d}.g`, pierde: suma ? '' : `do.${d}.p`, chispa: '', encendida: false, va: [0, 0], otra: '', coste: '', bt };
  }
  private mejora(id: string) {
    const p = this.g.p(), x = saber(id), d = doctrinaDe(id), st = estadoDe(p, x), t = (k: string, y = {}) => this.i.t(k, y), c = p.costeSaber(x), m = p.pegaSaber(x), hecha = st === 'si' || st === 'cur', enc = p.chispas.has(id), e = t('era.' + x.era).replace(/^\S+ /, '');
    const b = st === 'si' ? { t: t('sa.st.si') } : st === 'cur' ? { t: t('sa.quedan', { t: this.i.dura((p.estudio?.fin ?? 0) - p.t) }) } : m === 'pega.saber' ? { t: t('sa.faltan', { n: this.i.num(Math.ceil(c - p.res.saber)) }) } : m ? { t: t(m) } : { t: t('sa.estudiar'), va: () => this.haz(p.estudia(x)) };
    return { c: d ? ASPECTO[d].color : 'var(--cian)', donde: t('sa.donde', { d: t(d ? 'do.' + d : 'sa.todos'), e }), n: 's.' + id, espejo: p.prestado === id || p.porEspejo(x), e: `s.${id}.d`, pierde: '', chispa: !hecha && !enc && id in CHISPAS ? 'sp.' + id : '', encendida: !hecha && enc, va: id in CHISPAS ? CHISPAS[id](p.logros()).map((v) => this.i.num(v)) : [0, 0], otra: hecha || p.porEspejo(x) ? '' : pareja(id), coste: hecha ? '' : t('sa.coste', { c: this.i.num(c), t: this.i.dura(x.min) }) + (p.porEspejo(x) ? '. ' + t('rq.espejo.uno') : ''), bt: [b] as { t: string; va?: () => void; sec?: boolean }[] };
  }
  private haz(m: string): void { this.g.sonido.suena(m ? 'no' : 'logro'); if (m) this.nav.avisa(this.i.t(m)); this.g.refresca(); }
}
