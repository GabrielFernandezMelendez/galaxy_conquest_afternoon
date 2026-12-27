import { NAVES, saber, SABERES, TIPOS } from './catalogo';
import { creaAzar, generaGalaxia, limpiaCodigo, nuevoCodigo, plazaLibre, plazasRobot, Universo } from './galaxia';
import { Batalla, creaEscuadra, cuantas, junta, pelea, plazas, pronostico, segundos } from './combate';
import { apunta, ciudadRobot, leeCiudad } from './ciudad';
import { Acto, lee, poda } from './diplomacia';
import { ALIVIO, alivio, CHISPAS, doctrinaDe, DOCTRINAS, IdDoctrina, IDS_DOCTRINA, pareja } from './doctrinas';
import { claveApodo, Dialogo, Partida } from './partida';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o });
const nueva = (uid = 'a', plaza = 0, u = U()) => new Partida(u, { uid, nick: uid, plaza }, null, 0, creaAzar(3));
const libre = (p: Partida, alcance = 3) => p.planetas.filter((x) => x.de < 0 && !x.va && !x.reservado && p.lejos(x) <= alcance).sort((a, b) => p.lejos(a) - p.lejos(b))[0];
const funda = (p: Partida) => { const x = libre(p); expect(p.envia(x, 'colonia', NAVES[0], TIPOS[x.tipo])).toBe(''); return x; };

describe('galaxia', () => {
  it('es idéntica con la misma semilla y distinta con otra', () => {
    expect(generaGalaxia(5, 'pequeno')).toEqual(generaGalaxia(5, 'pequeno'));
    expect(generaGalaxia(5, 'pequeno').planetas[3].x).not.toBe(generaGalaxia(6, 'pequeno').planetas[3].x);
  });
  it('siempre deja una colonia al alcance de la primera nave en cualquier plaza', () => {
    for (let s = 1; s <= 25; s++) for (let k = 0; k < 12; k++) expect(libre(nueva('a', k, U({ semilla: s })))).toBeTruthy();
  });
  it('los robots se expanden desde el primer día, sin dejar a nadie sin sitio', () => {
    for (const robots of [3, 11]) { let con = 0, total = 0; for (let s = 1; s <= 40; s++) { const u = U({ semilla: s * 97, robots }), r = plazasRobot(u), l = generaGalaxia(u.semilla, 'pequeno').agenda.filter((a) => r.has(a.plaza) && a.t <= 2 * 1440); con += new Set(l.map((a) => a.plaza)).size; total += robots; expect(l.length).toBeGreaterThan(0); } expect(con / total).toBeGreaterThan(0.75); }
    for (let s = 1; s <= 10; s++) for (let k = 0; k < 12; k += 3) { const p = nueva('a', k, U({ semilla: s })); p.avanza(3 * 1440); expect(libre(p)).toBeTruthy(); }
  });
  it('un robot no se queda con un planeta que ya ha fundado una persona, aunque su calendario vaya por delante', () => {
    const p = nueva(), a = generaGalaxia(7, 'pequeno').agenda[0]; p.avanza(a.t + 10); expect(p.planetas[a.planeta].de).toBeGreaterThan(0);
    const g = JSON.parse(JSON.stringify(p.guarda())); g.reclamos.push({ planeta: a.planeta, esp: 'cultivo', desde: a.t + 5, conq: false }); const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, g, 0, creaAzar(3)); q.avanza(a.t + 1440); expect(q.planetas[a.planeta].de).toBe(0);
  });
  it('hay justo los robots que se piden, y el primero siempre está a tiro de la lanzadera', () => {
    for (const robots of [0, 1, 3, 5, 10, 11]) { const p = new Partida(U({ robots }), { uid: 'a', nick: 'a', plaza: 0 }); expect(p.jug.filter((j) => j.bot).length).toBe(robots); expect(p.jug.filter((j) => j.vacio).length).toBe(11 - robots); }
    for (let semilla = 1; semilla < 60; semilla++) { const p = new Partida(U({ semilla, robots: 1 }), { uid: 'a', nick: 'a', plaza: 0 }); expect(p.lejos(p.jug.find((j) => j.bot)!.natal)).toBeLessThanOrEqual(6); }
  });
  it('los amigos entran en los sitios vacíos y solo después sustituyen a un robot', () => {
    const u = U({ robots: 9 }), usadas = new Set<number>(), robots = plazasRobot(u); for (let i = 0; i < 3; i++) { const n = plazaLibre(u, usadas); expect(robots.has(n)).toBe(false); usadas.add(n); }
    expect(usadas.has(0)).toBe(true); for (let i = 0; i < 9; i++) { const n = plazaLibre(u, usadas); expect(robots.has(n)).toBe(true); usadas.add(n); } expect(plazaLibre(u, usadas)).toBe(-1);
    // Un universo de antes: todos robots o ninguno, y las plazas se ocupan en orden
    expect(plazasRobot(U()).size).toBe(11); expect(plazasRobot(U({ bots: false })).size).toBe(0); expect(plazaLibre(U(), new Set([0]))).toBe(1); expect(plazaLibre(U({ bots: false }), new Set([0, 1]))).toBe(2);
  });
  it('entiende el código escrito a mano y el enlace del QR', () => {
    const c = nuevoCodigo(creaAzar(1)); expect(limpiaCodigo(c.toLowerCase())).toBe(c); expect(limpiaCodigo(`https://ejemplo.app/u/${c}`)).toBe(c); expect(limpiaCodigo('hola')).toBe('');
  });
});

