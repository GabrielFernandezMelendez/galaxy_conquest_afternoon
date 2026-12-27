import { NAVES, SABERES, TIPOS } from './catalogo';
import { finDescanso } from './descanso';
import { doctrinaDe, DOCTRINAS } from './doctrinas';
import { creaAzar, distancia, generaGalaxia, Universo } from './galaxia';
import { Partida } from './partida';
import { carreras, colocaReliquias, DIA_RELIQUIAS, FASES, IdReliquia, IDS_RELIQUIA, MINUTOS_FASE } from './reliquias';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o });
const nueva = (uid = 'a', plaza = 0, u = U()) => new Partida(u, { uid, nick: uid, plaza }, null, 0, creaAzar(3));
const EMPIEZA = (DIA_RELIQUIAS - 1) * 1440, rica = (p: Partida) => { for (const k in p.res) p.res[k as 'saber'] = 1e7; return p; };
const cruza = (a: Partida, b: Partida) => { const l = [a.publico(), b.publico()]; a.recibe(l, []); b.recibe(l, []); };
/** Descifra una reliquia entera, sin parar. */
const logra = (p: Partida, planeta: number) => { for (let i = 0; i < FASES; i++) { expect(p.descifra(planeta)).toBe(''); p.avanza(p.t + MINUTOS_FASE + 0.01); } };
const de = (p: Partida, id: IdReliquia) => p.reliquias.find((r) => r.id === id)!.planeta;

