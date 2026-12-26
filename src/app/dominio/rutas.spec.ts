import { describe, expect, it } from 'vitest';
import { NAVES } from './catalogo';
import { creaAzar, Universo } from './galaxia';
import { Dialogo, JugadorRed, Partida } from './partida';
import { carga, ESPERA_CAMBIO, justo, maximo, MERCANCIAS, Mercancia, minimo, preciosDe, VALE, valido } from './rutas';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o }), CARGUERO = NAVES[2], LANZADERA = NAVES[1];
const nueva = (u = U(), plaza = 0, uid = 'abc'[plaza]) => new Partida(u, { uid, nick: uid, plaza }, null, 0, creaAzar(5));
/** Comercia con todos y tiene dos cargueros. */
function mercader(p = nueva()): Partida { for (const j of p.jug) if (j.id && !j.vacio) { (p as unknown as { rel: Record<number, number> }).rel[j.plaza] = 2; j.rel = 2; } p.naves.carguero = 2; p.naves.lanzadera = 1; p.res = { cosecha: 5000, cristal: 5000, saber: 5000, influencia: 50 }; p.sitios[0].nv = 3; return p; }
const abre = (p: Partida, da: Mercancia = 'cosecha', trae: Mercancia = 'cristal', n = CARGUERO) => { const q = p.mercado(trae).find((x) => p.vende(x))!; return { q, x: p.cuentaRuta(q, da, trae, n), mal: p.abreRuta(q, da, trae, n) }; };

describe('mercado', () => {
  it('cada día hay un precio de cada, los mismos para todos, y nunca pagan más de lo justo', () => {
    const vistos = new Set<string>(); for (let d = 1; d <= 42; d++) { const x = preciosDe(7, d); expect(preciosDe(7, d)).toEqual(x); expect([x.cosecha, x.cristal, x.saber].sort()).toEqual([0.8, 0.9, 1]); vistos.add(JSON.stringify(x)); } expect(vistos.size).toBeGreaterThan(3);
  });
  it('ni la ida ni la vuelta pasan de la bodega, y lo que se trae no vale más que lo que se lleva', () => {
    for (const n of NAVES) for (const da of MERCANCIAS) for (const trae of MERCANCIAS) if (da !== trae) for (const pr of [0.72, 0.8, 0.9, 1]) { const x = carga(n.bodega, da, trae, pr); expect(x.va).toBeLessThanOrEqual(n.bodega); expect(x.viene).toBeLessThanOrEqual(n.bodega); expect(x.viene * VALE[trae]).toBeLessThanOrEqual(x.va * VALE[da] + VALE[trae]); }
  });
  it('un cambio no se aleja más de un 20 % de lo justo', () => {
    expect(justo('cristal', 300, 'cosecha')).toBeCloseTo(360); expect(minimo('cristal', 300, 'cosecha')).toBe(288); expect(maximo('cristal', 300, 'cosecha')).toBe(432);
    expect(valido('cristal', 300, 'cosecha', 288)).toBe(true); expect(valido('cristal', 300, 'cosecha', 287)).toBe(false); expect(valido('cristal', 300, 'cosecha', 433)).toBe(false); expect(valido('cristal', 300, 'cristal', 300)).toBe(false); expect(valido('influencia', 10, 'cosecha', 10)).toBe(false); expect(valido('cristal', -3, 'cosecha', -3)).toBe(false); expect(valido('cristal', 1e6, 'cosecha', 1.2e6)).toBe(false);
  });
});

