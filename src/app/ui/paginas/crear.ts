import { Component, computed, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import type { Tamano } from '../../dominio/catalogo';
import { maxRobots } from '../../dominio/galaxia';
import { Deslizador } from '../moleculas/deslizador';
import { Selector } from '../moleculas/selector';
import { Navegacion } from '../navegacion';
import { Hoja } from '../plantillas/hoja';
import { Idioma, TPipe } from '../idiomas/idioma';

@Component({ selector: 'gc-crear', imports: [Deslizador, Hoja, Selector, TPipe], template: `<gc-hoja [titulo]="'crear.t' | t" (atras)="nav.va('inicio')">
  <div class="pila s"><label for="nom">{{ 'crear.nombre' | t }}</label><input id="nom" class="campo" maxlength="24" [value]="nombre()" (input)="nombre.set($any($event.target).value)" /></div>
  <div class="pila s"><h3>{{ 'crear.tam' | t }}</h3><gc-selector [ops]="tams()" [v]="tam()" (vChange)="tam.set($any($event))" /><small>{{ 'tam.' + tam() + '.d' | t }}</small></div>
  <div class="pila s"><h3>{{ 'crear.ritmo' | t }}</h3><gc-selector [ops]="ritmos()" [(v)]="ritmo" /><small>{{ 'ritmo.' + ritmo() + '.d' | t }}</small></div>
  @if (g.red.online) { <div class="pila s"><h3>{{ 'crear.quien' | t }}</h3><gc-selector [ops]="quienes()" [(v)]="quien" /></div> }
  <div class="pila s"><gc-deslizador id="robots" [n]="'crear.bots' | t" u="" [max]="tope()" [v]="robots()" (vChange)="elegidos.set($event)" /><small aria-live="polite">{{ (robots() === 0 ? 'crear.bots.0' : robots() === tope() ? 'crear.bots.todos' : tope() - robots() === 1 ? 'crear.bots.uno' : 'crear.bots.n') | t: { m: tope() - robots() } }}</small></div>
  @if (error()) { <p class="error">{{ 'crear.error' | t }}</p> }<button type="button" class="go" [disabled]="espera()" (click)="crea()">{{ 'crear.ya' | t }}</button></gc-hoja>`,
  styles: `label { font: 600 17px/1.2 var(--marca); }` })
export class Crear {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); private readonly i = inject(Idioma); protected readonly nombre = signal(this.i.t('crear.def')); protected readonly tam = signal<Tamano>('pequeno'); protected readonly ritmo = signal('30'); protected readonly quien = signal('codigo'); /** Vecinos robot elegidos. Mientras no se toca, todos los que caben. */ protected readonly elegidos = signal<number | null>(null); protected readonly tope = computed(() => maxRobots(this.tam())); protected readonly robots = computed(() => Math.min(this.tope(), this.elegidos() ?? this.tope())); protected readonly error = signal(false); protected readonly espera = signal(false);
  protected readonly tams = computed(() => ['pequeno', 'grande'].map((v) => ({ v, n: this.i.t('tam.' + v) }))); protected readonly ritmos = computed(() => ['30', '1'].map((v) => ({ v, n: this.i.t('ritmo.' + v) }))); protected readonly quienes = computed(() => ['codigo', 'todos'].map((v) => ({ v, n: this.i.t('quien.' + v) })));
  protected async crea(): Promise<void> { this.espera.set(true); this.error.set(false); try { await this.g.crea({ nombre: this.nombre().trim() || this.i.t('crear.def'), tamano: this.tam(), ritmo: Number(this.ritmo()), bots: this.robots() > 0, robots: this.robots(), abierto: this.quien() === 'todos' }); this.nav.va('juego'); this.nav.ve('planeta'); } catch { this.error.set(true); } this.espera.set(false); }
}
