import { Component, ElementRef, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { TAMANOS } from '../../dominio/catalogo';
import { limpiaCodigo, Universo } from '../../dominio/galaxia';
import { quienInvita } from '../../dominio/llegada';
import { Icono } from '../atomos/icono';
import { Navegacion } from '../navegacion';
import { Hoja } from '../plantillas/hoja';
import { TPipe } from '../idiomas/idioma';

@Component({ selector: 'gc-unirse', imports: [Hoja, Icono, TPipe], template: `<gc-hoja [titulo]="'unir.t' | t" (atras)="nav.va('inicio')">
  @if (camara()) { <div class="visor"><video #v playsinline muted></video><i></i></div> }<button type="button" class="sec" (click)="camara() ? para() : escanea()"><gc-icono n="qr" [t]="22" />{{ (camara() ? 'unir.para' : 'unir.escanea') | t }}</button><small>{{ (sinCam() ? 'unir.sincam' : 'unir.apunta') | t }}</small>
  <form class="pila s" (submit)="$event.preventDefault(); busca(c.value)"><label for="cod">{{ 'unir.codigo' | t }}</label><input #c id="cod" class="campo cod" maxlength="60" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="LUNA-7Q4K2" [value]="nav.codigo()" /><button type="submit" class="sec" [disabled]="espera()">{{ (espera() ? 'unir.buscando' : 'unir.buscar') | t }}</button></form>
  @if (error()) { <p class="error">{{ error() | t }}</p> }
  @if (u(); as x) { <div class="dato"><b>{{ x.nombre }}</b><small>{{ 'unir.sitios' | t: { n: n(), m: plazas(x), dia: dia(x) } }}</small></div><button type="button" class="go" [disabled]="espera()" (click)="entra(x)">{{ 'unir.entrar' | t }}</button> }
  @else if (abiertos().length) { <div class="pila s"><h3>{{ 'unir.abiertos' | t }}</h3>@for (a of abiertos(); track a.codigo) { <button type="button" class="dato ab" (click)="busca(a.codigo)"><b>{{ a.nombre }}</b><small>{{ 'tam.' + a.tamano + '.d' | t }}</small></button> }</div> }</gc-hoja>`,
  styles: `label { font: 600 17px/1.2 var(--marca); } .cod { text-align: center; font-size: 24px; letter-spacing: 0.06em; text-transform: uppercase; } .ab { text-align: left; } .visor { position: relative; height: 240px; border-radius: 22px; overflow: hidden; background: #030c22; } video { width: 100%; height: 100%; object-fit: cover; } .visor i { position: absolute; inset: 26px 60px; border: 4px solid var(--manteca); border-radius: 20px; }` })
export class Unirse implements OnDestroy {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); private readonly v = viewChild<ElementRef<HTMLVideoElement>>('v'); private flujo: MediaStream | null = null;
  protected readonly camara = signal(false); protected readonly sinCam = signal(false); protected readonly error = signal(''); protected readonly espera = signal(false); protected readonly u = signal<Universo | null>(null); protected readonly n = signal(0); protected readonly abiertos = signal<Universo[]>([]);
  constructor() { if (this.nav.codigo()) void this.busca(this.nav.codigo()); this.g.red.abiertos().then((l) => this.abiertos.set(l), () => undefined); }
  ngOnDestroy(): void { this.para(); }
  protected plazas(x: Universo): number { return TAMANOS[x.tamano].plazas; } protected dia(x: Universo): number { return Math.min(42, Math.floor(((Date.now() - x.creado) / 86400000) * x.ritmo) + 1); }
  protected async busca(texto: string): Promise<void> {
    this.u.set(null); this.error.set(''); const c = limpiaCodigo(texto); if (!c) return this.error.set('unir.nada'); if (c !== this.nav.codigo() || /[?&]de=/.test(texto)) this.nav.invita.set(quienInvita(texto)); this.nav.codigo.set(c); this.espera.set(true);
    try { const x = await this.g.red.busca(c); if (x) { this.n.set(await this.g.red.cuantos(c)); this.u.set(x); } else this.error.set(this.g.red.online ? 'unir.nada' : 'unir.local'); } catch { this.error.set('unir.error'); } this.espera.set(false);
  }
  protected async entra(x: Universo): Promise<void> { this.espera.set(true); try { if (await this.g.entra(x, this.nav.invita())) { this.nav.codigo.set(''); this.nav.invita.set(null); this.nav.va('juego'); this.nav.ve('planeta'); } else this.error.set('unir.lleno'); } catch { this.error.set('unir.error'); } this.espera.set(false); }
  protected async escanea(): Promise<void> {
    try { this.flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { this.sinCam.set(true); return; } this.camara.set(true); const { default: jsQR } = await import('jsqr'), lz = document.createElement('canvas'), x = lz.getContext('2d', { willReadFrequently: true });
    const mira = () => { const v = this.v()?.nativeElement; if (!this.camara() || !x) return; if (v && !v.srcObject) { v.srcObject = this.flujo; void v.play(); } if (v?.videoWidth) { lz.width = 480; lz.height = Math.round((480 * v.videoHeight) / v.videoWidth); x.drawImage(v, 0, 0, lz.width, lz.height); const d = x.getImageData(0, 0, lz.width, lz.height), q = jsQR(d.data, d.width, d.height), c = q && limpiaCodigo(q.data); if (c) { this.para(); this.g.sonido.suena('aviso'); void this.busca(q.data); return; } } setTimeout(mira, 180); }; mira();
  }
  protected para(): void { this.camara.set(false); this.flujo?.getTracks().forEach((t) => t.stop()); this.flujo = null; }
}
