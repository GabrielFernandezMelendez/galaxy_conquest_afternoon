import { creaAzar, plazasRobot, Universo } from './galaxia';
import { apuntaEnvio, Aporte, DIA_FARO, enviosRobot, leeEnvios, levanta, PISOS } from './faro';
import { Partida } from './partida';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o });
const nueva = (uid = 'a', plaza = 0, u = U()) => new Partida(u, { uid, nick: uid, plaza }, null, 0, creaAzar(3)), INI = (DIA_FARO - 1) * 1440, FIN = 42 * 1440;
const rica = (p: Partida) => { for (const k in p.res) p.res[k as 'saber'] = 1e8; return p; };

describe('el Faro', () => {
  it('se levanta en orden, lo que sobra pasa al piso siguiente y cada piso es de quien más pone', () => {
    const l: Aporte[] = [{ t: INI + 1, plaza: 1, n: 4 }, { t: INI + 2, plaza: 2, n: 4 }, { t: INI + 3, plaza: 1, n: 4 }, { t: INI + 4, plaza: 3, n: 4 }], e = levanta(l, INI + 9, () => 2, []);
    expect(e.pisos.map((p) => [p.id, p.va, p.meta])).toEqual([['cimientos', 14, 14], ['torre', 2, 14]]); expect(e.pisos[0].de).toBe(1); expect(e.pisos[0].fin).toBe(INI + 4); expect(e.en).toBe(1); expect(e.encendido).toBeNull(); expect([...e.ayudan]).toEqual([1, 2, 3]);
    // Los aliados suman juntos: el piso cambia de manos y se lo queda quien más puso de los dos
    expect(levanta(l, INI + 9, () => 2, [[2, 3]]).pisos[0]).toMatchObject({ de: 1 }); expect(levanta([...l.slice(0, 1), ...l.slice(1, 2), { t: INI + 3, plaza: 3, n: 3 }, { t: INI + 4, plaza: 4, n: 3 }], INI + 9, () => 2, [[2, 3]]).pisos[0].de).toBe(2);
  });
  it('encendido no admite más, y lo que llega antes de tiempo no cuenta', () => {
    const l = Array.from({ length: 40 }, (_, i) => ({ t: INI + i, plaza: i % 3, n: 4 })), e = levanta(l, FIN, () => 1, []); expect(e.encendido).toBe(INI + 8); expect(e.en).toBe(5); expect(e.pisos.reduce((a, p) => a + p.va, 0)).toBe(35); expect(levanta([{ t: INI - 5, plaza: 1, n: 4 }], FIN, () => 1, []).pisos[0].va).toBe(0);
  });
  it('con un empate gana quien llegó antes, y darlo todo no basta para llevarse los cinco pisos', () => {
    expect(levanta([{ t: INI + 1, plaza: 5, n: 4 }, { t: INI + 2, plaza: 2, n: 4 }, { t: INI + 3, plaza: 7, n: 4 }, { t: INI + 9, plaza: 8, n: 2 }], FIN, () => 2, []).pisos[0].de).toBe(5);
    const r = plazasRobot(U()); let pisos = 0; for (let semilla = 1; semilla <= 60; semilla++) { const mio = Array.from({ length: 22 }, (_, d) => ({ t: INI + d * 1440 + 1000, plaza: 0, n: 4 })); pisos += levanta([...enviosRobot({ semilla }, r), ...mio], FIN, () => 12, []).pisos.filter((p) => p.de === 0).length; } expect(pisos / 60).toBeGreaterThan(1.5); expect(pisos / 60).toBeLessThan(3.2);
  });
  it('quien llega tarde no encarece los pisos que ya estaban empezados', () => { const l = [{ t: INI + 1, plaza: 1, n: 4 }, { t: INI + 2, plaza: 1, n: 4 }], e = levanta(l, FIN, (t) => (t > INI + 1 ? 2 : 1), []); expect(e.pisos.map((p) => p.meta)).toEqual([7, 14]); });
  it('los envíos se publican en un número y lo raro se descarta', () => { expect(leeEnvios([apuntaEnvio(30000.7, 3)], 4)).toEqual([{ t: 30000, plaza: 4, n: 3 }]); expect(leeEnvios(['x', 300009, 5, null, 300000], 1)).toEqual([]); expect(leeEnvios({}, 1)).toEqual([]); });
  it('solo con robots se enciende en los últimos días o se queda a un paso', () => {
    let si = 0; for (let semilla = 1; semilla <= 40; semilla++) { const r = plazasRobot(U()), e = levanta(enviosRobot({ semilla }, r), FIN, () => 12, []); if (e.encendido !== null) { si++; expect(e.encendido).toBeGreaterThan(34 * 1440); } else expect(e.en).toBe(4); } expect(si).toBeGreaterThan(10);
  });
  it('mandarlo todo cada día adelanta la luz, da pisos y suma mapa', () => {
    const p = nueva(); p.avanza(INI - 10); expect(p.pegaFaro(['saber'])).toBe('pega.sinfaro'); const antes = p.dominio();
    for (let d = DIA_FARO; d <= 42; d++) { p.avanza((d - 1) * 1440 + 30); rica(p); if (p.faro().encendido !== null) break; const s = p.res.saber, c = p.jornada('saber'); expect(p.llevaFaro(['cosecha', 'cristal', 'saber', 'influencia'])).toBe(''); expect(s - p.res.saber).toBe(c); expect(p.pegaFaro(['saber'])).toBe('pega.manana'); }
    const e = p.faro(); expect(e.encendido).not.toBeNull(); expect(p.pegaFaro(['saber'])).toBe('pega.encendido'); const n = p.pisosDe(0); expect(n).toBeGreaterThanOrEqual(1); expect(p.dominio()).toBeCloseTo(antes + n, 5); expect(p.clasificacion().find((x) => !x.j.id)!.v).toBeCloseTo(p.dominio(), 8);
    expect(p.registro().filter((h) => h.k === 'piso' || h.k === 'faro').length).toBeGreaterThan(0); expect(p.cronica.some((x) => x.clave === 'n.faro')).toBe(true);
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); expect(q.faro().encendido).toBe(e.encendido); q.avanza(FIN); expect(q.cronica.filter((x) => x.clave === 'n.faro')).toHaveLength(1);
  });
  it('dos personas ven el mismo Faro', () => {
    const a = nueva('a', 0), b = nueva('b', 1); for (const p of [a, b]) { p.avanza(INI + 60); rica(p); } a.llevaFaro(['cosecha', 'saber']); b.llevaFaro(['cristal']); const l = [a.publico(), b.publico()]; a.recibe(l, []); b.recibe(l, []);
    const ver = (p: Partida) => p.faro().pisos.map((x) => ({ ...x, por: [...x.por] })); expect(ver(a)).toEqual(ver(b)); expect(a.faro().pisos[0].por.get(1)).toBe(1); expect(PISOS).toHaveLength(5);
  });
});
