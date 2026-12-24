import { afterNextRender, Component, ElementRef, inject, OnDestroy, ViewEncapsulation } from '@angular/core';
import type { Vector3 } from 'three';
import { Juego } from '../../aplicacion/juego';
import { DEFENSAS } from '../../dominio/catalogo';
import type { Planeta } from '../../dominio/galaxia';
import { Navegacion } from '../navegacion';
import { Vidrios } from '../vidrios';
import { Idioma } from '../idiomas/idioma';

const DEF = new Set<string>(DEFENSAS);

/** Rótulos que siguen a objetos 3D en cada fotograma. Van por DOM directo: por el ciclo de Angular serían demasiadas actualizaciones. */
@Component({ selector: 'gc-rotulos', template: '', encapsulation: ViewEncapsulation.None, styles: `gc-rotulos { position: fixed; inset: 0; overflow: hidden; pointer-events: none; } gc-rotulos > * { position: absolute; left: 0; top: 0; white-space: nowrap; will-change: transform; } .rot { font: 500 14px var(--marca); text-shadow: 0 1px 3px #04101a, 0 0 8px #04101a; } .rot.pac::after { content: ''; display: inline-block; width: 9px; height: 9px; margin-left: 6px; border-radius: 50%; box-shadow: 0 0 0 2px var(--cian), 0 0 8px var(--cian); } .rot.yo { color: #ffc3b1; font-size: 16px; } .pin { pointer-events: auto; min-width: 40px; height: 36px; padding: 0 11px; border-radius: 18px; background: rgb(9 24 56 / 0.78); box-shadow: inset 0 0 0 1px var(--luz), 0 6px 16px rgb(2 8 24 / 0.5); font: 600 15px/36px var(--marca); display: flex; gap: 6px; align-items: center; justify-content: center; } .pin::before { content: ''; position: absolute; inset: -5px; border-radius: 24px; } .pin.obra { background: var(--manteca); color: #3a2503; } .pin.v { background: var(--coral); color: var(--brasa); font-size: 22px; } .pin.sel { outline: 3px solid var(--manteca); } .pin.ajeno { pointer-events: none; background: rgb(9 24 56 / 0.62); height: 30px; line-height: 30px; font-size: 14px; } .pin.ajeno i { background: var(--tinta-2); } .pin.arma { box-shadow: inset 0 0 0 1.5px rgb(255 125 92 / 0.85), 0 6px 16px rgb(2 8 24 / 0.5); } .pin.arma i { background: var(--coral); } .pin.vivo { background: rgb(92 24 22 / 0.88); box-shadow: inset 0 0 0 1.5px var(--coral), 0 6px 18px rgb(255 80 50 / 0.35); font-variant-numeric: tabular-nums; } .pin.vivo i { background: var(--coral); animation: gclate 1.2s ease-in-out infinite; } @keyframes gclate { 50% { opacity: 0.2; } } .pin i { width: 8px; height: 8px; border-radius: 50%; background: var(--cian); }` })
export class Rotulos implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement; private readonly nav = inject(Navegacion); private readonly vidrios = inject(Vidrios); private readonly juego = inject(Juego); private readonly i = inject(Idioma);
  private readonly vivos = new Map<string, HTMLElement>(); private id = 0;
  constructor() { afterNextRender(() => { const f = () => { this.id = requestAnimationFrame(f); this.pinta(); }; f(); }); }
  ngOnDestroy(): void { cancelAnimationFrame(this.id); }
  private pon(k: string, clase: string, txt: string, x: number, y: number, toca?: () => void, ayuda = ''): void {
    let e = this.vivos.get(k); if (!e) { e = document.createElement(toca ? 'button' : 'span'); if (toca) e.addEventListener('click', toca); this.el.append(e); this.vivos.set(k, e); }
    if (e.className !== clase) e.className = clase; if (e.dataset['t'] !== txt) { e.dataset['t'] = txt; e.textContent = txt; if (clase.startsWith('pin') && !clase.includes(' v')) e.prepend(document.createElement('i')); } if (ayuda && e.ariaLabel !== ayuda) e.ariaLabel = ayuda; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
  }
  private pinta(): void {
    const e = this.nav.escena(), p = this.juego.partida(), v = this.nav.vista(), ver = new Set<string>();
    if (e && p && this.nav.pagina() === 'juego' && !this.nav.tarjeta() && !this.nav.batalla()) {
      if (v === 'planeta') { const k = e.vp.cerca, mio = p.mundo.de === 0; if (!this.nav.combate()) p.parcelas.forEach((s, i) => { if (!mio && !s.e) return; const n: Vector3 = e.SIT[i].clone(); if (!e.vp.ve(n, e.cam)) return; const [x, y] = e.proy(n.multiplyScalar(s.e ? 1.07 + k * 0.045 : 1.06)); if (this.vidrios.tapa(x, y - 38 - k * 12)) return; ver.add('s' + i); const que = s.obra?.e ?? s.e; if (!mio) { this.pon('s' + i, `pin e ajeno ${DEF.has(que ?? '') ? 'arma' : ''}`, `${innerWidth > 760 ? this.i.t('ed.' + que) + ' ' : ''}${s.nv}`, x, y - 38 - k * 12, undefined, this.i.t('ed.' + que)); return; } const nom = que ? this.i.t('ed.' + que) : this.i.t('si.libre'); this.pon('s' + i, `pin ${s.obra ? 'obra' : s.e ? 'e' : 'v'} ${this.nav.sitio() === i ? 'sel' : ''}`, s.obra ? this.i.dura(s.obra.fin - p.t) : s.e ? `${innerWidth > 760 ? nom + ' ' : ''}${s.nv}` : '+', x, y - 38 - k * 12, () => this.nav.abreSitio(i), nom); const pin = this.vivos.get('s' + i); if (pin && pin.dataset['g'] !== 'pin-' + s.e) pin.dataset['g'] = 'pin-' + s.e; }); }
      else if (v === 'galaxia') { const D = e.vista.D, sel = this.nav.planeta(), caj: number[][] = [], lista: (Planeta | null)[] = [sel, ...p.jug.filter((j) => !j.vacio).map((j) => j.natal), ...(D < 14 ? p.mios() : []), ...(D < 7.5 ? p.planetas : [])];
        for (const b of p.combates) { const q = p.planetas[b.planeta], w = e.px(q); w.y -= q.t * 1.5 + D * 0.02; const [x, y, z] = e.proy(w); if (z > 1 || x < 0 || y < 60 || x > innerWidth || y > innerHeight - 80 || this.vidrios.tapa(x, y + 10)) continue; ver.add('b' + b.id); this.pon('b' + b.id, 'pin vivo', this.i.t('as.pin', { t: this.i.reloj(((p.finDe(b) - p.t) * 60) / p.universo.ritmo) }), x, y + 10, () => this.nav.acude(b)); }
        for (const q of lista) { if (!q || ver.has('p' + q.id)) continue; const w = e.px(q); w.y += q.t * 1.9 + D * 0.012; const [x, y, z] = e.proy(w); if (z > 1 || x < 0 || y < 60 || x > innerWidth || y > innerHeight - 80 || this.vidrios.tapa(x, y) || (q !== sel && caj.some(([a, b]) => Math.abs(a - x) < 64 && Math.abs(b - y) < 17))) continue; caj.push([x, y]); ver.add('p' + q.id); this.pon('p' + q.id, `rot ${q.de === 0 || q === sel ? 'yo' : ''} ${q.de >= 0 && p.admite(q) ? 'pac' : ''}`, q.natal && q.de > 0 && q !== sel ? p.jug[q.de].n : q.n, x, y); } }
    }
    for (const [k, x] of this.vivos) if (!ver.has(k)) { x.remove(); this.vivos.delete(k); }
  }
}
