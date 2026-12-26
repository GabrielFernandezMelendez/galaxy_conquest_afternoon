import { NAVES, RECURSOS, TIPOS } from './catalogo';
import { ADORNOS, clave, cumplido, Encargo, HABITANTES, reparte, Situacion } from './encargos';
import { creaAzar, Universo } from './galaxia';
import { Partida } from './partida';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o });
const nueva = (u = U()) => { const p = new Partida(u, { uid: 'a', nick: 'a', plaza: 0 }, null, 0, creaAzar(3)); p.avanza(1); return p; };
const S = (o: Partial<Situacion> = {}): Situacion => ({ niveles: { hogar: 1, huerto: 1, mina: 1, puerto: 1 }, hueco: true, biomas: ['hielo', 'arena'], colonia: [90, 70], vecino: true, conocido: true, nave: [60, 40], caza: [60, 90], estudio: true, fuera: [], incursiones: 3, coste: () => [10, 10], alcanza: () => true, ritmo: { cosecha: 4, cristal: 3, saber: 1, influencia: 0.1 }, ...o });
const cumple = (p: Partida, i: number) => { p.encargos[i].va = p.encargos[i].pide; };

describe('encargos', () => {
  it('pide tres cosas al día, de habitantes distintos y siempre con premio', () => {
    for (let k = 0; k < 200; k++) { const l = reparte(creaAzar(k), S()); expect(l).toHaveLength(3); expect(new Set(l.map((x) => x.de)).size).toBe(3); for (const x of l) { expect(HABITANTES[x.de]).toBeTruthy(); expect(Object.values(x.premio).every((v) => v > 0)).toBe(true); } }
  });
  it('no pide nada que no se pueda hacer', () => {
    for (let k = 0; k < 200; k++) for (const x of reparte(creaAzar(k), S({ biomas: [], vecino: false, conocido: false, caza: null, hueco: false, niveles: { huerto: 4 } }))) expect(['estudia', 'nave']).toContain(x.tarea);
    expect(reparte(creaAzar(1), S({ alcanza: () => false, vecino: false, conocido: false, estudio: false, biomas: [] }))).toEqual([]);
  });
  it('los mismos datos dan siempre los mismos encargos', () => { expect(reparte(creaAzar(5), S())).toEqual(reparte(creaAzar(5), S())); expect(nueva().encargos).toEqual(nueva().encargos); });
  it('cuenta lo que se hace en la partida', () => {
    const p = nueva(), pon = (x: Partial<Encargo>) => { p.encargos = [{ de: 'tila', tarea: 'viajes', pide: 1, va: 0, premio: { saber: 40 }, cobrado: false, ...x }]; return p.encargos[0]; }, libre = p.planetas.filter((x) => x.de < 0 && !x.reservado && p.lejos(x) <= 3).sort((a, b) => p.lejos(a) - p.lejos(b))[0];
    const mal = { ...pon({ tarea: 'funda', que: libre.tipo === 'hielo' ? 'arena' : 'hielo' }) }, bien: Encargo = { ...mal, que: libre.tipo }, viaje: Encargo = { ...mal, tarea: 'viajes', que: undefined }; p.encargos = [mal, bien, viaje];
    expect(p.envia(libre, 'colonia', NAVES[0], TIPOS[libre.tipo])).toBe(''); expect(p.encargos.map(cumplido)).toEqual([false, false, true]); p.avanza(20); expect(p.encargos.map(cumplido)).toEqual([false, true, true]);
    const sube = pon({ tarea: 'sube', que: 'huerto', nv: 2 }); p.res.cosecha = p.res.cristal = 9999; const i = p.sitios.findIndex((s) => s.e === 'huerto'); expect(p.construye(i, 'huerto')).toBe(true); expect(cumplido(sube)).toBe(false); p.avanza(60); expect(cumplido(sube)).toBe(true);
    const torre = pon({ tarea: 'sube', que: 'torre' }); p.construye(p.sitios.findIndex((s) => !s.e), 'misiles'); p.avanza(70); expect(cumplido(torre)).toBe(true);
  });
  it('el premio se cobra una vez y con los tres llega un adorno', () => {
    const p = nueva(), x = p.encargos[0], r = RECURSOS.find((k) => x.premio[k]) as 'cosecha', antes = p.res[r]; expect(p.cobra(0)).toBe(false); cumple(p, 0); expect(p.cobra(0)).toBe(true); expect(p.res[r]).toBeCloseTo(antes + (x.premio[r] ?? 0)); expect(p.cobra(0)).toBe(false);
    cumple(p, 1); p.cobra(1); expect(p.adornos).toHaveLength(0); cumple(p, 2); p.cobra(2); expect(p.adornos.map((a) => a.id)).toEqual([ADORNOS[0]]); expect(p.fiesta?.id).toBe(ADORNOS[0]); expect(p.publico().adornos).toHaveLength(1); expect(p.adornosDe(p.natal)).toHaveLength(1);
  });
  it('cada día llegan otros y lo que quedó sin recoger se cobra solo', () => {
    const p = nueva(), ayer = p.encargos.map(clave); [0, 1, 2].forEach((i) => cumple(p, i)); p.avanza(1441); expect(p.adornos).toHaveLength(1); expect(p.encargos.some((x) => ayer.includes(clave(x)))).toBe(false); expect(p.encargos.every((x) => !x.cobrado)).toBe(true);
  });
  it('deja cambiar uno al día, y solo si no está cumplido', () => {
    const p = nueva(), antes = p.encargos.map(clave); cumple(p, 0); expect(p.cambiaEncargo(0)).toBe(false); expect(p.cambiaEncargo(1)).toBe(true); expect(clave(p.encargos[1])).not.toBe(antes[1]); expect(new Set(p.encargos.map((x) => x.de)).size).toBe(3); expect(p.cambiaEncargo(2)).toBe(false); p.avanza(1441); expect(p.cambiosEncargo).toBe(1);
  });
  it('con los doce adornos da influencia', () => { const p = nueva(); p.adornos = ADORNOS.map((id) => ({ id, lo: 0, la: 0, giro: 0 })); const antes = p.res.influencia; [0, 1, 2].forEach((i) => { cumple(p, i); p.cobra(i); }); expect(p.adornos).toHaveLength(12); expect(p.fiesta?.id).toBeNull(); expect(p.res.influencia).toBeGreaterThanOrEqual(antes + 12); });
  it('se guarda y se recupera', () => { const p = nueva(); cumple(p, 0); p.cobra(0); p.adornos = [{ id: 'fuente', lo: 1, la: 0.5, giro: 0 }]; p.mueveAdorno('fuente', 0.12345, 0.2, 1); const q = new Partida(U(), p.yo, JSON.parse(JSON.stringify(p.guarda())), 0, creaAzar(1)); expect(q.encargos).toEqual(p.encargos); expect(q.adornos).toEqual([{ id: 'fuente', lo: 0.123, la: 0.2, giro: 1 }]); q.avanza(30); expect(q.encargos).toEqual(p.encargos); });
});
