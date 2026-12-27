import { Component, computed, inject } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { DIAS_TEMPORADA } from '../../dominio/catalogo';
import { distancia } from '../../dominio/galaxia';
import { LUCEROS_INVITA } from '../../dominio/llegada';
import { Icono } from '../atomos/icono';
import { Escenario } from '../plantillas/escenario';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Primer aterrizaje de quien llega invitado o con la temporada empezada: con qué cuenta. */
@Component({ selector: 'gc-llegada', imports: [Escenario, Icono, TPipe], template: `<gc-escenario alta="llegada/saluda-alta.jpg" ancha="llegada/saluda.jpg" [chip]="'ll.dia' | t: { d: b().dia, m: dias }" (atras)="sal()"><header><h2>{{ (b().de === null ? 'll.t.solo' : amigo() ? 'll.t' : 'll.t.sin') | t: { n: amigo() } }}</h2><p>{{ (b().tarde ? 'll.d.tarde' : 'll.d') | t: { d: b().dia } }}</p></header>
  <ul>@for (x of puntos(); track x.i) { <li><span><gc-icono [n]="x.i" [t]="23" /></span><div><b>{{ x.t }}</b><small>{{ x.d }}</small></div></li> }</ul><button type="button" class="go" data-g="aterriza" (click)="sal()">{{ 'll.go' | t }}</button></gc-escenario>`,
  styles: `header p { margin-top: 4px; font-size: 16px; line-height: 1.4; color: #dbe8ff; } ul { margin: 0; padding: 0 2px; list-style: none; display: grid; gap: 13px; } li { display: grid; grid-template-columns: 42px 1fr; gap: 13px; align-items: start; } li > span { width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: rgb(116 228 245 / 0.16); color: var(--cian); } b { display: block; font: 600 17px/1.2 var(--marca); } small { display: block; margin-top: 2px; font-size: 14px; line-height: 1.36; color: #dbe8ff; } .go { position: sticky; bottom: 0; } @media (max-width: 760px) and (max-height: 740px) { header p { font-size: 15px; line-height: 1.32; } ul { gap: 9px; } }` })
export class LlegadaVista {
  protected readonly g = inject(Juego); private readonly i = inject(Idioma); protected readonly dias = DIAS_TEMPORADA; protected readonly b = computed(() => this.g.p().bienvenida ?? { dia: 1, de: null, tarde: false });
  /** Quien invita. Su nombre llega por la red un momento después de aterrizar. */
  private readonly quien = computed(() => { const z = this.b().de, j = z === null ? undefined : this.g.p().enPlaza(z); return j && !j.bot && !j.vacio ? j : null; }); protected readonly amigo = computed(() => this.quien()?.n ?? '');
  protected readonly puntos = computed(() => {
    const p = this.g.p(), b = this.b(), j = this.quien(), n = j?.n ?? this.i.t('ll.amigo'), t = (k: string, d = {}) => this.i.t(k, d), s = j ? Math.max(1, Math.round(distancia(j.natal, p.natal))) : 0;
    return [...(b.de !== null ? [{ i: 'vecinos', t: t('ll.lado'), d: j ? t(s === 1 ? 'll.lado.uno' : 'll.lado.d', { n, s }) : t('ll.lado.sin') }] : []), ...(b.tarde ? [{ i: 'constelacion', t: t('ll.sabes'), d: t('ll.sabes.d') }] : []), ...(b.de !== null ? [{ i: 'regalo', t: t('ll.regalo', { n: n[0].toUpperCase() + n.slice(1) }), d: t('ll.regalo.d', { l: LUCEROS_INVITA }) }] : []), ...(b.tarde ? [{ i: 'faro', t: t('ll.faro'), d: t(p.hayFaro ? 'll.faro.d' : 'll.faro.luego') }] : [])];
  });
  protected sal(): void { this.g.p().bienvenida = null; this.g.sonido.suena('despega'); this.g.refresca(); this.g.guarda(); }
}
