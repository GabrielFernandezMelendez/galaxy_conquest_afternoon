import { describe, expect, it } from 'vitest';
import { NAVES, Recurso } from './catalogo';
import { HABITANTES, IdVecino } from './encargos';
import { DESTINOS, exito, Expedicion, HALLAZGOS, IDS_DESTINO, LUCEROS_REPETIDO, mitad, promete, resuelve, RIESGO } from './expediciones';
import { creaAzar, Universo } from './galaxia';
import { Partida } from './partida';
import { VALE } from './rutas';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o });
const nueva = () => { const p = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, null, 0, creaAzar(5)); p.naves.lanzadera = 1; return p; }, LANZADERA = NAVES[1];
const E = (o: Partial<Expedicion> = {}): Expedicion => ({ d: 'dormida', van: ['tila', 'cosmo'], nave: 'lanzadera', sale: 0, llega: 1200, premio: { cosecha: 1000, saber: 100 }, suceso: 0, dado: 0.75, azar: 0.5, ...o }), vale = (b: Partial<Record<Recurso, number>>) => (b.cosecha ?? 0) + (b.cristal ?? 0) * VALE.cristal + (b.saber ?? 0) * VALE.saber;

describe('expediciones', () => {
  it('cada hallazgo es de un solo destino y siempre hay dos a quienes se les da bien', () => { expect(IDS_DESTINO.flatMap((d) => DESTINOS[d].hallazgos).sort()).toEqual([...HALLAZGOS].sort()); for (const d of IDS_DESTINO) { expect(DESTINOS[d].aptos.length).toBe(2); expect(DESTINOS[d].aptos.every((v) => v in HABITANTES)).toBe(true); } });
  it('traen menos de una décima parte de lo que se produce mientras están fuera', () => {
    const r = { cosecha: 60, cristal: 50, saber: 14, influencia: 3 }, porMin = vale(r); for (const d of IDS_DESTINO) { const v = vale(promete(d, r)); expect(v).toBeGreaterThan(porMin * DESTINOS[d].paga * 0.93); expect(v).toBeLessThan(porMin * DESTINOS[d].paga * 1.07); expect(v / (porMin * DESTINOS[d].min)).toBeLessThan(0.11); }
    // Arriesgarse compensa un poco, pero nunca llega a duplicar el premio
    const media = (n: number) => (RIESGO.base + n * RIESGO.apto) * RIESGO.bien + (1 - RIESGO.base - n * RIESGO.apto) * RIESGO.mal; expect(media(0)).toBeGreaterThan(1); expect(media(2)).toBeLessThan(1.25);
  });
  it('arriesgarse puede salir bien o mal, y lo seguro trae lo previsto', () => {
    expect(exito('dormida', ['tila', 'cosmo'])).toBeCloseTo(0.8); expect(exito('dormida', ['mei', 'pia'])).toBeCloseTo(0.6); expect(resuelve(E(), [])).toMatchObject({ bien: null, premio: { cosecha: 1000, saber: 100 } });
    expect(resuelve(E({ arriesga: true }), [])).toMatchObject({ bien: true, premio: { cosecha: 1400, saber: 140 } }); expect(resuelve(E({ arriesga: true, van: ['mei', 'pia'] }), [])).toMatchObject({ bien: false, premio: { cosecha: 500, saber: 50 } }); expect(resuelve(E({ arriesga: false }), []).bien).toBeNull();
  });
  it('no repite hallazgos; con los tres de un sitio, da luceros', () => {
    for (let a = 0; a < 1; a += 0.09) { const h = resuelve(E({ azar: a }), ['robot']).hallazgo; expect(['regadera', 'reloj']).toContain(h); } expect(resuelve(E(), ['robot', 'regadera', 'reloj'])).toMatchObject({ hallazgo: null, luceros: LUCEROS_REPETIDO }); expect(resuelve(E({ d: 'escarcha', azar: 0.3 }), [])).toMatchObject({ hallazgo: null, luceros: 0 });
  });
  it('sale una sola a la vez, con dos habitantes y una nave que no sea la cápsula, y no gasta incursión', () => {
    const p = nueva(); expect(p.pegaExpedicion('escarcha', ['odo', 'odo'], LANZADERA)).toBe('pega.pareja2'); expect(p.pegaExpedicion('escarcha', ['odo', 'pia'], NAVES[0])).toBe('pega.capsula'); expect(p.lanzaExpedicion('escarcha', ['odo', 'pia'], LANZADERA)).toBe(''); expect(p.libres('lanzadera')).toBe(0); expect(p.misVuelos()).toEqual([]); expect(p.trafico.length).toBe(1); expect(p.lanzaExpedicion('escarcha', ['tila', 'mei'], LANZADERA)).toBe('pega.expedicion');
    p.avanza(60 * 0.99); expect(p.decidiendo()).toBe(false); expect(p.trafico.length).toBe(0); p.avanza(61); expect(p.decidiendo()).toBe(true); expect(p.cronica.some((n) => n.clave === 'n.expe.suceso')).toBe(true); p.decide(true); expect(p.decidiendo()).toBe(false); p.decide(false); expect(p.expedicion!.arriesga).toBe(true);
    const e = p.expedicion!, antes = { ...p.res }, r = p.ritmo(); p.avanza(e.llega); const v = p.vuelta!; expect(p.expedicion).toBeNull(); expect(p.libres('lanzadera')).toBe(1); expect(v.bien).toBe(e.dado < exito('escarcha', ['odo', 'pia'])); expect(p.res.cristal).toBeCloseTo(antes.cristal + (v.premio.cristal ?? 0) + r.cristal * (e.llega - 61), 0);
  });
  it('si nadie decide, van a lo seguro, y da igual cuándo se mire', () => {
    const a = nueva(), b = nueva(); for (const p of [a, b]) p.lanzaExpedicion('dormida', ['tila', 'cosmo'], LANZADERA); expect(mitad(a.expedicion!)).toBe(600); a.avanza(1300); for (let t = 5; t <= 1300; t += 5) b.avanza(t); expect(a.vuelta!.bien).toBeNull(); expect(a.vuelta).toEqual(b.vuelta); expect(a.hallazgos.length).toBe(1); expect(a.res.saber).toBeCloseTo(b.res.saber, 1);
  });
  it('quien está de viaje no pide encargos', () => { const p = nueva(), van: [IdVecino, IdVecino] = ['tila', 'cosmo']; p.naves.lanzadera = 2; p.lanzaExpedicion('dormida', van, LANZADERA); p.avanza(1.1 * 1440 > 1200 ? 1199 : 0); p.expedicion!.llega = 5000; p.avanza(1441); expect(p.encargos.length).toBeGreaterThan(0); expect(p.encargos.some((x) => van.includes(x.de))).toBe(false); });
  it('no deja salir si la temporada acaba antes, y se guarda y se recupera', () => {
    const p = nueva(); p.lanzaExpedicion('murmullo', ['pia', 'mei'], LANZADERA); p.avanza(300); const q = new Partida(U(), p.yo, JSON.parse(JSON.stringify(p.guarda()))); expect(q.expedicion).toEqual(p.expedicion); expect(q.decidiendo()).toBe(true); q.avanza(481); expect(q.vuelta).not.toBeNull(); q.t = 42 * 1440 - 100; expect(q.pegaExpedicion('escarcha', ['pia', 'mei'], LANZADERA)).toBe('pega.tardeexpe');
  });
});
