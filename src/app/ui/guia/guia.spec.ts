import { TestBed } from '@angular/core/testing';
import { Juego } from '../../aplicacion/juego';
import { Almacen } from '../../aplicacion/puertos/almacen';
import { Cuentas } from '../../aplicacion/puertos/cuentas';
import { Red } from '../../aplicacion/puertos/red';
import { Sonido } from '../../aplicacion/puertos/sonido';
import { AlmacenLocal } from '../../infraestructura/almacen/almacen-local';
import { CuentasApagadas } from '../../infraestructura/red/cuentas-apagadas';
import { RedLocal } from '../../infraestructura/red/red-local';
import { Navegacion } from '../navegacion';
import { CAPITULOS } from './capitulos';
import { Guia } from './guia';

const mudo = { arranca: () => undefined, volumen: () => undefined, suena: () => undefined };
const abre = () => { TestBed.resetTestingModule(); TestBed.configureTestingModule({ providers: [{ provide: Almacen, useFactory: () => new AlmacenLocal('gc.') }, { provide: Red, useFactory: (a: Almacen) => new RedLocal(a), deps: [Almacen] }, { provide: Cuentas, useClass: CuentasApagadas }, { provide: Sonido, useValue: mudo }] }); return { g: TestBed.inject(Juego), guia: TestBed.inject(Guia), nav: TestBed.inject(Navegacion) }; };
const NUEVO = { nombre: 'Prueba', tamano: 'pequeno' as const, bots: true, abierto: false, ritmo: 30 }, ultimo = CAPITULOS.length - 1;
/** Avanza hasta el principio de otro capítulo, hasta el final o hasta que se cierre. */
const acaba = (guia: Guia) => { const c = guia.cap(); while (guia.cap() === c && guia.paso()?.id !== 'fin') guia.avanza(); };

describe('recorrido del tutorial', () => {
  beforeEach(() => localStorage.clear());
  it('entero: los ocho seguidos, el premio al final y luego a crear un universo', async () => {
    const { g, guia, nav } = abre(); g.ajusta({ apodo: 'Gabo', apodoFirme: true }); guia.empieza(); expect(g.practica()).toBe(true); expect(g.perfil().tutorial).toBeDefined(); for (let i = 0; i <= ultimo; i++) { expect(guia.cap()).toBe(i); acaba(guia); }
    expect(guia.paso()?.id).toBe('fin'); expect(guia.faltan()).toBe(0); expect(guia.premio()).toBe(20); expect(g.perfil().luceros).toBe(20); await guia.sale(); expect(g.practica()).toBe(false); expect(g.partida()).toBeNull(); expect(nav.pagina()).toBe('crear');
  });
  it('lo saltado no cuenta: el premio llega al completar lo que faltaba', async () => {
    const { g, guia } = abre(); guia.empieza(); for (let i = 0; i <= ultimo; i++) if (i === 2 || i === 5) guia.salta(); else acaba(guia);
    expect(guia.paso()?.id).toBe('fin'); expect(guia.faltan()).toBe(2); expect(guia.premio()).toBe(0); await guia.sale(); expect(guia.siguiente()).toBe(2);
    guia.empieza(); acaba(guia); expect(guia.cap()).toBe(5); acaba(guia); expect(guia.paso()?.id).toBe('fin'); expect(guia.premio()).toBe(20); await guia.sale();
    guia.empieza(3); acaba(guia); expect(guia.cap()).toBe(-1); await Promise.resolve(); expect(g.perfil().luceros).toBe(20); guia.empieza(); expect(guia.cap()).toBe(0); acaba(guia); expect(guia.cap()).toBe(1); await guia.sale();
  });
  it('desde una partida, al salir se vuelve a ella', async () => {
    const { g, guia, nav } = abre(); await g.crea(NUEVO); const c = g.p().universo.codigo; g.p().construye(3, 'lab'); guia.empieza(4); expect(g.p().universo.codigo).toBe('PRACTICA'); expect(guia.vuelve()).toBe(true); await guia.sale(); expect(g.p().universo.codigo).toBe(c); expect(g.p().sitios[3].obra?.e).toBe('lab'); expect(nav.pagina()).toBe('juego'); g.sale();
  });
});