describe('partida', () => {
  it('funda la primera colonia y cobra una sola vez', () => {
    const p = nueva(), antes = p.res.cosecha, x = funda(p); expect(p.res.cosecha).toBe(antes - 90); p.avanza(10);
    expect(x.de).toBe(0); expect(p.mios()).toHaveLength(2); expect(p.pasos.has('colonia')).toBe(true);
  });
  it('construir lleva tiempo y caben dos obras a la vez', () => {
    const p = nueva(); p.res.cosecha = p.res.cristal = 1e6; expect(p.construye(3, 'lab')).toBe(true); expect(p.nivel('lab')).toBe(0); expect(p.construye(3, 'lab')).toBe(false);
    const nv = p.nivel('huerto'); expect(p.construye(2, 'huerto')).toBe(true); expect(p.pegaObra(5, 'mina')).toBe('pega.obras'); p.avanza(5); expect(p.nivel('lab')).toBe(1); expect(p.nivel('huerto')).toBe(nv);
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); q.avanza(25); expect(q.nivel('huerto')).toBe(nv + 1); expect(q.obras()).toBe(0);
  });
  it('no deja pasar de tres incursiones', () => {
    const p = nueva(); p.res.cosecha = p.res.cristal = 1e6; p.naves.capsula = 9; funda(p); funda(p); funda(p);
    expect(p.envia(libre(p), 'colonia', NAVES[0], 'cultivo')).toBe('pega.tres');
  });
  it('respeta alcance, naves libres y recursos', () => {
    const p = nueva(), lejano = p.planetas.reduce((a, b) => (p.lejos(b) > p.lejos(a) ? b : a)); expect(p.pega(lejano, 'colonia', NAVES[0])).toBe('pega.lejos');
    funda(p); expect(p.pega(libre(p), 'colonia', NAVES[0])).toBe('pega.nave'); p.naves.capsula = 2; p.res.cosecha = 0; expect(p.pega(libre(p), 'colonia', NAVES[0])).toBe('pega.recursos');
  });
  it('da lo mismo avanzar de golpe que a pasos', () => {
    const a = nueva(), b = nueva(); funda(a); funda(b); a.avanza(3000); for (let t = 10; t <= 3000; t += 10) b.avanza(t);
    expect(b.res.cosecha).toBeCloseTo(a.res.cosecha, 4); expect(b.mios().length).toBe(a.mios().length);
  });
  it('limita lo que se produce con el juego cerrado', () => { const p = nueva(), r = p.ritmo().cosecha, c = p.res.cosecha; p.avanza(5000, 100); expect(p.res.cosecha).toBeCloseTo(c + r * 100, 4); });
  it('guarda y recupera la partida', () => {
    const p = nueva(); funda(p); p.avanza(40); p.res.saber = 500; p.estudia(saber('h1'));
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); expect(q.guarda()).toEqual(p.guarda()); q.avanza(100); expect(q.tec.has('h1')).toBe(true);
  });
  it('conquista por influencia una colonia ajena, nunca un planeta natal', () => {
    const p = nueva(); p.avanza(30 * 1440); const x = p.planetas.find((q) => q.de > 0 && !q.natal); if (!x) throw new Error('sin colonias'); p.res.influencia = 999; p.naves.arca = 1; p.pasos.add('nave');
    for (let i = 0; i < 3; i++) { expect(p.envia(x, 'influencia', NAVES[4], 'cultivo')).toBe(''); p.avanza(p.t + 1200); } expect(x.de).toBe(0);
    const h = p.planetas.find((q) => q.de > 0 && q.natal); if (!h) throw new Error(); for (let i = 0; i < 4; i++) { p.envia(h, 'influencia', NAVES[4], 'cultivo'); p.avanza(p.t + 1200); } expect(h.de).not.toBe(0);
  });
  it('cada colonia convencida dobla el coste de la siguiente misión', () => {
    const p = nueva(); p.avanza(30 * 1440); const l = p.planetas.filter((q) => q.de > 0 && !q.natal); p.res.influencia = 999; p.naves.arca = 1; p.pasos.add('nave'); expect(p.costeInfluencia()).toBe(20);
    for (let i = 0; i < 3; i++) { p.envia(l[0], 'influencia', NAVES[4], 'cultivo'); p.avanza(p.t + 1200); } expect(l[0].de).toBe(0); expect(p.costeInfluencia()).toBe(40);
    const antes = p.res.influencia; p.envia(l[1], 'influencia', NAVES[4], 'cultivo'); expect(p.res.influencia).toBeCloseTo(antes - 40, 5); p.retira(p.misVuelos()[0].id); expect(p.res.influencia).toBeCloseTo(antes, 5);
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); expect(q.costeInfluencia()).toBe(40);
  });
  it('termina la temporada el día 42', () => { const p = nueva(); p.avanza(1e6); expect(p.terminada).toBe(true); expect(p.t).toBe(42 * 1440); });
});

describe('universo compartido', () => {
  const cruza = (a: Partida, b: Partida) => { a.recibe([a.publico(), b.publico()], []); b.recibe([a.publico(), b.publico()], []); };
  it('dos jugadores ven el mismo mapa y cada uno en su sitio', () => {
    const a = nueva('a', 0), b = nueva('b', 1); cruza(a, b); const x = funda(a); a.avanza(10); b.avanza(10); cruza(a, b);
    expect(b.jug[b.planetas[x.id].de].uid).toBe('a'); expect(a.natal.id).not.toBe(b.natal.id); expect(b.jug.find((j) => j.uid === 'a')?.natal.id).toBe(a.natal.id);
    const ver = (p: Partida) => p.planetas.map((q) => (q.de < 0 ? -1 : p.jug[q.de].plaza)); expect(ver(a)).toEqual(ver(b));
  });
  it('si dos llegan al mismo planeta, se lo queda quien llegó antes en ambos dispositivos', () => {
    const a = nueva('a', 0), b = nueva('b', 1), x = a.planetas.find((p) => p.de < 0) ?? a.planetas[0];
    a.avanza(100); b.avanza(100); a.reclamos.push({ planeta: x.id, esp: 'cultivo', desde: 50, conq: false }); b.reclamos.push({ planeta: x.id, esp: 'cultivo', desde: 40, conq: false }); const pa = a.publico(), pb = b.publico(); a.recibe([pa, pb], []); b.recibe([pa, pb], []);
    expect(a.jug[a.planetas[x.id].de].uid).toBe('b'); expect(b.planetas[x.id].de).toBe(0); expect(a.reclamos).toHaveLength(0);
  });
  it('aplica los tratos firmados entre personas', () => {
    const a = nueva('a', 0), b = nueva('b', 1); a.recibe([b.publico()], [{ a: 'a', b: 'b', nivel: 1, propuesta: 2, de: 'b' }]); expect(a.tratosRecibidos()[0].tipo).toBe(2);
    a.recibe([b.publico()], [{ a: 'a', b: 'b', nivel: 2, propuesta: 2, de: 'b' }]); expect(a.jug.find((j) => j.uid === 'b')?.rel).toBe(2);
  });
});

