import { Fluidez, Orden } from './fluidez';

/** Corre `s` segundos a `ips` imágenes por segundo y devuelve las órdenes recibidas. */
const corre = (f: Fluidez, s: number, ips: (r: number) => number, estado = { r: 1 }): Orden[] => { const l: Orden[] = []; for (let t = 0; t < s;) { const dt = 1 / ips(estado.r); t += dt; const o = f.mide(dt); if (o) { l.push(o); if (o !== 'aligera') estado.r = o.resolucion; } } return l; };

describe('Fluidez', () => {
  it('no toca nada si va fluido', () => expect(corre(new Fluidez(), 60, () => 60)).toEqual([]));
  it('baja la resolución si eso ayuda y se queda ahí', () => { const e = { r: 1 }, f = new Fluidez(); corre(f, 40, (r) => (r === 1 ? 40 : 55), e); expect(e.r).toBe(0.86); });
  it('no insiste si el límite no es la gráfica, como en el modo de ahorro', () => { const e = { r: 1 }, l = corre(new Fluidez(), 90, () => 30, e); expect(e.r).toBe(1); expect(l.length).toBe(2); });
  it('vuelve a la resolución entera cuando sobra, y si no aguanta deja de probar', () => { const e = { r: 1 }, f = new Fluidez(), l = corre(f, 400, (r) => (r === 1 ? 40 : 60), e); expect(e.r).toBe(0.86); expect(l.length).toBe(3); });
  it('quita efectos solo si va muy lento y la resolución no basta', () => { const l = corre(new Fluidez(), 60, () => 15); expect(l.filter((o) => o === 'aligera').length).toBe(1); });
  it('un parón suelto no cuenta', () => { const f = new Fluidez(), l: Orden[] = []; for (let i = 0; i < 3000; i++) { const o = f.mide(i % 100 ? 1 / 60 : 0.1); if (o) l.push(o); } expect(l).toEqual([]); });
  it('si la pantalla no admite menos resolución, no la vuelve a pedir', () => { const f = new Fluidez(), l: Orden[] = []; for (let i = 0; i < 2000; i++) { const o = f.mide(1 / 35); if (o) { l.push(o); f.tope(); } } expect(l.length).toBe(1); });
});
