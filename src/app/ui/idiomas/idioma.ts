import { inject, Injectable, Pipe, PipeTransform } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { Coste } from '../../dominio/catalogo';
import type { Noticia } from '../../dominio/partida';
import { en } from './en';
import { Clave, es } from './es';

type Datos = Record<string, string | number>;
@Injectable({ providedIn: 'root' })
export class Idioma {
  private readonly juego = inject(Juego);
  get actual(): 'es' | 'en' { return this.juego.perfil().idioma; }
  t(clave: string, d: Datos = {}): string { const m = (this.actual === 'es' ? es : en)[clave as Clave] ?? clave; return m.replace(/\{(\w+)\}/g, (_, k: string) => String(d[k] ?? '')); }
  noticia(n: Noticia): string { const p: Datos = { ...n.p }; if (p['edificio']) p['edificio'] = this.t('ed.' + p['edificio']); for (const k of ['recurso', 'otro']) if (p[k]) p[k] = this.t('r.' + p[k]).toLowerCase(); if (p['destino']) p['destino'] = this.t('ex.' + p['destino']); if (p['habitante']) p['habitante'] = this.t('ha.' + p['habitante']); if (p['piso']) p['piso'] = this.t('fr.p.' + p['piso']); if (p['reliquia']) p['reliquia'] = this.t('rq.' + p['reliquia']); if (p['nave']) p['nave'] = this.t('na.' + p['nave']); if (p['caza']) p['caza'] = this.t('ca.' + p['caza']); if (p['saber']) p['saber'] = this.t('s.' + p['saber']); if (p['doctrina']) p['doctrina'] = this.t('do.' + p['doctrina']); if (p['tipo']) p['tipo'] = this.t('rel.' + p['tipo']).toLowerCase(); return this.t(n.clave, p); }
  /** Qué falta para pagar algo y cuándo se tendrá. Cadena vacía si ya se puede. */
  falta(c: Coste): string {
    const x = this.juego.p().falta(c); if (!x.cosecha && !x.cristal) return '';
    return `${this.t(x.cosecha && x.cristal ? 'fa.dos' : x.cosecha ? 'fa.cosecha' : 'fa.cristal', { a: this.num(x.cosecha), b: this.num(x.cristal) })} ${x.min < Infinity ? this.t('fa.cuando', { t: this.dura(x.min) }) : this.t('fa.nunca')}`;
  }
  num(v: number, dec = 0): string { const l = this.actual === 'es' ? 'es-ES' : 'en-GB'; for (const [k, s] of [[1e6, 'M'], [1e4, 'k']] as const) if (v >= k) return (v / (s === 'M' ? 1e6 : 1e3)).toLocaleString(l, { maximumFractionDigits: 1 }) + s; return (dec ? v : Math.floor(v)).toLocaleString(l, { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  /** Producción: con decimales solo cuando es pequeña. */
  cada(v: number): string { return this.num(v, v < 10 ? 1 : 0); }
  pct(v: number): string { return this.num(v, 1) + (this.actual === 'es' ? ' %' : '%'); }
  /** Cuenta atrás de un combate: minutos y segundos */
  reloj(seg: number): string { const s = Math.max(0, Math.round(seg)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  private fecha(t: number): Date { const u = this.juego.partida()?.universo; return new Date(Math.round(((u?.creado ?? 0) + (t / (u?.ritmo ?? 1)) * 60000) / 1000) * 1000); }
  /** Hora de reloj, en la zona de quien juega, de un momento de la partida. */
  horaDe(t: number): string { return this.fecha(t).toLocaleTimeString(this.actual === 'es' ? 'es-ES' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }); }
  /** Lo mismo, con el día de la semana si no fue hoy ni anoche. */
  cuando(t: number): string { const f = this.fecha(t); return (Date.now() - f.getTime() > 72e6 ? f.toLocaleDateString(this.actual === 'es' ? 'es-ES' : 'en-GB', { weekday: 'short' }) + ' ' : '') + this.horaDe(t); }
  /** Hoy, ayer o el día de la semana de un momento de la partida. */
  dia(t: number): string { const f = this.fecha(t), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(f).setHours(0, 0, 0, 0)) / 864e5); if (n < 2) return this.t(n < 1 ? 'hoy' : 'ayer'); const d = f.toLocaleDateString(this.actual === 'es' ? 'es-ES' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); return d[0].toUpperCase() + d.slice(1); }
  /** Minutos de juego a tiempo real, que es lo que espera el jugador. */
  dura(min: number, ritmo = this.juego.partida()?.universo.ritmo ?? 1): string { const s = Math.max(0, Math.ceil((min * 60) / ritmo)); if (s < 90) return `${s} s`; const m = Math.ceil(s / 60); if (m < 60) return `${m} min`; if (m < 2880) return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; return `${Math.round(m / 1440)} ${this.actual === 'es' ? 'días' : 'days'}`; }
}
/** Uso: `'crear.t' | t` o `'ini.dia' | t: { dia: 3 }`. Impuro para seguir los cambios de idioma. */
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform { private readonly i = inject(Idioma); transform(c: string, d?: Datos): string { return this.i.t(c, d); } }
