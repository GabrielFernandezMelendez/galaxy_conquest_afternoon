import { NAVES, SABERES, TIPOS } from './catalogo';
import { creaAzar, generaGalaxia, limpiaCodigo, nuevoCodigo, Universo } from './galaxia';
import { creaEscuadra, cuantas, junta, pelea, plazas, pronostico } from './combate';
import { Acto, lee, poda } from './diplomacia';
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
    const p = nueva(); funda(p); p.avanza(40); p.res.saber = 500; p.estudia(SABERES[0]);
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
    const p = armada(); p.avanza(20 * 1440); const x = p.planetas.filter((q) => q.de > 0 && !q.natal).sort((a, b) => p.lejos(a) - p.lejos(b))[0]; p.cazas = { centella: 30, martillo: 4 }; p.res.cosecha = p.res.cristal = 1e6;
    expect(p.envia(x, 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 40 } })).toBe('pega.cazas'); expect(p.envia(x, 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 30, martillo: 4 } })).toBe(''); expect(p.encasa('centella')).toBe(0);
    p.avanza(p.t + 1200); expect(x.de).toBe(0); expect(p.porVer).toHaveLength(1); expect(p.protegido(x)).toBeGreaterThan(0); const r = pelea(p.porVer[0]); expect(p.cazas.centella).toBe(30); p.avanza(p.t + 2000); expect(p.encasa('centella')).toBe(30); expect(r.gana).toBe(0);
    // Devolverla a cambio de un pacto
    const dueno = p.jug.find((j) => j.plaza === p.porVer[0].contra); if (!dueno) throw new Error(); expect(p.devuelve(x, dueno.plaza)).toBe(true); expect(x.de).toBe(dueno.id); expect(p.pactosCon(dueno)).toHaveLength(1); expect(p.pegaAsalto(x)).toBe('pega.pacto');
  });
  it('nunca se pierde el planeta natal', () => {
    const p = armada(), bot = p.jug[1]; p.res.cosecha = p.res.cristal = 1000; p.asalta(bot, p.natal, { martillo: 9 }, 10); const c = p.res.cosecha; p.avanza(p.t + 12); expect(p.natal.de).toBe(0); expect(p.res.cosecha).toBeLessThan(c); expect(p.res.cosecha).toBeGreaterThan(c * 0.8); expect(p.porVer).toHaveLength(1);
  });
  it('una nave que da media vuelta no pelea', () => {
    const p = armada(); p.avanza(20 * 1440); const x = p.planetas.filter((q) => q.de > 0 && !q.natal)[0]; p.cazas = { centella: 5 }; p.envia(x, 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 5 } }); p.avanza(p.t + 3); p.retira(p.misVuelos()[0].id); p.avanza(p.t + 5); expect(p.misVuelos()).toHaveLength(0); expect(p.porVer).toHaveLength(0); expect(p.encasa('centella')).toBe(5);
  });
  it('entre personas, los dos ven la misma batalla y la colonia cambia de manos', () => {
    const a = nueva('a', 0), b = nueva('b', 1), x = b.planetas.find((q) => q.de < 0) ?? b.planetas[0]; for (const p of [a, b]) p.avanza(100); b.reclamos.push({ planeta: x.id, esp: 'cultivo', desde: 50, conq: false }); b.cazas = { centella: 2 }; b.res.cosecha = b.res.cristal = 900;
    const cruza = () => { const l = JSON.parse(JSON.stringify([a.publico(), b.publico()])); a.recibe(l, []); b.recibe(l, []); }; cruza(); expect(b.planetas[x.id].de).toBe(0); a.cazas = { centella: 9, guardian: 2 }; a.naves.arca = 1; a.pasos.add('nave'); expect(a.envia(a.planetas[x.id], 'asalto', NAVES[4], 'cultivo', false, { escuadra: { centella: 9, guardian: 2 } })).toBe('');
    for (const p of [a, b]) p.avanza(1500); cruza(); expect(a.planetas[x.id].de).toBe(0); expect(b.jug[b.planetas[x.id].de].uid).toBe('a'); expect(b.porVer[0]).toEqual(a.porVer[0]); expect(b.enTaller('centella')).toBe(2); const c = b.res.cosecha; cruza(); expect(b.res.cosecha).toBe(c);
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
