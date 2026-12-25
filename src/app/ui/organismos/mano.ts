import { Component, computed, effect, inject, OnDestroy, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Paso, PASOS } from '../../dominio/partida';
import { Icono } from '../atomos/icono';
import { Navegacion } from '../navegacion';
import { Senales } from '../senales';
import { Idioma, TPipe } from '../idiomas/idioma';

// De lo más concreto a lo más general: se señala lo primero que esté en pantalla. `@` busca un planeta del mapa
const RUTA: Record<Paso, [donde: string, texto: string][]> = {
  lab: [['[data-g=ed-lab]:not(:disabled)', 'ma.lab'], ['[data-g=ed-lab]', 'ma.falta'], ['[data-g=t-prod][aria-pressed=false]', 'ma.prod'], ['.pin.v', 'ma.parcela'], ['[data-g=nav-planeta]', 'ma.planeta']],
  // Si la ficha abierta es de otro edificio que aún no se puede pagar, se lleva al invernadero, que es el más barato
  mejora: [['[data-g=mejora]:not(:disabled)', 'ma.mejora'], ['aside[data-e]:not([data-e=huerto]):has([data-g=mejora]:disabled) .x', 'ma.caro'], ['[data-g=mejora]:disabled', 'ma.falta'], ['[data-g=pin-huerto].e', 'ma.huerto'], ['.pin.e', 'ma.edificio'], ['[data-g=nav-planeta]', 'ma.planeta']],
  nave: [['[data-g=lanza]:not(:disabled)', 'ma.lanza'], ['@libre', 'ma.libre'], ['[data-g=nav-galaxia]', 'ma.galaxia']],
  colonia: [['.ran button:not(.no)', 'ma.viaje'], ['[data-g=nav-galaxia]', 'ma.galaxia']],
  pisa: [['@colono [data-g=opcion]:not(:disabled)', 'ma.elige'], ['@colono [data-g=opcion]', 'ma.falta'], ['@colono .pin.v', 'ma.parcela'], ['[data-g=entra]', 'ma.entra'], ['@colonia', 'ma.colonia'], ['[data-g=nav-galaxia]', 'ma.galaxia']],
  saber: [['[data-g=estudia]:not(:disabled)', 'ma.estudia'], ['[data-g=saber-ya]', 'ma.saber'], ['[data-g=saber]', 'ma.sinsaber'], ['[data-g=nav-saber]', 'ma.navsaber']],
  visita: [['[data-g=lanza]:not(:disabled)', 'ma.visita'], ['@vecino', 'ma.vecino'], ['[data-g=nav-galaxia]', 'ma.galaxia']],
  defensa: [['[data-g=ed-laser]:not(:disabled)', 'ma.laser'], ['[data-g=ed-laser]', 'ma.falta'], ['[data-g=t-def][aria-pressed=false]', 'ma.def'], ['.pin.v', 'ma.parcela'], ['[data-g=nav-planeta]', 'ma.planeta']],
};
/** Señala dónde tocar para completar el paso del tutorial. No bloquea nada: se puede ignorar o apagar. */
@Component({ selector: 'gc-mano', imports: [Icono, TPipe], template: `@if (en(); as e) { <i class="aro" [style.left.px]="e.x" [style.top.px]="e.y" [style.width.px]="e.w" [style.height.px]="e.h"></i><p [class.sube]="e.sube" [style.left.px]="e.bx" [style.top.px]="e.by"><span>{{ e.txt }}</span><button type="button" (click)="quita()" [attr.aria-label]="'ma.quita' | t"><gc-icono n="x" [t]="15" /></button></p> }`,
  styles: `:host { position: fixed; inset: 0; z-index: 8; pointer-events: none; } .aro { position: absolute; border-radius: 24px; box-shadow: 0 0 0 3px var(--manteca), 0 0 26px 5px rgb(255 215 122 / 0.55); animation: late 1.4s ease-in-out infinite; } p { position: absolute; translate: -50% 0; width: max-content; max-width: 262px; display: flex; align-items: center; gap: 4px; padding: 5px 5px 5px 15px; border-radius: 18px; background: rgb(60 42 20 / 0.96); box-shadow: inset 0 0 0 1.5px rgb(255 215 122 / 0.75), 0 8px 22px rgb(2 8 24 / 0.5); color: #fff1cf; font: 600 15px/1.25 var(--marca); } p span { padding: 5px 0; } p.sube { translate: -50% -100%; } button { pointer-events: auto; width: 36px; height: 36px; display: grid; place-items: center; flex: none; border-radius: 50%; } @keyframes late { 50% { scale: 1.07; box-shadow: 0 0 0 3px var(--manteca), 0 0 34px 12px rgb(255 215 122 / 0.3); } }` })
export class Mano implements OnDestroy {
  protected readonly nav = inject(Navegacion); private readonly g = inject(Juego); private readonly i = inject(Idioma); private readonly senales = inject(Senales); protected readonly en = signal<{ x: number; y: number; w: number; h: number; bx: number; by: number; sube: boolean; txt: string } | null>(null); private readonly id = window.setInterval(() => this.mira(), 120); private clave = ''; private desde = 0;
  private readonly paso = computed(() => PASOS.find((x) => !this.g.p().pasos.has(x)));
  constructor() { effect(() => { if (!this.nav.guia()) this.en.set(null); }); }
  ngOnDestroy(): void { clearInterval(this.id); }
  private mira(): void {
    const paso = this.paso(), p = this.g.partida(); if (!paso || !p || !this.nav.guia() || this.nav.batalla() || this.nav.charla() !== null || this.nav.tarjeta() || this.g.regreso() || document.querySelector('gc-pasos section')) { if (this.en()) this.en.set(null); return; }
    const ruta = paso === 'visita' && p.misVuelos().some((v) => v.mision === 'visita' && !v.vuelta) ? RUTA.colonia : RUTA[paso]; for (const [donde, texto] of ruta) { const r = this.senales.busca(donde); if (!r) continue; const txt = texto === 'ma.falta' ? this.falta(paso) : this.i.t(texto), k = [txt, ...r.map(Math.round)].join(); if (k === this.clave && this.en()) return; this.clave = k; if (txt !== this.en()?.txt) this.desde = performance.now(); const [x, y, w, h] = r, sube = y > innerHeight * 0.32, m = Math.min(140, innerWidth / 2 - 8); this.en.set({ x: x - 5, y: y - 5, w: w + 10, h: h + 10, bx: Math.max(m, Math.min(innerWidth - m, x + w / 2)), by: sube ? y - 17 : y + h + 17, sube, txt }); return; }
    if (this.en()) this.en.set(null);
  }
  /** Un segundo toque en el botón de antes puede caer justo aquí: recién salida no se cierra. */
  protected quita(): void { if (performance.now() - this.desde > 2000) this.nav.guia.set(false); }
  /** Por qué no se puede construir todavía: qué falta y cuándo se tendrá. */
  private falta(paso: Paso): string { const p = this.g.p(), s = p.parcelas[this.nav.sitio() ?? -1], e = s?.e ?? (paso === 'lab' ? 'lab' : paso === 'defensa' ? 'laser' : 'huerto'); if (s && p.pegaObra(this.nav.sitio() ?? 0, e) === 'pega.obras') return this.i.t('ma.obras'); return this.i.falta(p.costeEdificio(e, s?.nv ?? 0)); }
}
