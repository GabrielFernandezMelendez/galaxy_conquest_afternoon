import { inject, Injectable } from '@angular/core';
import { Juego } from '../aplicacion/juego';
import { NAVES } from '../dominio/catalogo';
import { distancia, Planeta } from '../dominio/galaxia';
import { Navegacion } from './navegacion';

export type Caja = readonly [x: number, y: number, ancho: number, alto: number];
/** Paneles con desplazamiento propio: si lo que se busca está fuera de su parte visible, se lleva hasta ella. */
const CON_RUEDA = 'aside, .desliza, .hoja, gc-charla section, gc-encargos section, gc-hoja section';

/**
 * Encuentra en la pantalla lo que hay que señalar. Admite un selector CSS o un planeta del mapa: `@libre`, `@colonia`, `@vecino` y `@pacto`.
 * `@colono ` delante de un selector lo busca solo si se está pisando una colonia propia.
 */
@Injectable({ providedIn: 'root' })
export class Senales {
  private readonly nav = inject(Navegacion); private readonly g = inject(Juego);
  busca(d: string): Caja | null {
    const p = this.g.p(); if (d.startsWith('@colono ')) { if (p.mundo === p.natal || p.mundo.de !== 0 || this.nav.vista() !== 'planeta') return null; d = d.slice(8); }
    if (d.startsWith('@')) { const e = this.nav.escena(), q = this.nav.vista() === 'galaxia' && !this.nav.planeta() ? this.planeta(d) : null; if (!e || !q) return null; const [x, y, z] = e.proy(e.px(q)); if (z > 1 || x < 20 || y < 90 || x > innerWidth - 20 || y > innerHeight - 110) { e.ve(q); return null; } return [x - 24, y - 24, 48, 48]; }
    // De varias parcelas libres, la más centrada
    const l = [...document.querySelectorAll<HTMLElement>(d)], alCentro = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - innerWidth / 2, r.top + r.height / 2 - innerHeight / 2); }; if (l.length > 1 && l[0].matches('.pin')) l.sort((a, b) => alCentro(a) - alCentro(b));
    for (const e of l) { const r = e.getBoundingClientRect(); if (r.width && this.asoma(e, r)) { e.scrollIntoView({ block: 'center', inline: 'center' }); return null; } if (r.width && r.bottom > 40 && r.top < innerHeight - 10 && r.right > 0 && r.left < innerWidth) return [r.left, r.top, r.width, r.height]; } return null;
  }
  /** ¿Se sale de la parte visible de alguno de los paneles que lo contienen? Un panel puede ir dentro de otro, y su pie fijo tapa lo de abajo. */
  private asoma(e: HTMLElement, r: DOMRect): boolean { for (let p = e.parentElement?.closest(CON_RUEDA); p; p = p.parentElement?.closest(CON_RUEDA)) { const c = p.getBoundingClientRect(), pie = p.querySelector('.pie'), q = pie && !pie.contains(e) && getComputedStyle(pie).position === 'sticky' ? pie.getBoundingClientRect() : null, suelo = q && Math.abs(q.bottom - c.bottom) < 24 ? q.top + 8 : c.bottom; if (getComputedStyle(p).overflowY !== 'visible' && p.scrollHeight > p.clientHeight + 2 && r.height < suelo - c.top && (r.bottom > suelo + 2 || r.top < c.top || r.left < c.left || r.right > c.right + 2)) return true; if (p.matches('.desliza') && (r.left < c.left || r.right > c.right + 2)) return true; } return false; }
  private planeta(d: string): Planeta | undefined {
    const p = this.g.p(); if (d === '@libre') return this.nav.libreCercano(); if (d === '@colonia') return p.mios().find((q) => !q.natal);
    // El vecino más cercano; si no se llega, el planeta libre que más acerca a él
    const cerca = p.planetas.filter((q) => q.de > 0 && (d !== '@pacto' || (!q.natal && p.admite(q)))).sort((a, b) => p.lejos(a) - p.lejos(b))[0], llega = Math.max(0, ...NAVES.filter((n) => p.naves[n.id]).map((n) => n.alcance)); if (!cerca || p.lejos(cerca) <= llega) return cerca;
    return p.planetas.filter((q) => q.de < 0 && !q.va && !q.reservado && p.lejos(q) <= llega).sort((a, b) => distancia(a, cerca) - distancia(b, cerca))[0];
  }
}
