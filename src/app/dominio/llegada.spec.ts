import { SABERES } from './catalogo';
import { doctrinaDe } from './doctrinas';
import { creaAzar, distancia, generaGalaxia, limpiaCodigo, plazaLibre, plazasRobot, Universo } from './galaxia';
import { DIA_TARDE, enlaceDe, LUCEROS_INVITA, MAX_INVITADOS, ordenPlazas, quienInvita, regaloDe, VIAJE_REGALO } from './llegada';
import { Partida } from './partida';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o });
const nueva = (uid = 'a', plaza = 0, u = U()) => new Partida(u, { uid, nick: uid, plaza }, null, 0, creaAzar(3));

describe('quien llega', () => {
  it('el enlace lleva a quien invita y el código se sigue leyendo igual', () => {
    const l = enlaceDe('https://galaxy.app', 'LUNA-7Q4K2', 3); expect(l).toBe('https://galaxy.app/u/LUNA-7Q4K2?de=3'); expect(limpiaCodigo(l)).toBe('LUNA-7Q4K2'); expect(quienInvita(l)).toBe(3); expect(quienInvita('LUNA-7Q4K2')).toBeNull(); expect(quienInvita('https://x/u/LUNA-7Q4K2?de=abc')).toBeNull(); expect(limpiaCodigo('https://galaxy.app/u/LUNA-7Q4K2/')).toBe('LUNA-7Q4K2');
  });
  it('nace en el sitio libre más cercano a quien invita, y antes en uno vacío que en el de un robot', () => {
    for (const de of [0, 4, 9]) { const u = U(), g = generaGalaxia(u.semilla, u.tamano).natales, usadas = new Set([0, de]), z = plazaLibre(u, usadas, ordenPlazas(u, de)), d = (i: number) => distancia(g[i], g[de]); for (let i = 0; i < 12; i++) if (!usadas.has(i)) expect(d(z)).toBeLessThanOrEqual(d(i)); }
    const u = U({ robots: 6 }), r = plazasRobot(u), z = plazaLibre(u, new Set([0, 1]), ordenPlazas(u, 1)); expect(r.has(z)).toBe(false); expect(new Set(ordenPlazas(u, 5)).size).toBe(12);
    // Sin invitación, como siempre
    expect(plazaLibre(u, new Set([0]), ordenPlazas(u, null))).toBe(plazaLibre(u, new Set([0]))); expect(plazaLibre(U(), new Set(Array.from({ length: 12 }, (_, i) => i)), ordenPlazas(U(), 2))).toBe(-1);
  });
  it('quien entra tarde ya sabe la era I y tiene los primeros edificios', () => {
    const p = nueva(); p.acoge(19 * 1440); expect(p.dia).toBe(20); expect(SABERES.filter((s) => s.era === 1 && !doctrinaDe(s.id)).every((s) => p.tec.has(s.id))).toBe(true); expect(p.sitios.filter((s) => s.nv >= 3).length).toBe(5); expect(p.pasos.has('lab')).toBe(true); expect(p.bienvenida).toEqual({ dia: 20, de: null, tarde: true }); expect(p.publico().nace).toBe(19 * 1440); expect(p.registro().filter((h) => h.k === 'llega')).toHaveLength(1); expect(p.avisos.map((n) => n.clave)).toEqual([]);
    const q = nueva(); q.acoge(10); expect(q.bienvenida).toBeNull(); expect(q.tec.size).toBe(nueva().tec.size); expect(DIA_TARDE).toBeGreaterThan(2);
  });
  it('el carguero llega con recursos y los dos ganan luceros, una vez por amigo', () => {
    const a = nueva('a', 0), b = nueva('b', 1); a.avanza(2 * 1440); b.acoge(2 * 1440, 0); expect(b.bienvenida).toEqual({ dia: 3, de: 0, tarde: false }); const l = () => { const x = [a.publico(), b.publico()]; a.recibe(x, []); b.recibe(x, []); }; l(); expect(a.luceros).toBe(LUCEROS_INVITA); l(); expect(a.luceros).toBe(LUCEROS_INVITA);
    b.avanza(b.t + 1); expect(b.trafico).toHaveLength(1); a.avanza(b.t); expect(a.trafico).toHaveLength(1); const antes = b.res.cosecha, r = b.ritmo().cosecha; b.avanza(2 * 1440 + VIAJE_REGALO + 0.01); expect(b.res.cosecha - antes).toBeCloseTo(regaloDe(3).cosecha + r * (VIAJE_REGALO - 0.99), 0); expect(b.luceros).toBe(LUCEROS_INVITA); expect(b.cronica[0].clave).toBe('n.regalo'); const c = new Partida(U(), { uid: 'b', nick: 'b', plaza: 1 }, JSON.parse(JSON.stringify(b.guarda()))); c.avanza(c.t + 60); expect(c.cronica.filter((n) => n.clave === 'n.regalo')).toHaveLength(1);
    // Hay un tope por temporada
    a.recibe([a.publico(), ...Array.from({ length: 9 }, (_, i) => ({ uid: 'z' + i, nick: 'z' + i, plaza: i + 2, reclamos: [], vuelos: [], invita: 0 }))], []); expect(a.luceros).toBe(LUCEROS_INVITA * MAX_INVITADOS);
  });
});
