import { NAVES, TIPOS } from './catalogo';
import { creaAzar, Universo } from './galaxia';
import { GESTAS, Gesta, Hecho, leeGestas, reune } from './registro';
import { Partida } from './partida';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o });
const nueva = (uid = 'a', plaza = 0, u = U()) => new Partida(u, { uid, nick: uid, plaza }, null, 0, creaAzar(3));
const cruza = (a: Partida, b: Partida) => { const l = [a.publico(), b.publico()]; a.recibe(l, []); b.recibe(l, []); };
const de = (p: Partida, plaza: number) => p.registro().filter((h) => h.de === plaza).map((h) => h.k);

describe('registro de la galaxia', () => {
  it('cuenta lo mismo a todos: quién, qué, dónde y cuándo', () => {
    const a = nueva('a', 0), b = nueva('b', 1); cruza(a, b); const x = a.planetas.filter((p) => p.de < 0 && !p.reservado && a.lejos(p) <= 3).sort((p, q) => a.lejos(p) - a.lejos(q))[0];
    expect(a.envia(x, 'colonia', NAVES[0], TIPOS[x.tipo])).toBe(''); const llega = a.misVuelos()[0].llega; a.avanza(llega + 5); b.avanza(llega + 5); cruza(a, b);
    for (const p of [a, b]) { const l = p.registro().filter((h) => h.p === x.id); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ k: 'funda', de: 0 }); expect(l[0].t).toBeCloseTo(llega, 3); }
    expect(de(b, 0)).toEqual(['funda', 'llega']); expect(de(b, 1)).toEqual(['llega']);
  });
  it('los robots también salen, con los planetas que van ocupando', () => {
    const p = nueva(); p.avanza(6 * 1440); const l = p.registro(); expect(l.some((h) => h.k === 'funda' && p.enPlaza(h.de)?.bot)).toBe(true); for (const h of l) expect(h.t).toBeGreaterThanOrEqual(p.t - 2880);
    expect([...l].sort((a, b) => b.t - a.t)).toEqual(l);
  });
  it('un combate sale en directo y luego con su resultado, una sola vez', () => {
    const p = nueva(); p.res.cosecha = p.res.cristal = 1e6; const bot = p.jug.find((j) => j.bot)!; p.asalta(bot, p.natal, { martillo: 9 }, 10); p.avanza(p.t + 10.01);
    const v = p.registro()[0]; expect(v).toMatchObject({ k: 'pelea', de: bot.plaza, o: 0, p: p.natal.id }); p.avanza(p.finDe(p.combates[0]) + 0.01);
    const l = p.registro().filter((h) => h.p === p.natal.id); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ k: 'saquea', de: bot.plaza, o: 0 });
    // Lo que me hace un robot lo publico yo, para que lo vean los demás
    const b = nueva('b', 1); b.avanza(p.t); b.recibe([p.publico(), b.publico()], []); if (b.enPlaza(bot.plaza)?.bot) expect(b.registro().filter((h) => h.k === 'saquea')).toHaveLength(1);
  });
  it('guarda dos días y no más, y sobrevive a cerrar el juego', () => {
    const p = nueva(); p.avanza(10); expect(de(p, 0)).toEqual(['llega']); const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); expect(de(q, 0)).toEqual(['llega']);
    q.avanza(2879); expect(de(q, 0)).toEqual(['llega']); q.avanza(2900); expect(de(q, 0)).toEqual([]);
  });
  it('en el ritmo rápido también son dos días de verdad', () => { const p = nueva('a', 0, U({ ritmo: 30 })); p.avanza(30 * 1440); expect(de(p, 0)).toEqual(['llega']); });
  it('no se fía de lo que llega de fuera ni publica de más', () => {
    const raro = [{ t: 'ayer', k: 'funda' }, { t: 3, k: 'oro' }, null, { t: 5, k: 'era', v: 'x'.repeat(80) }] as unknown as Gesta[]; expect(leeGestas(raro, 4)).toEqual([{ t: 5, k: 'era', de: 4, p: undefined, o: undefined, v: 'x'.repeat(16) }]); expect(leeGestas('nada', 1)).toEqual([]);
    const p = nueva(); for (let i = 0; i < 40; i++) (p as unknown as { gesta(k: string, x: object): void }).gesta('era', { v: i }); expect(p.publico().gestas).toHaveLength(GESTAS.publica);
  });
  it('un pacto lo cuentan los dos y sale una vez', () => { const l: Hecho[] = [{ t: 100, k: 'pacto', de: 1, o: 2, p: 9 }, { t: 100.4, k: 'pacto', de: 2, o: 1, p: 9 }, { t: 90, k: 'era', de: 1, v: '2' }]; expect(reune(l, 0, 200)).toHaveLength(2); });
});
