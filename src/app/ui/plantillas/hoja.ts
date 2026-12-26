import { Component, input, output } from '@angular/core';
import { Icono } from '../atomos/icono';
import { TPipe } from '../idiomas/idioma';
/** Panel de cristal con título y vuelta atrás. Lo usan los menús de fuera de la partida. */
@Component({ selector: 'gc-hoja', imports: [Icono, TPipe], template: `<section class="vidrio" [class.ancha]="ancha()"><header><button type="button" class="redondo" (click)="atras.emit()" [attr.aria-label]="'volver' | t"><gc-icono n="atras" [t]="22" /></button><h1>{{ titulo() }}</h1></header><ng-content /></section>`,
  styles: `:host { position: fixed; inset: 0; display: grid; place-items: end center; padding: calc(12px + var(--arriba)) 10px calc(10px + var(--abajo)); z-index: 6; pointer-events: none; } section { pointer-events: auto; width: min(100%, 440px); max-height: 100%; overflow: auto; padding: 20px; border-radius: 30px; display: grid; gap: 18px; } header { display: flex; align-items: center; gap: 12px; } @media (min-width: 761px) { :host { place-items: center; } .ancha { width: min(100%, 1080px); padding: 24px 28px; } }` })
export class Hoja { readonly titulo = input.required<string>(); /** Con sitio de sobra, ocupa más: para listas de estampas. */ readonly ancha = input(false); readonly atras = output<void>(); }
