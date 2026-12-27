import { afterNextRender, Component, computed, effect, ElementRef, inject, OnDestroy, signal, untracked, viewChild } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { Partida } from '../../dominio/partida';
import { creaEscena, Escena } from '../../infraestructura/render/escena.js';
import { Fluidez } from '../fluidez';
import { Navegacion } from '../navegacion';
import { Vidrios } from '../vidrios';
import { Idioma, TPipe } from '../idiomas/idioma';

/** Une la escena 3D con la interfaz: la crea por partida, la mueve en cada fotograma y vigila la fluidez. */
@Component({ selector: 'gc-lienzo', imports: [TPipe], template: `<canvas #c></canvas>@if (cargando()) { <p>{{ 'cargando' | t }}</p> }`, styles: `canvas { position: fixed; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: grab; } canvas:active { cursor: grabbing; } p { position: fixed; inset: 0; display: grid; place-items: center; background: #071226; font: 500 21px var(--marca); z-index: 20; }` })
export class Lienzo implements OnDestroy {
  private readonly juego = inject(Juego); private readonly nav = inject(Navegacion); private readonly vidrios = inject(Vidrios); private readonly idioma = inject(Idioma); private readonly c = viewChild.required<ElementRef<HTMLCanvasElement>>('c');
  protected readonly cargando = signal(true); private e: Escena | null = null; private de: Partida | null = null; private cuadro = 0; private antes = 0; private fluidez = new Fluidez(); private cambio = -1; private obras = '';
  private readonly vitrina = this.creaVitrina(); private readonly listo = signal(false);
  // Solo este ajuste rehace la escena: leer el perfil entero la rehacía con cada letra del apodo
  private readonly graficos = computed(() => this.juego.perfil().graficos);
  constructor() {
    afterNextRender(() => { this.listo.set(true); this.antes = performance.now(); this.cuadro = requestAnimationFrame((t) => this.pinta(t)); });
    effect(() => { if (!this.listo()) return; const p = this.juego.partida() ?? this.vitrina, g = this.graficos(); document.documentElement.className = 'graficos-' + g; untracked(() => this.monta(p, g)); });
    effect(() => { const pag = this.nav.pagina(), panel = this.panel(); this.nav.vista(); this.nav.escena(); this.nav.batalla(); untracked(() => this.encuadra(pag, panel)); }); addEventListener('resize', this.alMedir);
  }
  private readonly alMedir = () => this.encuadra(this.nav.pagina(), this.panel());
  private panel(): boolean { const x = this.nav.encargos(); return this.nav.sitio() !== null || this.nav.planeta() !== null || (!!x && x.v !== 'lista'); }
  ngOnDestroy(): void { cancelAnimationFrame(this.cuadro); removeEventListener('resize', this.alMedir); this.e?.cierra(); }
  /** Planeta de muestra que vive detrás de la pantalla de inicio. */
  private creaVitrina(): Partida { const p = new Partida({ codigo: '', nombre: '', tamano: 'pequeno', bots: true, abierto: false, ritmo: 30, semilla: 21, creado: 0, creador: '' }, { uid: '', nick: '', plaza: 0 }); p.sitios = (['puerto', 'hogar', 'huerto', 'lab', 'mina', 'hogar', 'huerto', 'embajada', 'mina', null, 'hogar', null] as const).map((e, i) => ({ e, nv: e ? [3, 3, 3, 3, 3, 2, 2, 2, 2, 0, 2, 0][i] : 0 })); p.t = 60; return p; }
  private monta(p: Partida, g: 'ligeros' | 'normales' | 'altos'): void {
    this.cargando.set(true); const mira = this.e && this.de === p ? { ...this.e.vista } : null;
    setTimeout(() => { this.e?.cierra(); let e: Escena; try { e = creaEscena(this.c().nativeElement, p, g); } catch (x) { console.error(x); this.e = null; this.de = p; this.nav.escena.set(null); this.cargando.set(false); this.nav.avisa(this.idioma.t('av.sin3d')); return; } this.e = e; this.de = p; this.obras = this.huella(p); this.fluidez = new Fluidez(); e.alFaro = () => this.nav.abreFaro(); e.alTocar = (x) => { if (this.nav.pagina() === 'juego') this.nav.abrePlaneta(x); }; if (mira) Object.assign(e.vista, mira); this.nav.escena.set(e); this.encuadra(this.nav.pagina(), false); if (!mira) Object.assign(e.vista, { ax: e.vista.ox, ay: e.vista.oy }); this.antes = performance.now(); this.cargando.set(false); }, 40);
  }
  /** Cambia cuando hay que redibujar parcelas o se pisa otro planeta. */
  private huella(p: Partida | null): string { return p ? p.mundo.id + JSON.stringify(p.parcelas) + JSON.stringify(p.adornosDe(p.mundo)) : ''; }
  private encuadra(pag: string, panel: boolean): void {
    const e = this.e; if (!e || this.nav.batalla()) return; const v = e.vista, movil = innerWidth <= 760;
    if (pag === 'juego') { v.ox = panel && !movil ? 180 : 0; v.oy = panel && movil ? innerHeight * 0.2 : 0; if (this.de === this.vitrina) return; if (v.d === 3.25 || v.d === 3.9) v.d = 4.1; }
    else { v.m = 'planeta'; v.sigue = null; v.d = movil ? 3.25 : 3.9; v.yaw = 0.1; v.pit = 0.3; v.ox = movil ? 0 : pag === 'inicio' ? -innerWidth * 0.18 : 0; v.oy = movil ? -innerHeight * 0.28 : pag === 'inicio' ? 0 : -innerHeight * 0.2; }
    e.vp.hora(this.de === this.vitrina ? 10 : this.nav.encargos()?.v === 'fiesta' ? 19.2 : null);
  }
  private pinta(t: number): void {
    this.cuadro = requestAnimationFrame((x) => this.pinta(x)); const dt = Math.min(0.1, (t - this.antes) / 1000); this.antes = t; const e = this.e; if (!e || this.cargando() || document.hidden) return;
    if (this.de === this.vitrina) this.vitrina.avanza(this.vitrina.t + dt / 2);
    const s = this.de?.cambio ?? 0; if (s !== this.cambio) { this.cambio = s; const o = this.huella(this.de); if (o !== this.obras) { this.obras = o; e.construye(); } }
    // Una expedición tapa toda la escena: mientras se mira, no se dibuja y no se gasta batería
    if (this.nav.expedicion() || (this.nav.faro() ?? 'llevar') !== 'llevar' || (this.nav.reliquia()?.v ?? 'lista') !== 'lista') return;
    this.vidrios.lee(); e.vidrios(this.vidrios.datos, this.vidrios.n); e.frame(dt);
    const o = this.fluidez.mide(dt); if (o === 'aligera') { if (e.aligera()) this.nav.avisa(this.idioma.t('av.ligeros')); } else if (o && !e.resolucion(o.resolucion)) this.fluidez.tope();
  }
}
