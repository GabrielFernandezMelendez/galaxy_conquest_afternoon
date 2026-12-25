import { TestBed } from '@angular/core/testing';
import { EDICION } from '../dominio/catalogo';
import { AlmacenLocal } from '../infraestructura/almacen/almacen-local';
import { CuentasApagadas } from '../infraestructura/red/cuentas-apagadas';
import { RedLocal } from '../infraestructura/red/red-local';
import { Juego } from './juego';
import { Almacen } from './puertos/almacen';
import { Cuentas } from './puertos/cuentas';
import { Red } from './puertos/red';
import { Sonido } from './puertos/sonido';

const mudo = { arranca: () => undefined, volumen: () => undefined, suena: () => undefined };
const abre = (): Juego => { TestBed.resetTestingModule(); TestBed.configureTestingModule({ providers: [{ provide: Almacen, useFactory: () => new AlmacenLocal('gc.') }, { provide: Red, useFactory: (a: Almacen) => new RedLocal(a), deps: [Almacen] }, { provide: Cuentas, useClass: CuentasApagadas }, { provide: Sonido, useValue: mudo }] }); return TestBed.inject(Juego); };
const NUEVO = { nombre: 'Prueba', tamano: 'pequeno' as const, bots: true, abierto: false, ritmo: 30 };

describe('empezar de cero', () => {
  beforeEach(() => localStorage.clear());
  it('una edición nueva borra las partidas de antes y vuelve a poner el tutorial, sin tocar apodo ni ajustes', () => {
    localStorage.setItem('gc.perfil', JSON.stringify({ apodo: 'Gabo', apodoFirme: true, idioma: 'es', musica: 10, graficos: 'altos', ultimo: 'LUNA-AAAAA', recuerdo: 6, recuerdos: [{ nombre: 'x', dominio: 3 }], luceros: 9, tutorial: { hechos: ['planeta'] } }));
    localStorage.setItem('gc.partida.LUNA-AAAAA', '{"universo":{}}'); localStorage.setItem('gc-pruebas.partida.X', '{}'); const g = abre(), p = g.perfil();
    expect(localStorage.getItem('gc.partida.LUNA-AAAAA')).toBeNull(); expect(localStorage.getItem('gc-pruebas.partida.X')).toBe('{}'); expect(p).toMatchObject({ apodo: 'Gabo', apodoFirme: true, musica: 10, graficos: 'altos', ultimo: null, recuerdo: 0, recuerdos: [], luceros: 0, edicion: EDICION }); expect(p.tutorial).toBeUndefined();
  });
  it('solo pasa una vez: la partida siguiente se conserva al volver a abrir', async () => {
    const a = abre(); await a.crea(NUEVO); a.aprende('planeta'); const c = a.perfil().ultimo; a.sale(); const b = abre(); expect(b.perfil().ultimo).toBe(c); expect(b.perfil().tutorial?.hechos).toEqual(['planeta']); expect(b.ficha(c)?.universo.edicion).toBe(EDICION); expect(await b.continua()).toBe(true); b.sale();
  });
  it('el botón deja el juego como el primer día aunque haya una partida abierta', async () => {
    const g = abre(); await g.crea(NUEVO); const c = g.perfil().ultimo; g.aprende(); g.deCero(); window.dispatchEvent(new Event('pagehide')); expect(g.partida()).toBeNull(); expect(localStorage.getItem('gc.partida.' + c)).toBeNull(); expect(g.perfil().tutorial).toBeUndefined(); expect(await g.continua()).toBe(false);
    await g.crea(NUEVO); expect(g.partida()?.pasos.size).toBe(0); expect(g.partida()?.era).toBe(1); g.sale();
  });
});

