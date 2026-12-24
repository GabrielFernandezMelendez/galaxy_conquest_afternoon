import { afterNextRender, Component, ElementRef, inject, OnDestroy, ViewEncapsulation } from '@angular/core';
import type { Vector3 } from 'three';
import { Juego } from '../../aplicacion/juego';
import type { Planeta } from '../../dominio/galaxia';
import { Navegacion } from '../navegacion';
import { Idioma } from '../idiomas/idioma';

/** Rótulos que siguen a objetos 3D en cada fotograma. Van por DOM directo: por el ciclo de Angular serían demasiadas actualizaciones. */
@Component({ selector: 'gc-rotulos', template: '', encapsulation: ViewEncapsulation.None, styles: `gc-rotulos { position: fixed; inset: 0; overflow: hidden; pointer-events: none; } gc-rotulos > * { position: absolute; left: 0; top: 0; white-space: nowrap; will-change: transform; } .rot { font: 500 14px var(--marca); text-shadow: 0 1px 3px #04101a, 0 0 8px #04101a; } .rot.pac::after { content: ''; display: inline-block; width: 9px; height: 9px; margin-left: 6px; border-radius: 50%; box-shadow: 0 0 0 2px var(--cian), 0 0 8px var(--cian); } .rot.yo { color: #ffc3b1; font-size: 16px; } .pin { pointer-events: auto; min-width: 40px; height: 36px; padding: 0 11px; border-radius: 18px; background: rgb(9 24 56 / 0.78); box-shadow: inset 0 0 0 1px var(--luz), 0 6px 16px rgb(2 8 24 / 0.5); font: 600 15px/36px var(--marca); display: flex; gap: 6px; align-items: center; justify-content: center; } .pin::before { content: ''; position: absolute; inset: -5px; border-radius: 24px; } .pin.obra { background: var(--manteca); color: #3a2503; } .pin.v { background: var(--coral); color: var(--brasa); font-size: 22px; } .pin.sel { outline: 3px solid var(--manteca); } .pin i { width: 8px; height: 8px; border-radius: 50%; background: var(--cian); }` })
export class Rotulos implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement; private readonly nav = inject(Navegacion); private readonly juego = inject(Juego); private readonly i = inject(Idioma);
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
      if (v === 'planeta') { const k = e.vp.cerca; p.parcelas.forEach((s, i) => { const n: Vector3 = e.SIT[i].clone(); if (!e.vp.ve(n, e.cam)) return; const [x, y] = e.proy(n.multiplyScalar(s.e ? 1.07 + k * 0.045 : 1.06)); ver.add('s' + i); const que = s.obra?.e ?? s.e, nom = que ? this.i.t('ed.' + que) : this.i.t('si.libre'); this.pon('s' + i, `pin ${s.obra ? 'obra' : s.e ? 'e' : 'v'} ${this.nav.sitio() === i ? 'sel' : ''}`, s.obra ? this.i.dura(s.obra.fin - p.t) : s.e ? `${innerWidth > 760 ? nom + ' ' : ''}${s.nv}` : '+', x, y - 38 - k * 12, () => this.nav.abreSitio(i), nom); const pin = this.vivos.get('s' + i); if (pin && pin.dataset['g'] !== 'pin-' + s.e) pin.dataset['g'] = 'pin-' + s.e; }); }
      else if (v === 'galaxia') { const D = e.vista.D, sel = this.nav.planeta(), caj: number[][] = [], lista: (Planeta | null)[] = [sel, ...p.jug.filter((j) => !j.vacio).map((j) => j.natal), ...(D < 14 ? p.mios() : []), ...(D < 7.5 ? p.planetas : [])];
        for (const q of lista) { if (!q || ver.has('p' + q.id)) continue; const w = e.px(q); w.y += q.t * 1.9 + D * 0.012; const [x, y, z] = e.proy(w); if (z > 1 || x < 0 || y < 60 || x > innerWidth || y > innerHeight - 80 || (q !== sel && caj.some(([a, b]) => Math.abs(a - x) < 64 && Math.abs(b - y) < 17))) continue; caj.push([x, y]); ver.add('p' + q.id); this.pon('p' + q.id, `rot ${q.de === 0 || q === sel ? 'yo' : ''} ${q.de >= 0 && p.admite(q) ? 'pac' : ''}`, q.natal && q.de > 0 && q !== sel ? p.jug[q.de].n : q.n, x, y); } }
    }
    for (const [k, x] of this.vivos) if (!ver.has(k)) { x.remove(); this.vivos.delete(k); }
  }
}