describe('apodos', () => {
  it('trata como iguales los que solo cambian en mayúsculas, tildes o signos', () => { expect(claveApodo(' Ánima_7 ')).toBe('anima7'); expect(claveApodo('ANIMA 7')).toBe('anima7'); expect(claveApodo('--')).toBe(''); });
});

describe('colonias', () => {
  it('se pisan, se construye en ellas y rinden la mitad', () => {
    const p = nueva(), x = funda(p); p.avanza(10); p.res.cosecha = p.res.cristal = 1e6; const antes = p.ritmo().cosecha;
    expect(p.pisa(p.planetas.find((q) => q.de < 0) ?? x)).toBe(false); expect(p.pisa(x)).toBe(true); expect(p.parcelas).toHaveLength(6); expect(p.construye(0, 'huerto')).toBe(true); expect(p.pasos.has('pisa')).toBe(true); p.avanza(20);
    expect(p.sitios).toHaveLength(12); expect(p.parcelas[0].nv).toBe(1); expect(p.ritmo().cosecha).toBeGreaterThan(antes + 0.9); expect(p.ritmo().cosecha).toBeLessThan(antes + 1.3);
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); q.pisa(q.planetas[x.id]); expect(q.parcelas[0].e).toBe('huerto');
  });
});

describe('combate', () => {
  const T0 = { l: 0, e: 0, m: 0 };
  it('da siempre el mismo resultado con los mismos datos', () => { const b = { id: 'z', atq: { centella: 6, martillo: 1 }, def: { guardian: 2, centella: 3 }, torres: { l: 1, e: 1, m: 0 } }; expect(pelea(b)).toEqual(pelea(b)); });
  it('gana el más fuerte, y las torres y los escudos cuentan', () => {
    expect(pronostico({ centella: 12 }, { centella: 4 }, T0)).toBe(1); expect(pronostico({ centella: 4 }, { centella: 12 }, T0)).toBe(0);
    const a = { centella: 6, guardian: 1 }; expect(pronostico(a, {}, { l: 1, e: 0, m: 0 })).toBe(1); expect(pronostico(a, {}, { l: 4, e: 4, m: 3 })).toBe(0); expect(pronostico({ centella: 3 }, {}, { l: 0, e: 1, m: 0 })).toBe(1);
  });
  it('a igual fuerza queda repartido', () => { const e = { centella: 8, guardian: 2, martillo: 2, aurora: 1 }; let g = 0; for (let i = 0; i < 60; i++) if (!pelea({ id: 'k' + i, atq: e, def: e, torres: T0 }).gana) g++; expect(g).toBeGreaterThan(12); expect(g).toBeLessThan(48); });
  it('las bajas nunca pasan de lo que había', () => { for (let i = 0; i < 40; i++) { const z = creaAzar(i), a = creaEscuadra(4 + i, z), d = creaEscuadra(3 + i, z), r = pelea({ id: 'b' + i, atq: a, def: d, torres: { l: i % 3, e: i % 2, m: 0 } }); expect(cuantas(junta(a, r.bajas[0], -1))).toBe(cuantas(a) - cuantas(r.bajas[0])); expect(cuantas(r.bajas[1])).toBeLessThanOrEqual(cuantas(d)); expect(plazas(a)).toBe(4 + i); } });
  const armada = () => { const p = nueva(); p.res.cosecha = p.res.cristal = 1e6; p.construye(3, 'hangar'); p.avanza(5); p.naves.arca = 2; p.pasos.add('nave'); return p; };
  it('el hangar fabrica en cola y tiene un tope de plazas', () => {
    const p = armada(); expect(nueva().fabrica('centella')).toBe('pega.hangar'); for (let i = 0; i < 5; i++) expect(p.fabrica('centella')).toBe(''); expect(p.fabrica('centella')).toBe('pega.astillero'); p.avanza(25); expect(p.encasa('centella')).toBe(2); p.avanza(60); expect(p.encasa('centella')).toBe(5); expect(p.fabrica('martillo')).toBe(''); expect(p.fabrica('aurora')).toBe('pega.sitio');
  });
  it('gana una colonia robot, manda las bajas al taller y deja el planeta protegido', () => {
    const p = armada(); p.avanza(20 * 1440); const x = p.planetas.filter((q) => q.de > 0 && !q.natal).sort((a, b) => p.lejos(a) - p.lejos(b))[0]; p.sitios[3].nv = 5; p.cazas = { centella: 30, martillo: 4 }; p.res.cosecha = p.res.cristal = 1e6;
    expect(p.envia(x, 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 40 } })).toBe('pega.cazas'); expect(p.envia(x, 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 30, martillo: 4 } })).toBe(''); expect(p.encasa('centella')).toBe(0);
    p.avanza(p.misVuelos()[0].llega + 0.01); expect(p.combates).toHaveLength(1); expect(p.misVuelos()[0].lucha).toBe(p.combates[0].id); expect(x.de).not.toBe(0); p.avanza(p.finDe(p.combates[0]) + 0.01); expect(p.combates).toHaveLength(0); expect(x.de).toBe(0); expect(p.porVer).toHaveLength(1); expect(p.protegido(x)).toBeGreaterThan(0); const r = pelea(p.porVer[0]); expect(p.cazas.centella).toBe(30); p.avanza(p.t + 2000); expect(p.encasa('centella')).toBe(30); expect(r.gana).toBe(0);
    // Devolverla a cambio de un pacto
    const dueno = p.jug.find((j) => j.plaza === p.porVer[0].contra); if (!dueno) throw new Error(); expect(p.devuelve(x, dueno.plaza)).toBe(true); expect(x.de).toBe(dueno.id); expect(p.pactosCon(dueno)).toHaveLength(1); expect(p.pegaAsalto(x)).toBe('pega.pacto');
  });
  it('nunca se pierde el planeta natal', () => {
    const p = armada(), bot = p.jug[1]; p.res.cosecha = p.res.cristal = 1000; p.asalta(bot, p.natal, { martillo: 9 }, 10); p.avanza(p.t + 10.01); const c = p.res.cosecha, b = p.combates[0]; p.avanza(p.finDe(b) + 0.01); expect(p.natal.de).toBe(0); expect(p.res.cosecha).toBeLessThan(c); expect(p.res.cosecha).toBeGreaterThan(c * 0.8); expect(p.porVer).toHaveLength(1);
  });
  it('una nave que da media vuelta no pelea', () => {
    const p = armada(); p.avanza(20 * 1440); const x = p.planetas.filter((q) => q.de > 0 && !q.natal)[0]; p.cazas = { centella: 5 }; p.envia(x, 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 5 } }); p.avanza(p.t + 3); p.retira(p.misVuelos()[0].id); p.avanza(p.t + 5); expect(p.misVuelos()).toHaveLength(0); expect(p.porVer).toHaveLength(0); expect(p.encasa('centella')).toBe(5);
  });
  it('un bando se retira al perder el 70 % y, una de cada cuatro veces, no vuelve nadie', () => {
    let huidas = 0, arrasadas = 0; for (let i = 0; i < 400; i++) {
      const z = creaAzar(i), b = { id: 'r' + i, atq: creaEscuadra(20 + (i % 20), z), def: creaEscuadra(20 + (i % 17), z), torres: { l: i % 3, e: i % 2, m: i % 2 }, v: 2 as const }, r = pelea(b), k = (1 - r.gana) as 0 | 1, tenia = k ? b.def : b.atq, quedan = junta(tenia, r.bajas[k], -1);
      if (r.sinRetorno) { arrasadas++; expect(quedan).toEqual({}); } else if (cuantas(quedan)) huidas++; }
    expect(arrasadas / 400).toBeGreaterThan(0.18); expect(arrasadas / 400).toBeLessThan(0.32); expect(huidas).toBeGreaterThan(150);
  });
  it('las batallas antiguas se siguen contando como se libraron', () => { const b: Batalla = { id: 'z', planeta: 1, t: 0, de: 0, contra: 1, atq: { centella: 12 }, def: { centella: 4 }, torres: T0, botin: 0 }; expect(pelea(b).sinRetorno).toBe(false); expect(cuantas(pelea(b).bajas[1])).toBe(4); expect(segundos(b)).toBe(0); });
  it('dura unos dos minutos de media y más cuanto más fuerzas hay', () => {
    const dura = (n: number, i: number) => { const z = creaAzar(i * 7 + n); return segundos({ id: 'd' + i, planeta: 0, t: 0, de: 0, contra: 1, atq: creaEscuadra(n, z), def: creaEscuadra(n * (0.5 + z()), z), torres: T0, botin: 0, v: 2 }); }, media = (n: number) => Array.from({ length: 80 }, (_, i) => dura(n, i)).reduce((x, y) => x + y, 0) / 80;
    expect(media(5)).toBeLessThan(media(40)); const m = (media(5) + media(15) + media(25) + media(40)) / 4; expect(m).toBeGreaterThan(95); expect(m).toBeLessThan(145);
  });
  /** Dos personas en el mismo universo, con una colonia de `b` al alcance de `a`. */
  const duelo = (atq = { centella: 9, guardian: 2 }, def = { centella: 2 }) => {
    const a = nueva('a', 0), b = nueva('b', 1), x = b.planetas.find((q) => q.de < 0) ?? b.planetas[0]; for (const p of [a, b]) p.avanza(100); b.reclamos.push({ planeta: x.id, esp: 'cultivo', desde: 50, conq: false }); b.cazas = { ...def }; b.res.cosecha = b.res.cristal = 900;
    const manda = (...l: Partida[]) => { const d = JSON.parse(JSON.stringify([a.publico(), b.publico()])); for (const p of l) p.recibe(d, []); }; manda(a, b); a.cazas = { ...atq }; a.naves.arca = 1; a.pasos.add('nave'); expect(a.envia(a.planetas[x.id], 'asalto', NAVES[4], 'cultivo', false, { escuadra: { ...atq } })).toBe(''); manda(a, b); return { a, b, x: x.id, manda, llega: a.misVuelos()[0].llega };
  };
  it('entre personas, la batalla dura un rato y los dos ven la misma', () => {
    const { a, b, x, manda, llega } = duelo(); for (const p of [a, b]) p.avanza(llega + 0.01); manda(a, b);
    expect(a.combates).toHaveLength(1); expect(b.combates).toEqual(a.combates); expect(b.planetas[x].de).toBe(0); expect(b.enTaller('centella')).toBe(0); expect(a.encasa('centella')).toBe(0); expect(b.defendiendo()).toBe(true);
    const fin = a.finDe(a.combates[0]); expect(fin - llega).toBeGreaterThan(0.6); expect(fin - llega).toBeLessThan(4); for (const p of [a, b]) p.avanza(fin + 0.01); manda(a, b);
    expect(a.combates).toHaveLength(0); expect(a.planetas[x].de).toBe(0); expect(b.jug[b.planetas[x].de].uid).toBe('a'); expect(b.porVer[0]).toEqual(a.porVer[0]); const r = a.acta(a.porVer[0]).r; expect(b.enTaller('centella') + (r.sinRetorno ? 2 : 0)).toBe(r.bajas[1].centella ?? 0); const c = b.res.cosecha; manda(a, b); expect(b.res.cosecha).toBe(c); expect(a.misVuelos()[0].vuelta).toBe(true);
  });
  it('si quien ataca no está conectado, la batalla ocurre igual y al volver encuentra el mismo resultado', () => {
    const { a, b, x, manda, llega } = duelo(), dormida = JSON.parse(JSON.stringify(a.guarda())), c = nueva('c', 2); c.avanza(100); manda(b, c); b.avanza(llega + 0.01); c.avanza(llega + 0.01); expect(b.combates).toHaveLength(1); expect(c.combates).toHaveLength(1); expect(c.combates[0].de).toBe(0);
    const fin = b.finDe(b.combates[0]); b.avanza(llega + 0.5); expect(b.publico().batallas).toHaveLength(1); b.avanza(fin + 0.01); c.avanza(fin + 0.01); expect(b.jug[b.planetas[x].de].uid).toBe('a'); expect(c.jug[c.planetas[x].de].uid).toBe('a'); b.cazas = { centella: 99 };
    const fichas = JSON.parse(JSON.stringify([a.publico(), b.publico()])), vuelve = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, dormida); vuelve.avanza(fin + 300); expect(vuelve.planetas[x].de).not.toBe(0); vuelve.recibe(fichas, []); vuelve.avanza(fin + 301);
    expect(vuelve.planetas[x].de).toBe(0); expect(vuelve.porVer[0]).toEqual(b.porVer[0]); expect(vuelve.batallas).toHaveLength(1);
  });
  it('si quien defiende no está conectado, al volver sufre la misma batalla', () => {
    const { a, b, x, manda, llega } = duelo(), dormida = JSON.parse(JSON.stringify(b.guarda())); a.avanza(llega + 0.01); a.avanza(a.finDe(a.combates[0]) + 0.01); const fichas = JSON.parse(JSON.stringify([a.publico(), b.publico()])), vuelve = new Partida(U(), { uid: 'b', nick: 'b', plaza: 1 }, dormida); vuelve.avanza(a.t + 60); vuelve.recibe(fichas, []);
    expect(vuelve.jug[vuelve.planetas[x].de].uid).toBe('a'); expect(vuelve.porVer).toHaveLength(1); expect(vuelve.combates).toHaveLength(0); expect(manda).toBeTruthy();
  });
  it('si da media vuelta en el último momento, no hay batalla', () => {
    const { a, b, manda, llega } = duelo(); a.avanza(llega - 0.01); b.avanza(llega - 0.01); a.retira(a.misVuelos()[0].id); b.avanza(llega + 0.01); expect(b.combates).toHaveLength(1); manda(b); expect(b.combates).toHaveLength(0); b.avanza(llega + 60); expect(b.porVer).toHaveLength(0);
  });
  it('quien pierde sin retirada se queda sin esas naves', () => {
    let visto = 0; for (let s = 1; s < 60 && visto < 2; s++) { const { a, llega } = duelo({ centella: 4, guardian: 0 }, { centella: 20 + s }); a.avanza(llega + 0.01); const b = a.combates[0], r = a.acta(b).r; expect(r.gana).toBe(1); a.avanza(a.finDe(b) + 0.01); expect(a.cazas).toEqual(r.sinRetorno ? {} : { centella: 4, guardian: 0 }); visto = r.sinRetorno ? 2 : 1; if (visto === 1 && s > 58) break; }
    expect(visto).toBeGreaterThan(0);
  });
});