describe('descanso y vuelta', () => {
  beforeEach(() => localStorage.clear());
  const utc = (m: number) => (((m + new Date().getTimezoneOffset()) % 1440) + 1440) % 1440;
  it('empieza a las 23:00 y un cambio vale desde la próxima medianoche', async () => {
    const g = abre(); await g.crea(NUEVO); const p = g.p(); expect(p.descanso).toEqual({ m: utc(1380), desde: 0 });
    g.ponDescanso(120); const m = new Date(); m.setHours(24, 0, 0, 0); expect(g.perfil().descanso).toBe(120); expect(p.descanso).toMatchObject({ m: utc(120), antes: utc(1380) }); expect(p.universo.creado + (p.descanso!.desde / p.universo.ritmo) * 60000).toBeCloseTo(m.getTime(), -1); g.sale();
  });
  it('se conserva al cerrar y vale para la partida siguiente', async () => {
    const a = abre(); await a.crea(NUEVO); a.ponDescanso(600); a.sale(); const b = abre(); await b.continua(); expect(b.p().descanso?.m).toBe(utc(600)); expect(b.p().descanso?.antes).toBe(utc(1380)); await b.crea(NUEVO); expect(b.p().descanso).toEqual({ m: utc(600), desde: 0 }); b.sale();
  });
  it('al volver, el diario sabe desde cuándo contar', async () => {
    const g = abre(); await g.crea(NUEVO); const t = g.p().t; g.ausenta(120); const r = g.regreso()!; expect(r.desde).toBeCloseTo(t, 0); expect(r.minutos).toBe(120); expect(g.p().t - r.desde).toBeCloseTo(120 * 30, 0); expect(r.ganado.cosecha).toBeGreaterThan(0); g.sale();
  });
});

describe('luceros', () => {
  beforeEach(() => localStorage.clear());
  it('terminan una obra al momento y se descuentan del monedero', async () => {
    const g = abre(); await g.crea(NUEVO); const p = g.p(); g.ajusta({ luceros: 3 }); p.construye(3, 'lab'); const c = p.precioObra(3); expect(c).toBe(1); expect(g.acelera(3)).toBe(true); expect(p.sitios[3]).toMatchObject({ e: 'lab', nv: 1 }); expect(p.sitios[3].obra).toBeUndefined(); expect(g.luceros()).toBe(2);
    expect(g.acelera(3)).toBe(false); g.ajusta({ luceros: 0 }); p.res.cosecha = p.res.cristal = 9999; p.construye(3, 'lab'); expect(g.acelera(3)).toBe(false); expect(p.sitios[3].obra).toBeDefined(); g.sale();
  });
  it('lo ganado en la partida pasa al monedero y vale en la siguiente', async () => {
    const g = abre(); await g.crea(NUEVO); g.p().luceros += 5; g.refresca(); expect(g.p().luceros).toBe(0); expect(g.luceros()).toBe(5); g.sale(); await g.crea(NUEVO); expect(g.luceros()).toBe(5); g.sale();
  });
});

describe('partida de prácticas', () => {
  beforeEach(() => localStorage.clear());
  it('no toca la partida de verdad ni el monedero, y al salir se vuelve a ella', async () => {
    const g = abre(); await g.crea(NUEVO); const c = g.perfil().ultimo, clave = 'gc.partida.' + c; g.p().res.saber = 77; g.ensaya(); const antes = localStorage.getItem(clave); expect(JSON.parse(antes ?? '{}').guardado.res.saber).toBeCloseTo(77, 0);
    expect(g.practica()).toBe(true); expect(g.p().universo.codigo).toBe('PRACTICA'); g.p().luceros += 50; g.p().construye(3, 'lab'); expect(g.acelera(3)).toBe(true); g.adelanta(60); g.guarda(true); window.dispatchEvent(new Event('pagehide'));
    expect(localStorage.getItem(clave)).toBe(antes); expect(g.perfil().ultimo).toBe(c); expect(Object.keys(localStorage).some((k) => k.includes('PRACTICA'))).toBe(false); expect(g.perfil().luceros ?? 0).toBe(0);
    expect(await g.deja(true)).toBe(true); expect(g.practica()).toBe(false); expect(g.p().universo.codigo).toBe(c); expect(g.regreso()).toBeNull(); g.sale();
  });
  it('el premio por acabar el tutorial se da una sola vez', () => { const g = abre(); expect(g.gradua()).toBe(20); expect(g.luceros()).toBe(20); expect(g.gradua()).toBe(0); expect(g.luceros()).toBe(20); g.aprende('planeta'); g.aprende('planeta'); expect(g.perfil().tutorial).toEqual({ hechos: ['planeta'], premio: true }); });
});