describe('rutas', () => {
  it('solo con vecinos con los que se comercia, y tantas como el nivel del espaciopuerto', () => {
    const p = nueva(); p.naves.carguero = 5; const q = p.planetas.find((x) => x.de > 0 && p.vende(x) === 'cristal' && p.lejos(x) < 10)!; expect(p.pegaRuta(q, 'cosecha', 'cristal', CARGUERO)).toBe('pega.comercio'); mercader(p); p.naves.carguero = 5; expect(p.pegaRuta(q, 'cristal', 'cosecha', CARGUERO)).toBe('pega.novende');
    p.sitios[0].nv = 1; expect(p.maxRutas()).toBe(1); expect(abre(p).mal).toBe(''); expect(abre(p).mal).toBe('pega.rutas'); p.sitios[0].nv = 5; expect(p.maxRutas()).toBe(3); expect(abre(p).mal).toBe(''); expect(abre(p).mal).toBe(''); expect(abre(p).mal).toBe('pega.rutas');
  });
  it('va y viene sola, sin gastar incursiones, y mueve justo lo que dice', () => {
    const p = mercader(), r = p.ritmo(), { x, mal } = abre(p); expect(mal).toBe(''); expect(p.res.cosecha).toBe(5000 - x.va); expect(p.misVuelos().length).toBe(0); expect(p.libres('carguero')).toBe(1); expect(p.trafico.length).toBe(1); expect(p.trafico[0].vuelta).toBe(false);
    p.avanza(x.min * 0.7); expect(p.trafico[0].vuelta).toBe(true); expect(p.rutas[0].total).toBe(0); p.avanza(x.min + 0.01); expect(p.rutas[0].total).toBe(x.viene); expect(p.rutas[0].viaje!.sale).toBeCloseTo(x.min, 3); expect(p.res.cristal).toBeGreaterThanOrEqual(5000 + x.viene); expect(r.cristal).toBeGreaterThan(0);
  });
  it('no se lleva más de la mitad del almacén y espera si no hay bastante', () => {
    const p = mercader(); p.res.cosecha = 600; const { x } = abre(p); expect(p.rutas[0].viaje!.lleva).toBe(300); expect(p.res.cosecha).toBe(300); const q = mercader(); q.res.cosecha = 100; abre(q); expect(q.rutas[0].viaje).toBeUndefined(); expect(q.res.cosecha).toBe(100);
    const t = (q.esperaRuta(q.rutas[0]) - 100) / q.ritmo().cosecha; q.avanza(t - 1); expect(q.rutas[0].viaje).toBeUndefined(); q.avanza(t + 1); expect(q.rutas[0].viaje!.sale).toBeCloseTo(t, 1); expect(q.rutas[0].viaje!.lleva).toBeGreaterThanOrEqual(Math.ceil(x.va / 2));
  });
  it('da lo mismo avanzar de golpe que a pasos', () => {
    const hace = (pasos: number) => { const p = mercader(nueva(U({ bots: true }))); p.res.cosecha = 700; abre(p); abre(p, 'cristal', 'cosecha', LANZADERA); for (let i = 1; i <= pasos; i++) p.avanza((1000 / pasos) * i); return p; }, a = hace(1), b = hace(400);
    expect(a.rutas.map((r) => r.total)).toEqual(b.rutas.map((r) => r.total)); for (const k of MERCANCIAS) expect(a.res[k]).toBeCloseTo(b.res[k], 0);
  });
  it('al cerrarla acaba su viaje y suelta la nave; si dejáis de comerciar, se cierra sola', () => {
    const p = mercader(), { x } = abre(p); p.cierraRuta(p.rutas[0].id); expect(p.rutas[0].cierra).toBe(true); p.avanza(x.min + 1); expect(p.rutas).toEqual([]); expect(p.libres('carguero')).toBe(2);
    const { q, x: y } = abre(p), j = p.jug[q.de]; (p as unknown as { rel: Record<number, number> }).rel[j.plaza] = 0; j.rel = 0; p.avanza(p.t + y.min + 1); expect(p.rutas).toEqual([]); expect(p.cronica.some((n) => n.clave === 'n.ruta.fin')).toBe(true);
  });
  it('se guarda y se recupera', () => { const p = mercader(); abre(p); p.avanza(5); const q = new Partida(U(), p.yo, JSON.parse(JSON.stringify(p.guarda()))); expect(q.rutas).toEqual(p.rutas); expect(q.libres('carguero')).toBe(1); q.avanza(6); expect(q.trafico.length).toBe(1); });
});

