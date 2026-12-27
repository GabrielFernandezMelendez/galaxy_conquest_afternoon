import { Component, computed, inject, input, output } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { IdDoctrina } from '../../dominio/doctrinas';
import { Idioma, TPipe } from '../idiomas/idioma';
import { Navegacion } from '../navegacion';
import { ASPECTO, estadoDoctrina } from '../saberes';

/** Qué da y qué quita una doctrina, cómo está en esta partida y los botones para elegirla. */
@Component({ selector: 'gc-ficha-doctrina', imports: [TPipe], template: `@if (f(); as f) { <small [style.color]="f.c">{{ 'do.donde.' + f.e | t }}</small><h2>{{ 'do.' + d() | t }}</h2><p class="e">{{ (f.suma ? 'do.sinventaja' : 'do.' + d() + '.g') | t }}</p>@if (!f.suma) { <p class="malo"><b>{{ 'do.acambio' | t }}</b> {{ 'do.' + d() + '.p' | t }}</p> }
  @if (f.bt.length) { <div class="pie">@for (b of f.bt; track b.t) { <button type="button" [class]="b.sec ? 'sec' : 'go'" [disabled]="!b.va" (click)="b.va?.()">{{ b.t }}</button> }</div> } }`,
  styles: `:host { display: flex; flex-direction: column; gap: 9px; } small { font-size: 14px; font-weight: 800; } h2 { font-size: 25px; } .e { font-size: 16px; } .malo { padding: 11px 14px; border-radius: 16px; background: #4b2230; color: #ffd9d2; } .malo b { font-weight: 800; } .pie { margin-top: auto; padding-top: 4px; display: grid; gap: 8px; }` })
export class FichaDoctrina {
  private readonly g = inject(Juego); private readonly i = inject(Idioma); private readonly nav = inject(Navegacion); readonly d = input.required<IdDoctrina>(); /** Pide abrir la pantalla donde se eligen. */ readonly doctrinas = output<void>();
  protected readonly f = computed(() => {
    const p = this.g.p(), d = this.d(), e = estadoDoctrina(p, d), t = (k: string) => this.i.t(k), m = p.doctrina, cambia = !!m && !p.pegaDoctrina(d), bt: { t: string; va?: () => void; sec?: boolean }[] = [];
    if (e === 'main') { if (p.era < 3 && p.cambios > 0) bt.push({ t: t('do.cambiar'), va: () => this.doctrinas.emit(), sec: true }); } else if (!m) bt.push(p.era < 2 ? { t: t('pega.era2') } : { t: t('do.principal'), va: () => this.doctrinas.emit() }); else if (e !== 'seg') { const x = p.pegaSegunda(d); if (!x) bt.push({ t: t('do.segunda'), va: () => this.haz(p.eligeSegunda(d)) }); if (cambia) bt.push({ t: t('do.cambiar'), va: () => this.doctrinas.emit(), sec: true }); }
    return { c: ASPECTO[d].color, e, suma: e === 'seg' || (e === 'posible' && !!m), bt };
  });
  private haz(m: string): void { this.g.sonido.suena(m ? 'no' : 'logro'); if (m) this.nav.avisa(this.i.t(m)); this.g.refresca(); }
}