describe('reliquias', () => {
  it('hay una de cada por cada doce jugadores, repartidas y sin quitarle nada a nadie', () => {
    for (let semilla = 1; semilla < 25; semilla++) {
      const g = generaGalaxia(semilla, 'pequeno'), l = colocaReliquias(g, { tamano: 'pequeno' }); expect(l.map((r) => r.id)).toEqual([...IDS_RELIQUIA]); expect(new Set(l.map((r) => r.planeta)).size).toBe(5); expect(colocaReliquias(generaGalaxia(semilla, 'pequeno'), { tamano: 'pequeno' })).toEqual(l);
      for (const r of l) { expect(g.agenda.some((a) => a.planeta === r.planeta)).toBe(false); expect(g.natales.some((n) => n.id === r.planeta)).toBe(false); }
      expect(Math.min(...l.flatMap((a, i) => l.slice(i + 1).map((b) => distancia(g.planetas[a.planeta], g.planetas[b.planeta]))))).toBeGreaterThan(1);
    }
    expect(colocaReliquias(generaGalaxia(3, 'grande'), { tamano: 'grande' })).toHaveLength(25);
  });
  it('su planeta no se puede colonizar ni descifrar antes de tiempo', () => {
    const p = rica(nueva()), r = p.reliquias[0], q = p.planetas[r.planeta]; expect(q.reservado).toBe(true); expect(p.pega(q, 'colonia', { ...NAVES[0], alcance: 99 })).toBe('pega.ocupado'); expect(p.pegaFase(r.planeta)).toBe('pega.dormida'); p.avanza(EMPIEZA + 1); rica(p); expect(p.pegaFase(r.planeta)).toBe('');
  });
  it('seis fases de doce horas: el planeta y la reliquia son de quien acaba primero', () => {
    const p = nueva(); p.avanza(EMPIEZA + 1); rica(p); const id = de(p, 'reloj'), antes = p.maxObras(); expect(p.descifra(id)).toBe(''); expect(p.descifra(id)).toBe('pega.fase'); p.avanza(p.t + MINUTOS_FASE + 0.01); expect(p.pegaFase(de(p, 'puerta'))).toBe('pega.otrareliquia');
    for (let i = 1; i < FASES; i++) { expect(p.descifra(id)).toBe(''); p.avanza(p.t + MINUTOS_FASE + 0.01); }
    expect(p.planetas[id].de).toBe(0); expect(p.reliquia?.id).toBe('reloj'); expect(p.maxObras()).toBe(antes + 1); expect(p.cripta).toBeNull(); expect(p.pegaFase(de(p, 'puerta'))).toBe('pega.unareliquia'); expect(p.registro().filter((h) => h.k === 'reliquia' && h.de === 0)).toHaveLength(1);
    // Se guarda con la partida
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); expect(q.reliquia?.id).toBe('reloj');
  });
  it('cada fase cuesta doce horas de lo que se produce, con un mínimo', () => { const p = nueva(); expect(p.costeFase()).toEqual({ saber: 400, influencia: 40 }); p.sitios.forEach((s) => Object.assign(s, { e: 'lab', nv: 5 })); expect(p.costeFase().saber).toBe(Math.round(p.ritmo().saber * 720)); });
  it('si otro acaba antes se recupera la mitad, y se puede dejar a medias', () => {
    const p = nueva(); p.avanza(EMPIEZA + 1); rica(p); const id = p.reliquias.find((r) => p.carrerasDe(r.planeta).length)!.planeta, robot = p.carrerasDe(id)[0], s = p.res.saber; p.descifra(id); const c = s - p.res.saber; p.avanza(robot.fin + 1);
    expect(p.planetas[id].de).toBe(p.enPlaza(robot.de)!.id); expect(p.cripta).toBeNull(); expect(p.cronica.some((n) => n.clave === 'n.reliquia.tarde' && n.p['v'] === Math.round(c / 2))).toBe(true); expect(p.registro().some((h) => h.k === 'reliquia' && h.de === robot.de && h.p === id)).toBe(true);
    const otra = p.reliquias.find((r) => p.planetas[r.planeta].de < 0); if (otra) { rica(p); const x = p.res.saber; p.descifra(otra.planeta); const y = x - p.res.saber; p.abandona(); expect(p.res.saber).toBe(x - y + Math.round(y / 2)); }
  });
  it('un robot nunca acaba antes que quien va a por ella desde el primer día', () => { for (let semilla = 1; semilla < 20; semilla++) { const p = nueva('a', 0, U({ semilla })); for (const r of p.reliquias) for (const c of p.carrerasDe(r.planeta)) expect(c.fin).toBeGreaterThan(EMPIEZA + FASES * MINUTOS_FASE); } });
  it('entre dos personas, los dos dispositivos dicen lo mismo aunque una no esté', () => {
    const a = nueva('a', 0), b = nueva('b', 1); for (const p of [a, b]) { p.avanza(EMPIEZA + 1); rica(p); } const id = de(a, 'campana'); a.descifra(id); b.avanza(b.t + 300); b.descifra(id); for (let i = 1; i < FASES; i++) { for (const p of [a, b]) { p.avanza(p.t + MINUTOS_FASE + 0.01); p.descifra(id); } } cruza(a, b);
    b.avanza(b.t + 2000); expect(b.jug[b.planetas[id].de].uid).toBe('a'); expect(b.cripta).toBeNull(); a.avanza(b.t); cruza(a, b); expect(a.planetas[id].de).toBe(0); expect(b.jug[b.planetas[id].de].uid).toBe('a'); expect(b.registro().filter((h) => h.k === 'reliquia' && h.p === id)).toHaveLength(1);
  });
  it('los aliados suman sus fases y se la queda quien más pone', () => {
    const f = (n: number, x = 0) => Array.from({ length: n }, (_, i) => 100 * (i + 1) + x), c = carreras(4, [{ plaza: 0, c: { p: 4, f: f(4) } }, { plaza: 1, c: { p: 4, f: f(2, 5), k: 0 } }, { plaza: 2, c: { p: 4, f: f(3) } }, { plaza: 3, c: { p: 9, f: f(6) } }]);
    expect(c).toHaveLength(2); expect(c[0]).toMatchObject({ de: 0, jefe: 0, fin: 400 }); expect(c[1].fin).toBe(Infinity); expect(carreras(4, [{ plaza: 0, c: { p: 4, f: f(3) } }, { plaza: 1, c: { p: 4, f: f(3), k: 0 } }])[0].de).toBe(0); expect(carreras(4, [{ plaza: 0, c: { p: 4, f: f(2) } }, { plaza: 1, c: { p: 4, f: f(4), k: 0 } }])[0].de).toBe(1);
  });
  it('un robot aliado pone una fase por reliquia', () => {
    const p = nueva(); p.avanza(EMPIEZA + 1); rica(p); const id = de(p, 'puerta'), j = p.jug.find((x) => x.bot)!; p.descifra(id); expect(p.pideAyuda(j)).toBe(false); j.rel = 4; expect(p.pideAyuda(j)).toBe(true); expect(p.pideAyuda(j)).toBe(false); expect(p.publico().cripta?.f).toHaveLength(2);
    for (let i = 1; i < FASES - 1; i++) { p.avanza(p.t + MINUTOS_FASE + 0.01); expect(p.descifra(id)).toBe(''); } p.avanza(p.t + MINUTOS_FASE + 0.01); expect(p.reliquia?.id).toBe('puerta');
  });
  it('la reliquia se va con su planeta', () => {
    const p = nueva(); p.avanza(EMPIEZA + 1); rica(p); const id = de(p, 'puerta'), n = NAVES[1], lento = p.minutos(n, 6); logra(p, id); expect(p.minutos(n, 6)).toBeCloseTo(Math.max(2, lento / 2), 5);
    const b = nueva('b', 1); b.avanza(p.t); b.reclamos.push({ planeta: id, esp: 'cultivo', desde: p.t - 1, conq: true }); const l = [p.publico(), b.publico()]; p.recibe(l, []); expect(p.reliquia).toBeNull(); expect(p.minutos(n, 6)).toBeCloseTo(lento, 5); expect(p.cronica.some((x) => x.clave === 'n.reliquia.pierde')).toBe(true); b.recibe(l, []); expect(b.reliquia?.id).toBe('puerta');
  });
  it('la Campana da cuatro horas más de descanso, también a ojos de los demás', () => {
    const p = nueva(); p.avanza(EMPIEZA + 1); rica(p); logra(p, de(p, 'campana')); const t = Math.ceil(p.t / 1440) * 1440; p.descanso = { m: 0, desde: 0 }; expect(p.descansa(p.jug[0], t + 11 * 60)).toBe(t + 720); expect(p.descansa(p.jug[0], t + 13 * 60)).toBe(0); const d = p.publico().descanso!; expect(finDescanso(d, U(), t)).toBe(t + 720); expect(finDescanso({ ...d, mas: 900 }, U(), t)).toBe(t + 720);
  });
  it('con la Semilla las colonias nacen con tres edificios', () => {
    const p = nueva(); p.avanza(EMPIEZA + 1); rica(p); logra(p, de(p, 'semilla')); rica(p); const x = p.planetas.filter((q) => q.de < 0 && !q.va && !q.reservado).sort((a, b) => p.lejos(a) - p.lejos(b))[0], n = NAVES.find((y) => y.alcance >= p.lejos(x))!; p.naves[n.id] = 1; expect(p.envia(x, 'colonia', n, TIPOS[x.tipo])).toBe(''); p.avanza(p.misVuelos()[0].llega + 0.01); expect(p.sitiosDe(x).filter((s) => s.nv).length).toBe(3);
  });
  it('el Espejo enseña un saber ajeno, solo uno, y se lo lleva consigo', () => {
    const p = nueva(); p.avanza(EMPIEZA + 1); rica(p); p.era = 2; p.eligeDoctrina('forja'); p.era = 3; const ajeno = SABERES.find((x) => x.id === DOCTRINAS.concordia.saberes[0])!, otro = SABERES.find((x) => x.id === DOCTRINAS.jardin.saberes[1])!, remate = SABERES.find((x) => x.id === DOCTRINAS.concordia.saberes[4])!; expect(p.cierre(ajeno)).toBe('pega.contraria');
    const id = de(p, 'espejo'); logra(p, id); rica(p); p.era = 4; expect(p.cierre(ajeno)).toBe(''); expect(p.cierre(remate)).not.toBe(''); expect(p.estudia(ajeno)).toBe(''); expect(p.prestado).toBe(ajeno.id); expect(p.cierre(otro)).not.toBe(''); p.avanza(p.t + ajeno.min + 1); expect(p.tec.has(ajeno.id)).toBe(true); expect(doctrinaDe(ajeno.id)).toBe('concordia');
    p.reclamos = p.reclamos.filter((r) => r.planeta !== id); const b = nueva('b', 1); b.avanza(p.t); b.reclamos.push({ planeta: id, esp: 'cultivo', desde: p.t - 1, conq: true }); p.recibe([p.publico(), b.publico()], []); expect(p.tec.has(ajeno.id)).toBe(false);
  });
});
