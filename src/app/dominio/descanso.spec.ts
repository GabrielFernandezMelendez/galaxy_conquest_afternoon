import { NAVES } from './catalogo';
import { cambia, Descanso, finDescanso } from './descanso';
import { creaAzar, Universo } from './galaxia';
import { JugadorRed, Partida } from './partida';

// El universo nace a las 12:00 UTC de un día cualquiera
const MEDIODIA = Date.UTC(2026, 5, 1, 12), U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: MEDIODIA, creador: 'a', ...o });
const nueva = (plaza = 0, u = U()) => new Partida(u, { uid: 'p' + plaza, nick: 'p' + plaza, plaza }, null, 0, creaAzar(3)), once: Descanso = { m: 23 * 60, desde: 0 };
const arma = (p: Partida) => { p.sitios[3] = { e: 'hangar', nv: 3 }; p.cazas = { centella: 6 }; p.pasos.add('nave'); p.naves.arca = 1; };
const red = (p: Partida): JugadorRed => JSON.parse(JSON.stringify(p.publico())) as JugadorRed;

describe('descanso', () => {
  it('dura ocho horas reales y da igual la medianoche', () => {
    const u = U(); expect(finDescanso(once, u, 10 * 60)).toBe(600); expect(finDescanso(once, u, 11 * 60)).toBeCloseTo(19 * 60); expect(finDescanso(once, u, 14 * 60)).toBeCloseTo(19 * 60); expect(finDescanso(once, u, 19 * 60)).toBe(19 * 60); expect(finDescanso(once, u, 35 * 60 + 5)).toBeCloseTo(43 * 60); expect(finDescanso(null, u, 700)).toBe(700);
  });
  it('en el ritmo rápido también son ocho horas de reloj', () => { const u = U({ ritmo: 30 }); expect(finDescanso(once, u, 12 * 60 * 30)).toBeCloseTo(19 * 60 * 30); expect(finDescanso(once, u, 10 * 60 * 30)).toBe(18000); });
  it('un cambio no toca el descanso de hoy', () => { const u = U(), d = cambia(once, 2 * 60, 700, 12 * 60); expect(finDescanso(d, u, 11.5 * 60)).toBeCloseTo(19 * 60); expect(finDescanso(d, u, 13 * 60)).toBe(13 * 60); expect(finDescanso(d, u, 15 * 60)).toBeCloseTo(22 * 60); expect(cambia(d, 60, 705, 12 * 60).antes).toBe(23 * 60); });
  it('se puede acabar antes, pero solo el de ese día', () => { const u = U(), d = { ...once, corte: 12 * 60 }; expect(finDescanso(d, u, 11.5 * 60)).toBeCloseTo(19 * 60); expect(finDescanso(d, u, 13 * 60)).toBe(13 * 60); expect(finDescanso(d, u, 36 * 60)).toBeCloseTo(43 * 60); });
  it('quien descansa no sale a pelear hasta que acaba o se levanta', () => {
    const p = nueva(), x = p.planetas.filter((q) => q.de > 0).sort((a, b) => p.lejos(a) - p.lejos(b))[0]; arma(p); p.descanso = once; p.avanza(13 * 60); arma(p); expect(p.pega(x, 'asalto', NAVES[4], false, { centella: 3 })).toBe('pega.descansas'); expect(p.pega(x, 'visita', NAVES[4])).toBe(''); p.despierta(); expect(p.descansa()).toBe(0); expect(p.pega(x, 'asalto', NAVES[4], false, { centella: 3 })).toBe('');
  });
  it('los robots esperan en órbita a que acabe mi descanso', () => {
    const p = nueva(); p.descanso = once; p.avanza(12 * 60); const bot = p.jug.find((j) => j.bot) as (typeof p.jug)[0]; p.asalta(bot, p.natal, { centella: 4 }, 60); const v = p.amenazas()[0]; expect(v.espera).toBe(13 * 60); expect(v.llega).toBeCloseTo(19 * 60);
    p.avanza(18 * 60); expect(p.combates).toHaveLength(0); p.avanza(19 * 60 + 0.1); expect(p.combates.some((b) => b.contra === 0)).toBe(true);
  });
  it('dos personas ven la misma espera, y la nave vuelve en lo que tarda el viaje', () => {
    const u = U({ bots: false }), a = nueva(0, u), b = nueva(1, u); b.descanso = once; arma(a); for (const p of [a, b]) p.avanza(12 * 60); arma(a); a.recibe([red(b)], []); const meta = a.planetas[b.natal.id]; expect(a.jug[meta.de].plaza).toBe(1);
    expect(a.envia(meta, 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 5 } })).toBe(''); const v = a.misVuelos()[0], viaje = (v.espera ?? 0) - v.sale; expect(viaje).toBeGreaterThan(0); expect(v.llega).toBeCloseTo(19 * 60); b.recibe([red(a)], []); expect(b.amenazas()[0].llega).toBeCloseTo(19 * 60); expect(b.amenazas()[0].espera).toBeCloseTo(v.espera ?? 0);
    a.avanza(15 * 60); a.retira(v.id); expect(v.vuelta).toBe(true); expect(v.llega - 15 * 60).toBeCloseTo(viaje);
  });
  it('si cambia su descanso, mi escuadra se ajusta', () => {
    const u = U({ bots: false }), a = nueva(0, u), b = nueva(1, u); arma(a); for (const p of [a, b]) p.avanza(12 * 60); arma(a); a.recibe([red(b)], []); a.envia(a.planetas[b.natal.id], 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 5 } }); const v = a.misVuelos()[0]; expect(v.espera).toBeUndefined(); const llega = v.llega; b.descanso = once; a.recibe([red(b)], []); expect(v.espera).toBe(llega); expect(v.llega).toBeCloseTo(19 * 60);
  });
  it('se guarda y se recupera', () => { const p = nueva(); p.descanso = once; p.ponDescanso(120, 900); const q = new Partida(U(), p.yo, JSON.parse(JSON.stringify(p.guarda())), 0, creaAzar(1)); expect(q.descanso).toEqual({ m: 120, desde: 900, antes: 1380 }); });
});
