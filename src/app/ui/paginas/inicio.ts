import { Component, inject, signal } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Icono } from '../atomos/icono';
import { Marca } from '../atomos/marca';
import { Navegacion } from '../navegacion';
import { TPipe } from '../idiomas/idioma';

@Component({ selector: 'gc-inicio', imports: [Icono, Marca, TPipe], template: `
  <div class="barra-a"><button type="button" class="vidrio leng" (click)="g.ajusta({ idioma: g.perfil().idioma === 'es' ? 'en' : 'es' })">{{ g.perfil().idioma === 'es' ? 'English' : 'Español' }}</button><button type="button" class="vidrio redondo" (click)="nav.va('ajustes')" [attr.aria-label]="'ini.ajustes' | t"><gc-icono n="ajustes" [t]="22" /></button></div>
  <main><h1><gc-marca [t]="74" /><span>Galaxy<br />Conquest</span></h1>
  <section class="vidrio">@if (ficha(); as f) { <button type="button" class="go seguir" (click)="continua()"><span><b>{{ 'ini.continuar' | t }}</b><small>{{ 'ini.dia' | t: { nombre: f.universo.nombre, dia: min(42, f.dia) } }}</small></span></button> }
    <label for="apodo">{{ 'ini.apodo' | t }}</label><input id="apodo" class="campo" maxlength="16" autocomplete="nickname" [value]="g.perfil().apodo" (input)="g.ajusta({ apodo: $any($event.target).value.trim() })" (keydown.enter)="va('crear')" />
    @if (falta()) { <p class="error">{{ 'ini.falta' | t }}</p> }
    <button type="button" [class]="ficha() ? 'sec' : 'go'" (click)="va('crear')">{{ 'ini.crear' | t }}</button><button type="button" class="sec" (click)="va('unirse')">{{ 'ini.unir' | t }}</button>
    <button type="button" class="enlace" (click)="nav.va('cuenta')">{{ 'ini.cuenta' | t }}</button></section></main>`,
  styles: `:host { position: fixed; inset: 0; z-index: 6; pointer-events: none; } .barra-a { position: absolute; left: 14px; right: 14px; top: calc(14px + var(--arriba)); display: flex; justify-content: space-between; } button, input, section { pointer-events: auto; } .leng { min-height: 44px; padding: 0 17px; border-radius: 22px; font: 500 16px var(--marca); } .redondo { border-radius: 50%; }
  main { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; align-items: center; padding: calc(74px + var(--arriba)) 10px calc(10px + var(--abajo)); } h1 { display: grid; justify-items: center; gap: 8px; text-align: center; font: 600 clamp(50px, 16vw, 66px) / 0.92 var(--marca); text-shadow: 0 4px 30px rgb(4 12 34 / 0.8); } section { width: min(100%, 420px); padding: 18px 18px 6px; border-radius: 30px; display: grid; gap: 11px; } label { font: 600 17px/1.2 var(--marca); } .seguir { min-height: 66px; } .seguir b { display: block; font-size: 22px; } .seguir small { color: inherit; font: 800 14px/1.2 'Nunito Variable', sans-serif; }
  @media (max-height: 700px) { h1 gc-marca { display: none; } main { padding-top: calc(62px + var(--arriba)); } h1 { font-size: 44px; } } @media (min-width: 761px) { main { justify-content: center; align-items: flex-start; gap: 30px; padding-left: max(6vw, 40px); } h1 { justify-items: start; text-align: left; font-size: 84px; } }` })
export class Inicio {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly falta = signal(false); protected readonly min = Math.min; protected ficha() { return this.g.ficha(this.g.perfil().ultimo); }
  protected va(p: 'crear' | 'unirse'): void { if (!this.g.perfil().apodo) { this.falta.set(true); this.g.sonido.suena('no'); document.getElementById('apodo')?.focus(); return; } this.nav.va(p); }
  protected async continua(): Promise<void> { if (await this.g.continua()) { this.nav.va('juego'); this.nav.ve('planeta'); } }
}
