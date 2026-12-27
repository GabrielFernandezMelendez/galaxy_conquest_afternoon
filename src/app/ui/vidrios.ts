import { Injectable } from '@angular/core';

const MAXIMO = 48, MARGEN = 8;
// De lo que queda más abajo a lo que queda más arriba. Cada panel oculta lo que tapa de los niveles anteriores: si dos que se abren juntos comparten nivel, se leen uno a través del otro
const NIVELES = ['.hoja, gc-panel', '.velo, .encima, gc-charla, gc-desenlace', 'gc-diario, gc-tarjeta, gc-registro, gc-reliquias, gc-faro, gc-llegada'] as const;
export type Nivel = 0 | 1 | 2 | 3;
/** 0, fijo en la pantalla; 1, hojas y fichas; 2, lo que se abre sobre una hoja, como la charla; 3, encima de todo. */
export const nivelDe = (e: Element): Nivel => { for (let i = NIVELES.length; i; i--) if (e.closest(NIVELES[i - 1])) return i as Nivel; return 0; };
interface Ficha { recortes: HTMLElement[]; radio: number; dentro: boolean; nivel: Nivel; tapado: boolean }

/** Sabe dónde están los paneles de cristal en cada fotograma. El desenfoque de detrás lo pinta la escena 3D, no el navegador. */
@Injectable({ providedIn: 'root' })
export class Vidrios {
  readonly datos = new Float32Array(MAXIMO * 5); n = 0; private quien: Element[] = []; private hay = false;
  // Lista viva: el navegador la mantiene al día sin tener que buscar
  private readonly todos = document.getElementsByClassName('vidrio'); private fichas = new WeakMap<Element, Ficha>();
  constructor() { addEventListener('resize', () => { this.fichas = new WeakMap(); }); }

  /** Lo que no cambia de un panel: su redondeo, qué lo recorta y si va dentro de otro panel (entonces ya tiene el fondo desenfocado) */
  private ficha(e: Element): Ficha {
    let f = this.fichas.get(e); if (f) return f; const recortes: HTMLElement[] = []; let dentro = false;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { if (p.classList.contains('vidrio')) dentro = true; if (getComputedStyle(p).overflow !== 'visible') recortes.push(p); }
    f = { recortes, dentro, nivel: nivelDe(e), tapado: false, radio: parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0 }; if (getComputedStyle(e).borderTopLeftRadius.endsWith('%')) f.radio = 999; this.fichas.set(e, f); return f;
  }
  lee(): void {
    let n = 0; const d = this.datos, quien = this.quien; let hay = false;
    for (let i = 0; i < this.todos.length && n < MAXIMO; i++) {
      const e = this.todos[i], f = this.ficha(e); if (f.dentro) continue; const r = e.getBoundingClientRect(); let x = r.left, y = r.top, a = r.right, b = r.bottom; if (a - x < 1 || b - y < 1) continue;
      for (const c of f.recortes) { const q = c.getBoundingClientRect(); x = Math.max(x, q.left); y = Math.max(y, q.top); a = Math.min(a, q.right); b = Math.min(b, q.bottom); }
      if (a - x < 1 || b - y < 1 || a < 0 || b < 0 || x > innerWidth || y > innerHeight) continue;
      const k = n++ * 5; d[k] = x; d[k + 1] = y; d[k + 2] = a - x; d[k + 3] = b - y; d[k + 4] = f.radio; quien[n - 1] = e; if (f.nivel) hay = true;
    }
    this.n = hay || this.hay ? this.quitaTapados(n) : n; this.hay = hay;
  }
  /** Un panel abierto es translúcido: lo que queda casi entero detrás se oculta para que no se transparente. Devuelve cuántos quedan */
  private quitaTapados(n: number): number {
    const d = this.datos, l = this.quien, cubre = (i: number, j: number) => { const a = i * 5, b = j * 5, w = Math.min(d[a] + d[a + 2], d[b] + d[b + 2]) - Math.max(d[a], d[b]), h = Math.min(d[a + 1] + d[a + 3], d[b + 1] + d[b + 3]) - Math.max(d[a + 1], d[b + 1]); return w > 0 && h > 0 && w * h > 0.55 * d[a + 2] * d[a + 3]; };
    const tapado = Array.from({ length: n }, (_, i) => { const f = this.ficha(l[i]); let t = false; for (let j = 0; j < n && !t; j++) t = this.ficha(l[j]).nivel > f.nivel && cubre(i, j); if (t !== f.tapado) { f.tapado = t; l[i].classList.toggle('tapado', t); } return t; });
    let m = 0; for (let i = 0; i < n; i++) if (!tapado[i]) { if (m !== i) d.copyWithin(m * 5, i * 5, i * 5 + 5); m++; } return m;
  }
  /** ¿Hay un panel sobre este punto? Los rótulos de la escena que caen detrás no se pintan. */
  tapa(x: number, y: number): boolean { const d = this.datos; for (let i = 0, k = 0; i < this.n; i++, k += 5) if (x > d[k] - MARGEN && y > d[k + 1] - MARGEN && x < d[k] + d[k + 2] + MARGEN && y < d[k + 1] + d[k + 3] + MARGEN) return true; return false; }
}