describe('pactos', () => {
  const A = (id: string, t: number, k: Acto['k'], o: Partial<Acto> = {}): Acto => ({ id, t, k, ...o });
  it('los dos lados leen lo mismo, y romper avisa con un día', () => {
    const m = [A('0.1', 1, 'pacto', { p: 5, v: 20 }), A('0.2', 9, 'rompe', { p: 5 })], s = [A('1.1', 3, 'si', { r: '0.1' })]; expect(lee(m, s, 5).pactos[0]).toMatchObject({ p: 5, v: 20 }); expect(lee(s, m, 5).pactos).toEqual(lee(m, s, 5).pactos); expect(lee(m, s, 1000).pactos).toHaveLength(1); expect(lee(m, s, 1450).pactos).toHaveLength(0);
  });
  it('nadie acepta su propia propuesta y las visitas sin respuesta se acogen', () => { expect(lee([A('0.1', 1, 'pacto', { p: 5, v: 20 }), A('0.2', 2, 'si', { r: '0.1' })], [], 5).pactos).toHaveLength(0); const v = [A('0.1', 1, 'visita', { p: 3 })]; expect(lee(v, [], 500).visitas[0].estado).toBe('espera'); expect(lee(v, [], 800).visitas[0].estado).toBe('acoge'); expect(lee(v, [A('1.1', 9, 'vete', { r: '0.1' })], 800).visitas[0].estado).toBe('vete'); });
  it('la poda quita antes los mensajes que los pactos', () => { const l = [A('1', 0, 'pacto'), ...Array.from({ length: 20 }, (_, i) => A('m' + i, i, 'msg'))]; const r = poda(l, 10); expect(r).toHaveLength(10); expect(r[0].k).toBe('pacto'); });
  it('reparten la producción de un planeta y cinco abren la alianza a medias', () => {
    const a = nueva('a', 0), b = nueva('b', 1); a.tec.add('n2').add('n4'); a.res.influencia = 500; const l = a.planetas.filter((q) => q.de < 0 && a.admite(q)).slice(0, 5); for (const p of [a, b]) p.avanza(100); l.forEach((q) => b.reclamos.push({ planeta: q.id, esp: 'cultivo', desde: 40, conq: false }));
    const d = (): Dialogo[] => { const ja = b.jug.find((j) => j.uid === 'a'), jb = a.jug.find((j) => j.uid === 'b'); return [{ a: 'a', b: 'b', da: jb ? a.misActos(jb) : [], db: ja ? b.misActos(ja) : [] }]; }, cruza = () => { const q = [a.publico(), b.publico()]; a.recibe(q, [], d()); b.recibe(q, [], d()); a.recibe(q, [], d()); }; cruza(); const B = () => { const j = a.jug.find((x) => x.uid === 'b'); if (!j) throw new Error(); return j; }, Y = () => { const j = b.jug.find((x) => x.uid === 'a'); if (!j) throw new Error(); return j; };
    const ra = a.ritmo().cosecha, rb = b.ritmo().cosecha; expect(a.puedeAlianza(B())).toBe('pega.cinco'); let t = 101; for (const q of l) { expect(a.ofrecePacto(B(), a.planetas[q.id], 50)).toBe(''); a.avanza(t++); b.avanza(t); cruza(); const o = b.charla(Y()).propuesta; if (!o) throw new Error(); b.contestaPropuesta(Y(), o.id, true); a.avanza(t++); b.avanza(t); cruza(); }
    expect(B().rel).toBe(3); expect(Y().rel).toBe(3); expect(a.ritmo().cosecha).toBeGreaterThan(ra + 7); expect(b.ritmo().cosecha).toBeLessThan(rb - 7); expect(a.ofreceAlianza(B())).toBe(''); a.avanza(++t); b.avanza(t); cruza(); const g = b.charla(Y()).propuestaGeneral; if (!g) throw new Error(); b.contestaPropuesta(Y(), g.id, true); cruza();
    expect(B().rel).toBe(4); expect(a.alianza()).toHaveLength(2); expect(a.ritmo().cosecha).toBeCloseTo(b.ritmo().cosecha, 0); expect(a.pegaAsalto(a.planetas[l[0].id])).toBe('pega.pacto');
  });
  it('un robot acoge la visita, acepta un pacto justo y cobra su parte', () => {
    const p = nueva(); p.avanza(25 * 1440); const x = p.planetas.find((q) => q.de > 0 && p.admite(q)); if (!x) throw new Error(); const j = p.jug[x.de]; p.naves.arca = 1; p.pasos.add('nave'); p.tec.add('n2'); p.res.influencia = 100; expect(p.envia(x, 'visita', NAVES[4], 'cultivo', false, { saludo: 'Hola' })).toBe(''); p.avanza(p.t + 700); expect(j.rel).toBeGreaterThanOrEqual(1); expect(p.charla(j).hilo.some((a) => a.x === 'Hola')).toBe(true); expect(p.sinLeer(j)).toBeGreaterThan(0);
    expect(p.ofrecePacto(j, x, 20)).toBe(''); p.avanza(p.t + 60); expect(p.pactoEn(x)?.x.v).toBe(20); const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); expect(q.pactoEn(q.planetas[x.id])?.x.v).toBe(20);
  });
});

