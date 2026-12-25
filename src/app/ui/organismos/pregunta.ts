import { Component, inject } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { LUCEROS } from '../../dominio/luceros';
import { FichaRecurso } from '../atomos/ficha-recurso';
import { Habitante } from '../atomos/habitante';
import { MINUTOS_TUTORIAL } from '../guia/capitulos';
import { Guia } from '../guia/guia';
import { TPipe } from '../idiomas/idioma';

/** La primera vez que se abre el juego: ¿quieres hacer el tutorial? Dice cuánto dura y dónde encontrarlo después. */
@Component({ selector: 'gc-pregunta', imports: [FichaRecurso, Habitante, TPipe], template: `<section class="vidrio encima" role="dialog"><gc-habitante id="cosmo" [t]="92" /><h2>{{ 'pr.t' | t }}</h2><p>{{ 'pr.d' | t: { m: minutos } }}</p><p class="premio"><gc-recurso r="lucero" [t]="30" />{{ 'pr.premio' | t: { n: premio } }}</p>
  <button type="button" class="go" data-g="si" (click)="guia.empieza()">{{ 'pr.si' | t: { m: minutos } }}</button><button type="button" class="sec" data-g="no" (click)="g.aprende()">{{ 'pr.no' | t }}</button><small>{{ 'pr.luego' | t }}</small></section>`,
  styles: `:host { position: fixed; inset: 0; z-index: 11; display: grid; place-items: center; padding: 16px; background: rgb(3 10 28 / 0.62); } section { width: min(100%, 400px); padding: 24px 22px 18px; border-radius: 30px; display: grid; gap: 12px; justify-items: center; text-align: center; --cristal: rgb(12 32 72 / 0.94); } h2 { font-size: 27px; } p { font-size: 16px; line-height: 1.45; } .premio { display: flex; align-items: center; gap: 10px; text-align: left; font-weight: 800; } button { width: 100%; }` })
export class Pregunta { protected readonly g = inject(Juego); protected readonly guia = inject(Guia); protected readonly minutos = MINUTOS_TUTORIAL; protected readonly premio = LUCEROS.tutorial; }
