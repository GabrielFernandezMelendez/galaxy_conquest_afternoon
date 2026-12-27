import { Component, effect, inject } from '@angular/core';
import { limpiaCodigo } from './dominio/galaxia';
import { quienInvita } from './dominio/llegada';
import { Juego } from './aplicacion/juego';
import { ponConsola, PRUEBA } from './pruebas/consola';
import { Pruebas } from './pruebas/pruebas';
import { Navegacion } from './ui/navegacion';
import { GuiaVista } from './ui/organismos/guia';
import { Lienzo } from './ui/organismos/lienzo';
import { Pregunta } from './ui/organismos/pregunta';
import { Rotulos } from './ui/organismos/rotulos';
import { Ajustes } from './ui/paginas/ajustes';
import { Ayuda } from './ui/paginas/ayuda';
import { Crear } from './ui/paginas/crear';
import { Cuenta } from './ui/paginas/cuenta';
import { DescansoPagina } from './ui/paginas/descanso';
import { Inicio } from './ui/paginas/inicio';
import { JuegoPagina } from './ui/paginas/juego';
import { NovedadesPagina } from './ui/paginas/novedades';
import { TutorialPagina } from './ui/paginas/tutorial';
import { Unirse } from './ui/paginas/unirse';

@Component({ selector: 'app-root', imports: [Ajustes, Ayuda, Crear, Cuenta, DescansoPagina, GuiaVista, Inicio, JuegoPagina, Lienzo, NovedadesPagina, Pregunta, Pruebas, Rotulos, TutorialPagina, Unirse], template: `<gc-lienzo /><gc-rotulos />@switch (nav.pagina()) { @case ('crear') { <gc-crear /> } @case ('unirse') { <gc-unirse /> } @case ('ajustes') { @defer (on immediate) { <gc-ajustes /> } } @case ('ayuda') { @defer (on immediate) { <gc-ayuda /> } } @case ('cuenta') { @defer (on immediate) { <gc-cuenta /> } } @case ('descanso') { @defer (on immediate) { <gc-descanso /> } } @case ('tutorial') { @defer (on immediate) { <gc-tutorial /> } } @case ('novedades') { @defer (on immediate) { <gc-novedades /> } } @case ('juego') { @if (juego.partida()) { <gc-juego /> } } @default { <gc-inicio /> } }@if (juego.practica()) { <gc-guia /> } @else if (!juego.perfil().tutorial && (nav.pagina() === 'inicio' || nav.pagina() === 'unirse')) { <gc-pregunta /> }@if (prueba) { @defer (on immediate) { <gc-pruebas /> } }<div class="avisos" aria-live="polite">@for (m of nav.mensajes(); track m.id) { <p class="vidrio">{{ m.txt }}</p> }</div>`,
  styles: `.avisos { position: fixed; left: 50%; top: calc(86px + var(--arriba)); translate: -50% 0; width: min(420px, 92vw); display: grid; justify-items: center; gap: 7px; pointer-events: none; z-index: 12; } .avisos p { --cristal: rgb(46 34 24 / 0.94); border-color: rgb(255 215 122 / 0.65); color: #ffe7b0; padding: 10px 20px; border-radius: 20px; font: 500 16px/1.25 var(--marca); text-align: center; animation: cae 0.3s; } @keyframes cae { from { translate: 0 -14px; opacity: 0; } } @media (min-width: 761px) { .avisos { top: auto; bottom: calc(168px + var(--abajo)); } } @media (max-width: 760px) { .avisos { top: calc(58px + var(--arriba)); } .avisos p:not(:last-child) { display: none; } }` })
export class App {
  protected readonly nav = inject(Navegacion); protected readonly juego = inject(Juego);
  protected readonly prueba = PRUEBA;
  constructor() { ponConsola(); const c = /\/u\/([^/]+)/.exec(location.pathname)?.[1]; if (c) { this.nav.codigo.set(limpiaCodigo(c)); this.nav.invita.set(quienInvita(location.search)); history.replaceState(null, '', '/'); if (this.juego.perfil().apodo) this.nav.pagina.set('unirse'); } effect(() => { document.documentElement.lang = this.juego.perfil().idioma; }); }
}