describe('planetas de los demás', () => {
  it('lo construido se apunta y se lee igual', () => { const l = [{ e: 'hogar' as const, nv: 3 }, { e: null, nv: 0 }, { e: 'misiles' as const, nv: 5 }, { e: 'mina' as const, nv: 0, obra: { e: 'mina' as const, ini: 0, fin: 9 } }]; expect(apunta(l)).toBe('h3--x5--'); expect(leeCiudad('h3--x5--', 4)).toEqual([l[0], l[1], l[2], { e: null, nv: 0 }]); expect(leeCiudad('', 2)).toHaveLength(2); });
  it('se ve la ciudad de otra persona, pero no se puede construir en ella', () => {
    const a = nueva('a', 0), b = nueva('b', 1); b.res.cosecha = b.res.cristal = 1e5; b.construye(3, 'laser'); b.avanza(5); a.avanza(5); a.recibe(JSON.parse(JSON.stringify([b.publico()])), []); const q = a.planetas[b.natal.id]; expect(a.pisa(q)).toBe(false); a.mira(q); expect(a.parcelas.map((s) => s.e)).toEqual(b.sitios.map((s) => s.e)); expect(a.parcelas[3]).toEqual({ e: 'laser', nv: 1 }); a.res.cosecha = a.res.cristal = 1e5; expect(a.construye(5, 'laser')).toBe(false); expect(a.defensaDe(q).torres.l).toBe(1);
  });
  it('la ciudad de un robot enseña justo las torres con las que se defiende, y es la misma para todos', () => {
    const a = nueva('a', 0), b = nueva('b', 1); for (const p of [a, b]) p.avanza(25 * 1440); for (const q of a.planetas.filter((x) => x.de > 1)) { a.mira(q); const t = a.defensaDe(q).torres, n = (e: string) => a.parcelas.reduce((k, s) => k + (s.e === e ? s.nv : 0), 0); expect([n('laser'), n('escudo'), n('misiles')]).toEqual([t.l, t.e, t.m]); b.mira(b.planetas[q.id]); expect(b.parcelas).toEqual(a.parcelas); }
    const z = ciudadRobot(6, { def: {}, torres: { l: 7, e: 6, m: 9 } }, 42, creaAzar(1)); expect(z.reduce((k, s) => k + s.nv, 0)).toBeGreaterThanOrEqual(22);
  });
  it('un planeta sin dueño está vacío', () => { const a = nueva(); a.mira(libre(a)); expect(a.parcelas).toEqual([]); });
});

