import { Component, computed, effect, inject, OnDestroy, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { NAVES } from '../../dominio/catalogo';
import { distancia, Planeta } from '../../dominio/galaxia';
import { Paso, PASOS } from '../../dominio/partida';
import { Icono } from '../atomos/icono';
import { Navegacion } from '../navegacion';
import { Idioma, TPipe } from '../idiomas/idioma';

// De lo más concreto a lo más general: se señala lo primero que esté en pantalla. `@` busca un planeta del mapa
const RUTA: Record<Paso, [donde: string, texto: string][]> = {
  lab: [['[data-g=ed-lab]:not(:disabled)', 'ma.lab'], ['[data-g=t-prod][aria-pressed=false]', 'ma.prod'], ['.pin.v', 'ma.parcela'], ['[data-g=nav-planeta]', 'ma.planeta']],
  mejora: [['[data-g=mejora]:not(:disabled)', 'ma.mejora'], ['[data-g=mejora]:disabled', 'ma.falta'], ['[data-g=pin-huerto].e', 'ma.huerto'], ['.pin.e', 'ma.edificio'], ['[data-g=nav-planeta]', 'ma.planeta']],
  nave: [['[data-g=lanza]:not(:disabled)', 'ma.lanza'], ['@libre', 'ma.libre'], ['[data-g=nav-galaxia]', 'ma.galaxia']],
  colonia: [['.ran button', 'ma.viaje'], ['[data-g=nav-galaxia]', 'ma.galaxia']],
  pisa: [['@colono [data-g=opcion]:not(:disabled)', 'ma.elige'], ['@colono .pin.v', 'ma.parcela'], ['[data-g=entra]', 'ma.entra'], ['@colonia', 'ma.colonia'], ['[data-g=nav-galaxia]', 'ma.galaxia']],
  saber: [['[data-g=estudia]:not(:disabled)', 'ma.estudia'], ['[data-g=saber-ya]', 'ma.saber'], ['[data-g=saber]', 'ma.sinsaber'], ['[data-g=nav-saber]', 'ma.navsaber']],
  visita: [['[data-g=lanza]:not(:disabled)', 'ma.visita'], ['@vecino', 'ma.vecino'], ['[data-g=nav-galaxia]', 'ma.galaxia']],
  defensa: [['[data-g=ed-laser]:not(:disabled)', 'ma.laser'], ['[data-g=t-def][aria-pressed=false]', 'ma.def'], ['.pin.v', 'ma.parcela'], ['[data-g=nav-planeta]', 'ma.planeta']],
};
/** Señala dónde tocar para completar el paso del tutorial. No bloquea nada: se puede ignorar o apagar. */
@Component({ selector: 'gc-mano', imports: [Icono, TPipe], template: `@if (en(); as e) { <i class="aro" [style.left.px]="e.x" [style.top.px]="e.y" [style.width.px]="e.w" [style.height.px]="e.h"></i><p class="vidrio" [class.sube]="e.sube" [style.left.px]="e.bx" [style.top.px]="e.by"><span>{{ e.txt }}</span><button type="button" (click)="nav.guia.set(false)" [attr.aria-label]="'ma.quita' | t"><gc-icono n="x" [t]="15" /></button></p> }`,
  styles: `:host { position: fixed; inset: 0; z-index: 8; pointer-events: none; } .aro { position: absolute; border-radius: 24px; box-shadow: 0 0 0 3px var(--manteca), 0 0 26px 5px rgb(255 215 122 / 0.55); animation: late 1.4s ease-in-out infinite; } p { position: absolute; translate: -50% 0; width: max-content; max-width: 262px; display: flex; align-items: center; gap: 4px; padding: 5px 5px 5px 15px; border-radius: 18px; --cristal: rgb(60 42 20 / 0.86); border-color: rgb(255 215 122 / 0.75); color: #fff1cf; font: 600 15px/1.25 var(--marca); } p span { padding: 5px 0; } p.sube { translate: -50% -100%; } button { pointer-events: auto; width: 36px; height: 36px; display: grid; place-items: center; flex: none; border-radius: 50%; } @keyframes late { 50% { scale: 1.07; box-shadow: 0 0 0 3px var(--manteca), 0 0 34px 12px rgb(255 215 122 / 0.3); } }` })
export class Mano implements OnDestroy {
  protected readonly nav = inject(Navegacion); private readonly g = inject(Juego); private readonly i = inject(Idioma); protected readonly en = signal<{ x: number; y: number; w: number; h: number; bx: number; by: number; sube: boolean; txt: string } | null>(null); private readonly id = window.setInterval(() => this.mira(), 120); private clave = '';
  private readonly paso = computed(() => PASOS.find((x) => !this.g.p().pasos.has(x)));
  constructor() { effect(() => { if (!this.nav.guia()) this.en.set(null); }); }
  ngOnDestroy(): void { clearInterval(this.id); }
  private mira(): void {
    const paso = this.paso(), p = this.g.partida(); if (!paso || !p || !this.nav.guia() || !this.g.perfil().bienvenida || this.nav.batalla() || this.nav.charla() !== null || this.nav.tarjeta() || this.g.regreso() || document.querySelector('gc-tutorial section')) { if (this.en()) this.en.set(null); return; }
    for (const [donde, texto] of RUTA[paso]) { const r = this.busca(donde); if (!r) continue; const k = [texto, ...r.map(Math.round)].join(); if (k === this.clave && this.en()) return; this.clave = k; const [x, y, w, h] = r, sube = y > innerHeight * 0.32, m = Math.min(140, innerWidth / 2 - 8); this.en.set({ x: x - 5, y: y - 5, w: w + 10, h: h + 10, bx: Math.max(m, Math.min(innerWidth - m, x + w / 2)), by: sube ? y - 17 : y + h + 17, sube, txt: this.i.t(texto) }); return; }
    if (this.en()) this.en.set(null);
  }
  private busca(d: string): [number, number, number, number] | null {
    const p = this.g.p(); if (d.startsWith('@colono ')) { if (p.mundo === p.natal || p.mundo.de !== 0 || this.nav.vista() !== 'planeta') return null; d = d.slice(8); }
    if (d.startsWith('@')) { const e = this.nav.escena(), q = this.nav.vista() === 'galaxia' && !this.nav.planeta() ? this.planeta(d) : null; if (!e || !q) return null; const [x, y, z] = e.proy(e.px(q)); if (z > 1 || x < 20 || y < 90 || x > innerWidth - 20 || y > innerHeight - 110) { e.ve(q); return null; } return [x - 24, y - 24, 48, 48]; }
    for (const e of document.querySelectorAll<HTMLElement>(d)) { const r = e.getBoundingClientRect(), caja = e.closest('aside, .desliza, .hoja')?.getBoundingClientRect(); if (caja && r.width && (r.bottom > caja.bottom + 2 || r.top < caja.top || r.left < caja.left || r.right > caja.right + 2)) { e.scrollIntoView({ block: 'center', inline: 'center' }); return null; } if (r.width && r.bottom > 40 && r.top < innerHeight - 10 && r.right > 0 && r.left < innerWidth) return [r.left, r.top, r.width, r.height]; } return null;
  }
  private planeta(d: string): Planeta | undefined {
    const p = this.g.p(); if (d === '@libre') return this.nav.libreCercano(); if (d === '@colonia') return p.mios().find((q) => !q.natal);
    // El vecino más cercano; si no se llega, el planeta libre que más acerca a él
    const cerca = p.planetas.filter((q) => q.de > 0).sort((a, b) => p.lejos(a) - p.lejos(b))[0], llega = Math.max(0, ...NAVES.filter((n) => p.naves[n.id]).map((n) => n.alcance)); if (!cerca || p.lejos(cerca) <= llega) return cerca;
    return p.planetas.filter((q) => q.de < 0 && !q.va && !q.reservado && p.lejos(q) <= llega).sort((a, b) => distancia(a, cerca) - distancia(b, cerca))[0];
  }
}
