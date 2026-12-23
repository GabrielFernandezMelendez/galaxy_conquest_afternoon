import { Component, computed, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { Tamano } from '../../dominio/catalogo';
import { Selector } from '../moleculas/selector';
import { Navegacion } from '../navegacion';
import { Hoja } from '../plantillas/hoja';
import { Idioma, TPipe } from '../idiomas/idioma';

@Component({ selector: 'gc-crear', imports: [Hoja, Selector, TPipe], template: `<gc-hoja [titulo]="'crear.t' | t" (atras)="nav.va('inicio')">
  <div class="pila s"><label for="nom">{{ 'crear.nombre' | t }}</label><input id="nom" class="campo" maxlength="24" [value]="nombre()" (input)="nombre.set($any($event.target).value)" /></div>
  <div class="pila s"><h3>{{ 'crear.tam' | t }}</h3><gc-selector [ops]="tams()" [v]="tam()" (vChange)="tam.set($any($event))" /><small>{{ 'tam.' + tam() + '.d' | t }}</small></div>
  <div class="pila s"><h3>{{ 'crear.ritmo' | t }}</h3><gc-selector [ops]="ritmos()" [(v)]="ritmo" /><small>{{ 'ritmo.' + ritmo() + '.d' | t }}</small></div>
  @if (g.red.modo === 'servidor') { <div class="pila s"><h3>{{ 'crear.quien' | t }}</h3><gc-selector [ops]="quienes()" [(v)]="quien" /></div> }
  <button type="button" class="bots" role="switch" [attr.aria-checked]="bots()" (click)="bots.set(!bots())"><span><b>{{ 'crear.bots' | t }}</b><small>{{ 'crear.bots.d' | t }}</small></span><i></i></button>
  @if (error()) { <p class="error">{{ 'crear.error' | t }}</p> }<button type="button" class="go" [disabled]="espera()" (click)="crea()">{{ 'crear.ya' | t }}</button></gc-hoja>`,
  styles: `label { font: 600 17px/1.2 var(--marca); } .bots { display: flex; justify-content: space-between; align-items: center; gap: 14px; text-align: left; min-height: 48px; } .bots b { display: block; font: 600 17px/1.2 var(--marca); } .bots i { position: relative; width: 62px; height: 34px; border-radius: 17px; background: var(--cristal-3); box-shadow: inset 0 0 0 1px var(--filo); flex: none; } .bots i::after { content: ''; position: absolute; left: 4px; top: 4px; width: 26px; height: 26px; border-radius: 50%; background: var(--tinta-2); transition: translate 0.2s; } .bots[aria-checked='true'] i { background: rgb(116 228 245 / 0.35); } .bots[aria-checked='true'] i::after { translate: 28px 0; background: var(--coral); }` })
export class Crear {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); private readonly i = inject(Idioma); protected readonly nombre = signal(this.i.t('crear.def')); protected readonly tam = signal<Tamano>('pequeno'); protected readonly ritmo = signal('30'); protected readonly quien = signal('codigo'); protected readonly bots = signal(true); protected readonly error = signal(false); protected readonly espera = signal(false);
  protected readonly tams = computed(() => ['pequeno', 'grande'].map((v) => ({ v, n: this.i.t('tam.' + v) }))); protected readonly ritmos = computed(() => ['30', '1'].map((v) => ({ v, n: this.i.t('ritmo.' + v) }))); protected readonly quienes = computed(() => ['codigo', 'todos'].map((v) => ({ v, n: this.i.t('quien.' + v) })));
  protected async crea(): Promise<void> { this.espera.set(true); this.error.set(false); try { await this.g.crea({ nombre: this.nombre().trim() || this.i.t('crear.def'), tamano: this.tam(), ritmo: Number(this.ritmo()), bots: this.bots(), abierto: this.quien() === 'todos' }); this.nav.va('juego'); this.nav.ve('planeta'); } catch { this.error.set(true); } this.espera.set(false); }
}