describe('eras y doctrinas', () => {
  /** Una partida con producción de sobra para la era que se pida. */
  const enEra = (era: 1 | 2 | 3 | 4, d?: IdDoctrina) => { const p = nueva(); p.res.cosecha = p.res.cristal = p.res.saber = 1e7; p.res.influencia = 1e5; p.era = era > 1 ? 2 : 1; if (d) p.eligeDoctrina(d); p.era = era; return p; }, aprende = (p: Partida, id: string) => { const m = p.estudia(saber(id)); if (!m) p.avanza(p.t + saber(id).min + 1); return m; };
  it('hay cuatro doctrinas en dos parejas de contrarias, con cinco mejoras y una chispa cada una', () => {
    for (const d of IDS_DOCTRINA) { const x = DOCTRINAS[d]; expect(DOCTRINAS[x.contra].contra).toBe(d); expect(x.saberes.map((k) => saber(k).era)).toEqual([2, 2, 3, 3, 4]); expect(x.saberes.every((k) => k in CHISPAS && doctrinaDe(k) === d)).toBe(true); }
    expect(pareja('f1')).toBe('f2'); expect(pareja('f5')).toBe(''); expect(SABERES).toHaveLength(30);
  });
  it('a la era II se llega aprendiendo y produciendo, no pagando', () => {
    const p = nueva(); p.res.saber = 1e6; p.avanza(10); expect(p.era).toBe(1); expect(p.estudia(saber('v2'))).toBe('pega.era2'); expect(p.eligeDoctrina('forja')).toBe('pega.era2'); expect(p.exige()?.map((x) => x.meta)).toEqual(['saberes', 'cosecha', 'cristal']);
    for (let i = 2; i < 12; i++) p.sitios[i] = { e: i % 2 ? 'mina' : 'huerto', nv: 5 }; p.avanza(20); expect(p.era).toBe(1); expect(aprende(p, 'h1')).toBe(''); expect(p.era).toBe(2); expect(p.exige()).toBeNull(); expect(p.eligeDoctrina('jardin')).toBe(''); expect(p.exige()?.map((x) => x.meta)).toEqual(['saber', 'cosecha']);
  });
  it('cada era pide menos cuanto más tarde es, hasta un suelo, y nunca antes de su día', () => {
    for (const e of [2, 3, 4] as const) { expect(alivio(e, ALIVIO.desde[e])).toBe(1); expect(alivio(e, ALIVIO.desde[e] + 1)).toBeLessThan(1); expect(alivio(e, 42)).toBe(ALIVIO.suelo); }
    const p = enEra(2, 'exodo'), hoy = p.exige(3, 1)!, tarde = p.exige(3, 15)!; hoy.forEach((x, i) => { expect(tarde[i].pide).toBeLessThan(x.pide); expect(Number.isInteger(tarde[i].pide)).toBe(true); });
  });
  it('cada doctrina cierra su contraria y deja cambiar una vez antes de la era III', () => {
    const p = enEra(2, 'forja'); expect(p.eligeSegunda('concordia')).toBe('pega.contraria'); expect(aprende(p, 'f1')).toBe(''); expect(p.cierre(saber('f2'))).toBe('pega.pareja'); expect(p.cierre(saber('k1'))).toBe('pega.contraria'); expect(p.cierre(saber('h2'))).toBe('pega.segunda');
    const antes = p.res.saber; expect(p.eligeDoctrina('concordia')).toBe(''); expect(p.tec.has('f1')).toBe(false); expect(p.res.saber).toBeCloseTo(antes + saber('f1').coste, 4); expect(p.eligeDoctrina('forja')).toBe('pega.sincambios');
    const q = enEra(3, 'exodo'); expect(q.eligeDoctrina('forja')).toBe('pega.tarde');
  });
  it('la segunda doctrina solo da sus mejoras de la era II', () => {
    const p = enEra(3, 'jardin'); expect(p.eligeSegunda('exodo')).toBe('pega.contraria'); expect(p.eligeSegunda('forja')).toBe(''); expect(p.eligeSegunda('concordia')).toBe('pega.dos'); expect(aprende(p, 'f1')).toBe(''); expect(p.cierre(saber('f3'))).toBe('pega.soloII');
    expect(p.cierre(saber('j3'))).toBe('pega.antes'); expect(aprende(p, 'h2')).toBe(''); expect(aprende(p, 'j3')).toBe(''); expect(p.maxObras()).toBe(3); expect(p.cierre(saber('h4'))).toBe('pega.pareja'); expect(p.cierre(saber('h5'))).toBe('pega.era4');
  });
  it('la chispa abarata su mejora para siempre', () => {
    const p = enEra(2, 'jardin'), c = p.costeSaber(saber('h2')); p.sitios[2] = { e: 'huerto', nv: 3 }; p.cambio++; p.avanza(p.t + 5); expect(p.chispas.has('h2')).toBe(true); expect(p.costeSaber(saber('h2'))).toBe(Math.round(c * 0.6)); p.sitios[2] = { e: null, nv: 0 };
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); expect(q.costeSaber(saber('h2'))).toBe(Math.round(c * 0.6)); expect(q.doctrina).toBe('jardin'); expect(q.era).toBe(2); expect(q.guarda()).toEqual(p.guarda());
  });
  it('la Forja no cierra alianzas y la Concordia no sale a pelear', () => {
    const f = enEra(3, 'forja'); expect(f.cierre(saber('n4'))).toBe('pega.forja'); expect(f.vetoGeneral()).toBe('pega.forja'); expect(f.costeCaza('centella')).toEqual([48, 72]); expect(f.cabida(NAVES[2])).toBe(24);
    const k = enEra(2, 'concordia'); k.avanza(20 * 1440); const x = k.planetas.find((q) => q.de > 0); if (!x) throw new Error(); k.naves.arca = 1; k.cazas = { centella: 5 }; expect(k.pega(x, 'asalto', NAVES[4], false, { centella: 5 })).toBe('pega.concordia'); expect(k.empuje()).toBe(50);
  });
  it('el Éxodo lleva cuatro naves a la vez y, con muchas colonias, funda más barato; el Jardín paga la mitad', () => { const p = enEra(2, 'exodo'), q = enEra(2, 'jardin'); expect(p.maxIncursiones()).toBe(4); for (const z of [p, q]) for (let i = 0; i < 24; i++) z.reclamos.push({ planeta: z.planetas.filter((x) => x.de < 0 && !x.reservado)[i].id, esp: 'cultivo', desde: 0, conq: false }); const f = enEra(2, 'forja'); expect(enEra(2, 'jardin').costeColonia()[0]).toBe(Math.round(f.costeColonia()[0] / 2)); p.recibe([], []); q.recibe([], []); expect(p.mios()).toHaveLength(25); expect(p.costeColonia()[0]).toBeLessThan(q.costeColonia()[0] * 0.8); });
  it('la nave capitana es de la Forja y solo cabe una', () => {
    const p = enEra(4, 'forja'); p.sitios[3] = { e: 'hangar', nv: 5 }; expect(p.fabrica('insignia')).toBe('pega.antes'); for (const id of ['f1', 'f3', 'f5']) expect(aprende(p, id)).toBe(''); p.res.cosecha = p.res.cristal = 1e7; expect(p.fabrica('insignia')).toBe(''); expect(p.fabrica('insignia')).toBe('pega.unica'); p.avanza(p.t + 721); expect(p.cazas.insignia).toBe(1); expect(p.pegaCaza('insignia')).toBe('pega.unica');
    const T0 = { l: 2, e: 1, m: 1 }, sin = pronostico({ centella: 10 }, { centella: 9 }, T0), con = pronostico({ centella: 10, insignia: 1 }, { centella: 9 }, T0); expect(con).toBeGreaterThan(sin);
  });
  it('una colonia ganada peleando deja una guarnición que ocupa hangar', () => {
    const p = enEra(3, 'forja'); p.sitios[3] = { e: 'hangar', nv: 1 }; p.cazas = { centella: 10 }; p.reclamos.push({ planeta: libre(p).id, esp: 'cultivo', desde: 0, conq: true, pel: true }); p.recibe([], []); expect(p.guarnicion()).toBe(3); expect(p.encasa('centella')).toBe(7); expect(p.pegaCaza('centella')).toBe('pega.sitio');
    aprende(p, 'f1'); aprende(p, 'f4'); expect(p.guarnicion()).toBe(2); p.cazas = { centella: 5 }; expect(p.encasa('centella')).toBe(5);
  });
  it('el Sol artificial cuenta como diez planetas y lo ven los demás', () => { const p = enEra(4, 'jardin'), antes = p.dominio(); for (const id of ['h2', 'j3', 'h5']) expect(aprende(p, id)).toBe(''); expect(p.dominio()).toBeCloseTo(antes + (9 / p.planetas.length) * 100, 5); const b = nueva('b', 1); b.recibe([p.publico()], []); expect(b.dominio(b.jug.find((j) => j.uid === 'a')?.id)).toBeCloseTo(p.dominio(), 5); });
  it('las planchas viajan con la batalla: los demás ven el mismo resultado', () => {
    const a = enEra(2, 'forja'), b = nueva('b', 1); aprende(a, 'f2'); b.avanza(a.t); a.naves.arca = 1; a.pasos.add('nave'); a.cazas = { centella: 20, martillo: 4 }; b.sitios[3] = { e: 'laser', nv: 3 }; const cruza = () => { const l = JSON.parse(JSON.stringify([a.publico(), b.publico()])); a.recibe(l, []); b.recibe(l, []); }; cruza();
    expect(a.envia(a.planetas[b.natal.id], 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 20, martillo: 4 } })).toBe(''); cruza(); const t = a.misVuelos()[0].llega + 0.02; a.avanza(t); b.avanza(t); cruza(); expect(a.combates).toHaveLength(1); expect(a.combates[0].temple?.[0]).toBeGreaterThan(1); expect(b.combates[0]).toEqual(JSON.parse(JSON.stringify(a.combates[0])));
  });
  it('con Semillas rápidas, cada colonia nueva llega con dos edificios', () => { const p = enEra(2, 'exodo'); expect(aprende(p, 'x2')).toBe(''); p.pasos.delete('nave'); const x = funda(p); p.avanza(p.t + 10); expect(x.de).toBe(0); p.pisa(x); expect(p.parcelas.filter((k) => k.nv === 1)).toHaveLength(2); });
  it('Casa abierta dobla lo que da una visita y Aduana amable abarata las colonias', () => { const k = enEra(2, 'concordia'); expect(k.porVisita()).toBe(8); aprende(k, 'k1'); expect(k.porVisita()).toBe(16); const e = enEra(2, 'exodo'), c = e.costeColonia()[0]; aprende(e, 'c4'); expect(e.costeColonia()[0]).toBe(Math.round(c / 2)); });
  it('una partida de antes conserva lo aprendido hasta que se elige doctrina', () => {
    const p = nueva(), g = JSON.parse(JSON.stringify(p.guarda())); delete g.era; delete g.doctrina; delete g.chispas; delete g.logros; g.tec = ['v1', 'c1', 'n1', 'h1', 'v2', 'h2', 'n2', 'c2']; const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, g); expect(q.era).toBe(2); expect(q.doctrina).toBeNull(); expect(q.tec.has('h2')).toBe(true); const s = q.res.saber; q.eligeDoctrina('forja'); expect(q.tec.has('h2')).toBe(false); expect(q.res.saber).toBeCloseTo(s + saber('h2').coste, 4); expect(q.tec.has('v2')).toBe(true);
  });
  it('los consejos no tocan la partida y dicen cuánto suman', () => { const p = enEra(2, 'forja'), g = p.guarda(), l = p.consejos('cristal'); expect(l.length).toBeGreaterThan(1); expect(l.every((x) => x.mas > 0)).toBe(true); expect(p.guarda()).toEqual(g); });
});
