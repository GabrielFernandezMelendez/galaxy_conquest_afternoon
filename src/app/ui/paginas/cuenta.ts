import { Component, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Navegacion } from '../navegacion';
import { Hoja } from '../plantillas/hoja';
import { TPipe } from '../idiomas/idioma';

@Component({ selector: 'gc-cuenta', imports: [Hoja, TPipe], template: `<gc-hoja [titulo]="'cu.t' | t" (atras)="nav.vuelve()">
  @if (!g.cuentas.disponible) { <p>{{ 'cu.d' | t }}</p><p class="dato">{{ 'cu.off' | t }}</p><button type="button" class="go" (click)="nav.vuelve()">{{ 'cu.seguir' | t }}</button> }
  @else if (g.cuenta(); as c) { <p>{{ 'cu.lista' | t: { quien: c } }}</p><button type="button" class="sec" (click)="g.desconecta()">{{ 'cu.salir' | t }}</button> }
  @else { <p>{{ 'cu.d' | t }}</p><button type="button" class="sec" [disabled]="espera()" (click)="haz(g.cuentas.google.bind(g.cuentas))">{{ 'cu.google' | t }}</button><p class="o"><i></i>{{ 'cu.o' | t }}<i></i></p>
    <form class="pila" (submit)="$event.preventDefault(); correo(m.value, k.value, true)"><div class="pila s"><label for="correo">{{ 'cu.correo' | t }}</label><input #m id="correo" class="campo" type="email" autocomplete="email" required /></div><div class="pila s"><label for="clave">{{ 'cu.clave' | t }}</label><input #k id="clave" class="campo" type="password" autocomplete="current-password" required /></div>@if (error()) { <p class="error">{{ error() | t }}</p> } @if (enviado()) { <p class="dato">{{ 'cu.enviado' | t }}</p> }<button type="submit" class="go" [disabled]="espera()">{{ 'cu.crear' | t }}</button><button type="button" class="sec" [disabled]="espera()" (click)="correo(m.value, k.value, false)">{{ 'cu.entrar' | t }}</button><button type="button" class="enlace" [disabled]="espera()" (click)="recupera(m.value)">{{ 'cu.olvido' | t }}</button></form>
    <button type="button" class="enlace" (click)="nav.vuelve()">{{ 'cu.seguir' | t }}</button> }</gc-hoja>`, styles: `label { font: 600 17px/1.2 var(--marca); } .o { display: flex; align-items: center; gap: 12px; } .o i { flex: 1; height: 1px; background: var(--filo); }` })
export class Cuenta {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly error = signal(''); protected readonly espera = signal(false); protected readonly enviado = signal(false);
  protected correo(m: string, k: string, nueva: boolean): void { if (k.length < 6) return this.error.set('cu.corta'); void this.haz(() => (nueva ? this.g.cuentas.registra(m.trim(), k) : this.g.cuentas.entra(m.trim(), k))); }
  protected async recupera(m: string): Promise<void> { this.error.set(''); this.enviado.set(false); if (!m.includes('@')) return this.error.set('cu.pon'); this.espera.set(true); try { await this.g.cuentas.recupera(m.trim()); this.enviado.set(true); } catch { this.error.set('cu.error'); } this.espera.set(false); }
  protected async haz(f: () => Promise<string>): Promise<void> { this.espera.set(true); this.error.set(''); try { await this.g.conecta(f); this.g.sonido.suena('logro'); } catch (e) { this.error.set(/already-in-use/.test((e as { code?: string }).code ?? '') ? 'cu.usado' : 'cu.error'); } this.espera.set(false); }
}