describe('cambios entre vecinos', () => {
  const red = (p: Partida): JugadorRed => JSON.parse(JSON.stringify(p.publico()));
  /** Dos personas conectadas: `pasa` lleva a cada una lo que ha escrito la otra. */
  function dos() {
    const u = U({ bots: false }), a = nueva(u, 0), b = nueva(u, 1), trato = [{ a: 'a', b: 'b', nivel: 2 as const, propuesta: 2 as const, de: 'a' }], j = (p: Partida, uid: string) => p.jug.find((x) => x.uid === uid)!;
    const pasa = () => { const d = (): Dialogo[] => [{ a: 'a', b: 'b', da: a.jug[1].uid ? a.misActos(j(a, 'b')) : [], db: b.jug[1].uid ? b.misActos(j(b, 'a')) : [] }]; a.recibe([red(a), red(b)], trato, d()); b.recibe([red(a), red(b)], trato, d()); };
    pasa(); pasa(); for (const p of [a, b]) { p.naves.carguero = 1; p.naves.arca = 1; p.res = { cosecha: 1000, cristal: 1000, saber: 500, influencia: 0 }; p.sitios[0].nv = 2; } return { a, b, pasa, A: () => j(b, 'a'), B: () => j(a, 'b') };
  }
  const ARCA = NAVES[4], hasta = (ps: Partida[], t: number) => ps.forEach((p) => p.avanza(t));
  it('quien ofrece aparta lo suyo, quien acepta paga, y a cada uno le llega lo del otro', () => {
    const { a, b, pasa, A, B } = dos(); expect(a.ofreceCambio(B(), 'cristal', 300, 'cosecha', 360, ARCA)).toBe(''); expect(a.res.cristal).toBe(700); expect(a.libres('arca')).toBe(0); expect(a.pegaCambio(B(), 'cristal', 300, 'cosecha', 360, NAVES[2])).toBe('pega.yaofreces'); pasa();
    const [x] = b.cambiosDe(A()); expect(x).toMatchObject({ da: 'cristal', v: 300, pide: 'cosecha', w: 360 }); expect(b.contestaCambio(A(), x.id, true)).toBe(''); expect(b.res.cosecha).toBe(640); expect(b.contestaCambio(A(), x.id, true)).toBe('pega.yano'); pasa(); expect(a.envios[0].sale).toBeDefined();
    const c = a.res.cosecha, k = b.res.cristal; hasta([a, b], x.m + 1); expect(b.res.cristal - k).toBeGreaterThanOrEqual(300); expect(b.llegadas).toEqual([]); expect(a.envios.length).toBe(1); hasta([a, b], 2 * x.m + 2); expect(a.res.cosecha - c).toBeGreaterThanOrEqual(360); expect(a.envios).toEqual([]); expect(a.libres('arca')).toBe(1);
  });
  it('si dice que no, o nadie contesta, lo ofrecido vuelve', () => {
    const { a, b, pasa, A, B } = dos(); a.ofreceCambio(B(), 'saber', 100, 'cosecha', 300, ARCA); pasa(); b.contestaCambio(A(), b.cambiosDe(A())[0].id, false); pasa(); expect(a.res.saber).toBe(500); expect(a.envios).toEqual([]);
    a.ofreceCambio(B(), 'saber', 100, 'cosecha', 300, ARCA); pasa(); expect(a.res.saber).toBe(400); hasta([a, b], ESPERA_CAMBIO + 5); expect(a.envios).toEqual([]); expect(a.res.saber).toBeGreaterThanOrEqual(500); pasa(); expect(b.cambiosDe(A())).toEqual([]);
  });
  it('si acepta en el último momento y me entero tarde, vale igual y no se duplica nada', () => {
    const { a, b, pasa, A, B } = dos(); a.ofreceCambio(B(), 'cristal', 300, 'cosecha', 360, ARCA); pasa(); b.avanza(ESPERA_CAMBIO - 1); b.contestaCambio(A(), b.cambiosDe(A())[0].id, true); a.avanza(ESPERA_CAMBIO + 10); expect(a.envios).toEqual([]); const antes = { ...a.res }; pasa(); expect(a.res.cristal).toBeCloseTo(antes.cristal - 300); expect(a.res.cosecha).toBeCloseTo(antes.cosecha + 360); pasa(); expect(a.res.cosecha).toBeCloseTo(antes.cosecha + 360);
  });
  it('una oferta injusta que llega de fuera no existe', () => { const { a, b, pasa, A, B } = dos(); a.ofreceCambio(B(), 'cristal', 300, 'cosecha', 360, ARCA); a.misActos(B()).forEach((x) => { if (x.k === 'cambio') x.w = 1; }); pasa(); expect(b.cambiosDe(A())).toEqual([]); });
  it('un robot acepta el precio del día y rechaza algo mejor', () => {
    const p = mercader(); p.naves.arca = 2; const j = p.jug.find((x) => x.bot)!, pr = p.precios().cosecha, w = Math.floor(justo('cosecha', 300, 'cristal') * pr); expect(p.ofreceCambio(j, 'cosecha', 300, 'cristal', w, ARCA)).toBe(''); p.avanza(40); expect(p.envios[0]?.sale).toBeDefined();
    const q = mercader(); q.naves.arca = 2; const i = q.jug.find((x) => x.bot)!; q.ofreceCambio(i, 'cosecha', 300, 'cristal', 300, ARCA); q.avanza(40); expect(q.envios).toEqual([]); expect(q.res.cosecha).toBeGreaterThanOrEqual(5000);
  });
});
